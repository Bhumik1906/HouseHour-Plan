import { NextResponse, type NextRequest } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "Referrer-Policy": "no-referrer",
};

/**
 * Owner-only weekly reports API.
 * Staff, guests, other outlets, and unauthenticated visitors are strictly denied.
 */
export async function GET(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Storage not configured." },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401, headers: NO_STORE_HEADERS }
    );
  }

  const { data: membership } = await supabase
    .from("outlet_members")
    .select("role, outlet_id, outlet:outlets(id, name)")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership?.outlet_id || membership.role !== "owner") {
    return NextResponse.json(
      { error: "Only the outlet owner can view weekly reports." },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const outletId = membership.outlet_id as string;
  const requestedWeek = new URL(request.url).searchParams.get("week");

  const [{ data: reports, error: reportsErr }, { data: billCounts }] = await Promise.all([
    supabase
      .from("weekly_reports")
      .select("*")
      .eq("outlet_id", outletId)
      .order("week_start_date", { ascending: false })
      .limit(52),
    supabase
      .from("window_bill_counts")
      .select("*")
      .eq("outlet_id", outletId)
      .order("window_date", { ascending: false })
      .limit(60),
  ]);

  if (reportsErr) {
    return NextResponse.json(
      { error: "Could not load weekly reports." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }

  const list = reports ?? [];
  const selected = requestedWeek
    ? list.find((r) => r.week_start_date === requestedWeek) ?? list[0] ?? null
    : list[0] ?? null;

  let revisions: unknown[] = [];
  if (selected?.id) {
    const { data: revs } = await supabase
      .from("weekly_report_revisions")
      .select("id, revision, status, reason, created_at")
      .eq("report_id", selected.id)
      .order("revision", { ascending: false });
    revisions = revs ?? [];
  }

  return NextResponse.json(
    {
      outlet: membership.outlet,
      reports: list,
      selected,
      revisions,
      billCounts: billCounts ?? [],
    },
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
