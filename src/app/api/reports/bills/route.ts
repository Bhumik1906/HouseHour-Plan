import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient, createServiceRoleSupabaseClient } from "@/lib/supabase/server";
import { getWeekBoundsFromMonday, getLatestCompletedWeek } from "@/lib/reports";
import { addCalendarDays, getDayOfWeek, timeToSeconds } from "@/lib/schedule";
import { generateWeeklyReportForOutlet } from "@/lib/report-job";

const billSchema = z.object({
  windowDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid YYYY-MM-DD date."),
  windowKind: z.enum(["offer", "comparison"]),
  startTimeLocal: z.string().regex(/^([01][0-9]|2[0-3]):[0-5][0-9]$/).default("14:00"),
  endTimeLocal: z.string().regex(/^([01][0-9]|2[0-3]):[0-5][0-9]$/).default("17:00"),
  windowBills: z.union([z.number().int().min(0).max(100000), z.null()]),
  wholeDayBills: z.union([z.number().int().min(0).max(100000), z.null()]).optional().default(null),
  exclusionReason: z
    .enum([
      "closure",
      "holiday",
      "special_event",
      "missing_coverage",
      "disputed",
      "different_version",
      "incomplete_followup",
    ])
    .nullable()
    .optional()
    .default(null),
  notes: z.string().trim().max(300).optional().default(""),
  reason: z.string().trim().max(300).optional().default("Owner entry"),
});

function mondayOf(isoDate: string): string {
  const dow = getDayOfWeek(isoDate);
  const daysSinceMon = dow === 0 ? 6 : dow - 1;
  return addCalendarDays(isoDate, -daysSinceMon);
}

/**
 * Owner-only aggregate qualifying paid bill count entry / correction.
 * Automatically updates the affected logical weekly report via an auditable revision.
 */
export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ error: "Storage not configured." }, { status: 503 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { data: membership } = await supabase
    .from("outlet_members")
    .select("role, outlet_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership?.outlet_id || membership.role !== "owner") {
    return NextResponse.json(
      { error: "Only the outlet owner can enter or correct paid bill totals." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = billSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check bill count fields." },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const startSec = timeToSeconds(d.startTimeLocal);
  const endSec = timeToSeconds(d.endTimeLocal);
  if (startSec === null || endSec === null || endSec <= startSec) {
    return NextResponse.json(
      { error: "Window end time must be after start time." },
      { status: 400 }
    );
  }
  const durationMinutes = Math.round((endSec - startSec) / 60);

  if (d.wholeDayBills !== null && d.windowBills !== null && d.wholeDayBills < d.windowBills) {
    return NextResponse.json(
      { error: "Whole-day total cannot be smaller than the included window bill count." },
      { status: 400 }
    );
  }

  const outletId = membership.outlet_id as string;
  const { data: campaign } = await supabase
    .from("campaigns")
    .select("active_version_id")
    .eq("outlet_id", outletId)
    .maybeSingle();

  const { data: saved, error } = await supabase.rpc("upsert_window_bill_count", {
    p_outlet_id: outletId,
    p_window_date: d.windowDate,
    p_window_kind: d.windowKind,
    p_start_time_local: d.startTimeLocal,
    p_end_time_local: d.endTimeLocal,
    p_duration_minutes: durationMinutes,
    p_window_bills: d.windowBills,
    p_whole_day_bills: d.wholeDayBills,
    p_exclusion_reason: d.exclusionReason,
    p_notes: d.notes,
    p_reason: d.reason,
    p_campaign_version_id: (campaign?.active_version_id as string | null) ?? null,
  });

  if (error) {
    return NextResponse.json(
      { error: error.message === "day_total_below_window" ? "Whole-day total cannot be smaller than the window bill count." : "Could not save bill count." },
      { status: 400 }
    );
  }

  // Revise the affected completed weekly report (or latest completed week) when service key is available.
  const admin = createServiceRoleSupabaseClient();
  let revisedReport = null;
  if (admin) {
    try {
      const targetMonday = mondayOf(d.windowDate);
      const latestCompleted = getLatestCompletedWeek(new Date());
      const weekMonday =
        targetMonday <= latestCompleted.weekStartDate
          ? getWeekBoundsFromMonday(targetMonday).weekStartDate
          : latestCompleted.weekStartDate;
      revisedReport = await generateWeeklyReportForOutlet(admin, outletId, {
        weekStartMonday: weekMonday,
        revisionReason: `Updated owner bill counts (${d.windowDate})`,
      });
    } catch {
      // Bill count is safely saved even if report refresh needs a retry.
    }
  }

  return NextResponse.json({ billCount: saved, revisedReport }, { status: 200 });
}
