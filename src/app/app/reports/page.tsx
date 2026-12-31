import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  ReportsWorkspace,
  type BillCountRow,
  type WeeklyReportRow,
} from "@/components/reports-workspace";

export const metadata: Metadata = {
  title: "Weekly Reports",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  const { week } = await searchParams;
  const supabase = await createServerSupabaseClient();
  if (!supabase) redirect("/sign-in");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in?next=/app/reports");

  const { data: membership } = await supabase
    .from("outlet_members")
    .select("role, outlet_id, outlet:outlets(id, name)")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  // Strictly owner-only: staff are redirected back to /app.
  if (!membership?.outlet_id || membership.role !== "owner") {
    redirect("/app");
  }

  const outletId = membership.outlet_id as string;
  const outletName = (membership.outlet as unknown as { name: string }).name;

  const [{ data: rawReports }, { data: rawBills }] = await Promise.all([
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

  const reports = (rawReports ?? []) as WeeklyReportRow[];
  const selectedReport = week
    ? reports.find((r) => r.week_start_date === week) ?? reports[0] ?? null
    : reports[0] ?? null;

  let revisions: Array<{
    id: string;
    revision: number;
    status: string;
    reason: string;
    created_at: string;
  }> = [];

  if (selectedReport?.id) {
    const { data: revs } = await supabase
      .from("weekly_report_revisions")
      .select("id, revision, status, reason, created_at")
      .eq("report_id", selectedReport.id)
      .order("revision", { ascending: false });
    revisions = revs ?? [];
  }

  return (
    <div className="mx-auto max-w-[1180px] px-5 sm:px-6 py-10 sm:py-12 space-y-8">
      <div className="print:hidden pb-4 border-b border-[var(--border)]">
        <Link
          href="/app"
          className="text-xs font-semibold text-[var(--accent)] hover:underline underline-offset-4"
        >
          ← Back to outlet overview
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl font-normal text-[var(--ink)] mt-2">
          Weekly owner reports
        </h1>
        <p className="text-sm text-[var(--ink-muted)] mt-1">
          Reconciled weekly pass activity, 30-day economics, and matched-window comparisons.
        </p>
      </div>

      <ReportsWorkspace
        outletName={outletName}
        reports={reports}
        selectedReport={selectedReport}
        revisions={revisions}
        billCounts={(rawBills ?? []) as BillCountRow[]}
      />
    </div>
  );
}
