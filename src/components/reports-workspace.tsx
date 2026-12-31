"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Printer,
} from "lucide-react";
import { BudgetBar } from "@/components/budget-bar";
import { formatPaiseToINR } from "@/lib/pricing";
import { formatWeekRangeLabel, type PeriodEconomicsSummary } from "@/lib/reports";
import type { BillComparisonResult, ReportRecommendation } from "@/lib/bill-comparison";

export interface WeeklyReportRow {
  id: string;
  week_start_date: string;
  week_end_date: string;
  cutoff_at: string;
  status: "generated" | "partial_initial" | "no_activity" | "held_for_review" | "failed";
  revision: number;
  delivery_status: string;
  is_partial: boolean;
  has_incomplete_cohort: boolean;
  opening_outstanding: number;
  issued_count: number;
  redeemed_count: number;
  expired_count: number;
  correction_net_outstanding: number;
  closing_outstanding: number;
  weekly_reward_spend_paise: number;
  cohort_issued_count: number;
  cohort_redeemed_count: number;
  cohort_expired_count: number;
  cohort_outstanding_count: number;
  period_summaries: PeriodEconomicsSummary[];
  correction_events: Array<{
    id: string;
    previousStatus: string;
    newStatus: string;
    returnFunds: boolean;
    amountPaise: number;
    accountingEffect: string;
    reason: string;
    createdAtIso: string;
  }>;
  comparison_summary: BillComparisonResult;
  economics_summary: { assumptionsLabel?: string };
  recommendation: ReportRecommendation;
  takeaway_text: string;
  diagnostic_note: string | null;
  revision_reason: string;
  generated_at: string;
  revised_at: string;
}

export interface BillCountRow {
  id: string;
  window_date: string;
  window_kind: "offer" | "comparison";
  start_time_local: string;
  end_time_local: string;
  duration_minutes: number;
  window_bills: number | null;
  whole_day_bills: number | null;
  exclusion_reason: string | null;
  notes: string;
  revision: number;
}

interface ReportsWorkspaceProps {
  outletName: string;
  reports: WeeklyReportRow[];
  selectedReport: WeeklyReportRow | null;
  revisions: Array<{ id: string; revision: number; status: string; reason: string; created_at: string }>;
  billCounts: BillCountRow[];
}

const EXCLUSION_OPTIONS = [
  { value: "", label: "None (usable)" },
  { value: "closure", label: "Closure" },
  { value: "holiday", label: "Holiday" },
  { value: "special_event", label: "Special event" },
  { value: "missing_coverage", label: "Missing coverage" },
  { value: "disputed", label: "Disputed count" },
  { value: "different_version", label: "Different offer version" },
  { value: "incomplete_followup", label: "Incomplete follow-up" },
];

export function ReportsWorkspace({
  outletName,
  reports,
  selectedReport,
  revisions,
  billCounts,
}: ReportsWorkspaceProps) {
  const router = useRouter();
  const [windowDate, setWindowDate] = useState("");
  const [windowKind, setWindowKind] = useState<"offer" | "comparison">("offer");
  const [windowBills, setWindowBills] = useState("");
  const [wholeDayBills, setWholeDayBills] = useState("");
  const [exclusionReason, setExclusionReason] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [billError, setBillError] = useState<string | null>(null);
  const [billSaved, setBillSaved] = useState<string | null>(null);

  async function saveBillCount(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBillError(null);
    setBillSaved(null);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(windowDate)) {
      setBillError("Choose a valid window date.");
      return;
    }

    const parsedWindow =
      windowBills.trim() === "" ? null : Number(windowBills.trim());
    if (
      parsedWindow !== null &&
      (!Number.isInteger(parsedWindow) || parsedWindow < 0)
    ) {
      setBillError("Window bill count must be a whole number (0 or higher), or leave blank for unknown.");
      return;
    }

    const parsedDay =
      wholeDayBills.trim() === "" ? null : Number(wholeDayBills.trim());
    if (parsedDay !== null && (!Number.isInteger(parsedDay) || parsedDay < 0)) {
      setBillError("Whole-day bill count must be a whole number (0 or higher), or leave blank.");
      return;
    }
    if (parsedDay !== null && parsedWindow !== null && parsedDay < parsedWindow) {
      setBillError("Whole-day total cannot be smaller than the included window bill count.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/reports/bills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          windowDate,
          windowKind,
          startTimeLocal: "14:00",
          endTimeLocal: "17:00",
          windowBills: parsedWindow,
          wholeDayBills: parsedDay,
          exclusionReason: exclusionReason || null,
          reason: reason.trim() || "Owner aggregate bill entry",
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setBillError(data.error ?? "Could not save aggregate bill count.");
        return;
      }
      setBillSaved(`Saved bill count for ${windowDate}.`);
      setReason("");
      router.refresh();
    } catch {
      setBillError("Network error while saving bill count. Your entries are preserved — retry.");
    } finally {
      setSaving(false);
    }
  }

  function selectWeek(monday: string) {
    router.push(`/app/reports?week=${encodeURIComponent(monday)}`);
  }

  return (
    <div className="space-y-10">
      {/* History selector & print */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-[var(--border)] print:hidden">
        <div className="flex flex-wrap items-center gap-3">
          {reports.length > 0 && (
            <label className="text-xs font-semibold text-[var(--ink-muted)] flex items-center gap-2">
              Week
              <select
                value={selectedReport?.week_start_date ?? ""}
                onChange={(e) => selectWeek(e.target.value)}
                className="min-h-[42px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm font-medium text-[var(--ink)] rounded-sm tabular-nums"
              >
                {reports.map((r) => (
                  <option key={r.id} value={r.week_start_date}>
                    {formatWeekRangeLabel(r.week_start_date, r.week_end_date)} (rev {r.revision})
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-4 border border-[var(--ink)] text-xs sm:text-sm font-medium text-[var(--ink)] rounded-sm hover:bg-[var(--surface)]"
        >
          <Printer className="h-4 w-4" aria-hidden="true" />
          Print report
        </button>
      </div>

      {/* Honest empty state before first completed week */}
      {!selectedReport && (
        <section className="border border-dashed border-[var(--border-strong)] bg-[var(--surface-soft)] p-7 rounded-sm space-y-3">
          <h2 className="font-display text-2xl font-normal text-[var(--ink)]">
            No completed weekly report yet
          </h2>
          <p className="text-sm text-[var(--ink-muted)] leading-relaxed max-w-2xl">
            Weekly reports cover completed Monday–Sunday weeks in Asia/Kolkata (IST) and are
            scheduled for generation by Monday 08:00 IST. Unavailable data is never replaced with
            fictional numbers or zeroes.
          </p>
        </section>
      )}

      {/* Selected Weekly Report */}
      {selectedReport && (
        <article className="space-y-10">
          {/* 1. Heading + Takeaway + Evidence + Contextual Action */}
          <header className="space-y-4 pb-8 border-b border-[var(--border)]">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="font-bold uppercase tracking-wider px-2.5 py-1 bg-[var(--surface)] text-[var(--ink)] rounded-sm">
                {selectedReport.status.replace(/_/g, " ")}
              </span>
              <span className="text-[var(--ink-muted)] tabular-nums">
                Revision {selectedReport.revision} · In-app ready
              </span>
              {selectedReport.is_partial && (
                <span className="font-semibold text-[var(--warn-ink)] bg-[var(--warn-bg)] border border-[var(--warn-border)] px-2 py-0.5 rounded-sm">
                  Partial week
                </span>
              )}
              {selectedReport.has_incomplete_cohort && (
                <span className="font-semibold text-[var(--warn-ink)] bg-[var(--warn-bg)] border border-[var(--warn-border)] px-2 py-0.5 rounded-sm">
                  Incomplete follow-up
                </span>
              )}
            </div>

            <h2 className="font-display text-3xl sm:text-5xl font-normal text-[var(--ink)] tracking-[-0.015em] tabular-nums">
              {formatWeekRangeLabel(selectedReport.week_start_date, selectedReport.week_end_date)}
            </h2>
            <p className="text-xs text-[var(--ink-muted)] tabular-nums">
              {outletName} · Cutoff {selectedReport.cutoff_at} (exclusive, Asia/Kolkata) ·
              Generated {new Date(selectedReport.generated_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST
            </p>

            {selectedReport.diagnostic_note && (
              <div
                role="alert"
                className="border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-ink)] p-4 rounded-sm text-sm flex items-start gap-2.5"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{selectedReport.diagnostic_note}</span>
              </div>
            )}

            <p className="text-lg sm:text-xl text-[var(--ink)] leading-snug max-w-2xl">
              {selectedReport.takeaway_text}
            </p>

            {selectedReport.recommendation?.reason && (
              <div className="bg-[var(--surface-soft)] border border-[var(--border)] p-4 rounded-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
                  <strong className="text-[var(--ink)]">Evidence &amp; next step:</strong>{" "}
                  {selectedReport.recommendation.reason}
                </p>
                {selectedReport.recommendation.actionHref.startsWith("#") ? (
                  <a
                    href={selectedReport.recommendation.actionHref}
                    className="inline-flex items-center justify-center min-h-[42px] px-4 bg-[var(--accent)] text-[var(--bg)] text-xs sm:text-sm font-semibold rounded-sm shrink-0 hover:bg-[var(--accent-hover)]"
                  >
                    {selectedReport.recommendation.actionLabel}
                  </a>
                ) : (
                  <Link
                    href={selectedReport.recommendation.actionHref}
                    className="inline-flex items-center justify-center min-h-[42px] px-4 bg-[var(--accent)] text-[var(--bg)] text-xs sm:text-sm font-semibold rounded-sm shrink-0 hover:bg-[var(--accent-hover)]"
                  >
                    {selectedReport.recommendation.actionLabel}
                  </Link>
                )}
              </div>
            )}
          </header>

          {/* 2. Reconciled Activity Table */}
          <section id="activity-table" className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-2xl font-normal text-[var(--ink)]">
                Weekly pass activity
              </h3>
              <span className="text-xs font-semibold text-[var(--ink-muted)]">
                Recorded events
              </span>
            </div>

            <div className="border-t border-b border-[var(--border)] overflow-x-auto">
              <table className="w-full text-sm tabular-nums">
                <tbody className="divide-y divide-[var(--border)]">
                  <tr>
                    <td className="py-3 text-[var(--ink-muted)]">Opening outstanding</td>
                    <td className="py-3 text-right font-semibold text-[var(--ink)]">
                      {selectedReport.opening_outstanding}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 text-[var(--ink-muted)]">New passes issued (claimed)</td>
                    <td className="py-3 text-right font-semibold text-[var(--ink)]">
                      +{selectedReport.issued_count}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 text-[var(--ink-muted)]">Redeemed this week</td>
                    <td className="py-3 text-right font-semibold text-[var(--accent)]">
                      −{selectedReport.redeemed_count}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 text-[var(--ink-muted)]">Expired (effective window end)</td>
                    <td className="py-3 text-right font-semibold text-[var(--ink)]">
                      −{selectedReport.expired_count}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 text-[var(--ink-muted)]">Net corrections affecting outstanding</td>
                    <td className="py-3 text-right font-semibold text-[var(--ink)]">
                      {selectedReport.correction_net_outstanding >= 0 ? "+" : ""}
                      {selectedReport.correction_net_outstanding}
                    </td>
                  </tr>
                  <tr className="bg-[var(--surface-soft)]">
                    <td className="py-3 px-2 font-semibold text-[var(--ink)]">Closing outstanding</td>
                    <td className="py-3 px-2 text-right font-bold text-[var(--ink)]">
                      {selectedReport.closing_outstanding}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 text-[var(--ink-muted)]">
                      Weekly reward spend <span className="text-xs">(Estimated unit cost)</span>
                    </td>
                    <td className="py-3 text-right font-semibold text-[var(--ink)]">
                      {formatPaiseToINR(Number(selectedReport.weekly_reward_spend_paise))}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              Cohort issued this week (separate from weekly redemptions):{" "}
              <strong className="text-[var(--ink)]">{selectedReport.cohort_issued_count}</strong>{" "}
              issued · {selectedReport.cohort_redeemed_count} redeemed ·{" "}
              {selectedReport.cohort_expired_count} expired ·{" "}
              {selectedReport.cohort_outstanding_count} still outstanding. Redemptions this week
              may come from earlier weeks, so we never divide weekly redemptions by weekly issues
              as conversion.
            </p>
          </section>

          {/* 3. Funding-Period Budgets & 30-Day Economics */}
          <section className="space-y-6">
            <h3 className="font-display text-2xl font-normal text-[var(--ink)]">
              30-day funding period &amp; break-even
            </h3>

            {(selectedReport.period_summaries ?? []).length === 0 ? (
              <p className="text-sm text-[var(--ink-muted)]">
                No funding period data recorded yet (Unavailable).
              </p>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {selectedReport.period_summaries.map((fp) => (
                  <div
                    key={fp.fundingPeriodId}
                    className="border border-[var(--border)] bg-[var(--surface-raised)] p-5 sm:p-6 rounded-sm space-y-5"
                  >
                    <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-[var(--border)]">
                      <p className="text-sm font-semibold text-[var(--ink)] tabular-nums">
                        Period {fp.startDate} to {fp.endDate}
                      </p>
                      <span className="text-xs font-medium text-[var(--ink-muted)] uppercase">
                        {fp.selectedPackage.replace("_", " ")}
                      </span>
                    </div>

                    <BudgetBar
                      capPaise={fp.budgetCapPaise}
                      spentPaise={fp.spentPaise}
                      reservedPaise={fp.reservedPaise}
                    />

                    <dl className="divide-y divide-[var(--border)] border-t border-[var(--border)] text-sm tabular-nums">
                      <div className="py-2.5 flex justify-between gap-3">
                        <dt className="text-[var(--ink-muted)]">
                          Period cost at recorded use ({fp.redemptionsCount} redeemed)
                        </dt>
                        <dd className="font-semibold text-[var(--ink)]">
                          {formatPaiseToINR(fp.periodCostAtRecordedUsePaise)}
                        </dd>
                      </div>
                      <div className="py-2.5 flex justify-between gap-3">
                        <dt className="text-[var(--ink-muted)]">Break-even extra orders</dt>
                        <dd className="font-semibold text-[var(--accent)]">
                          {fp.breakEvenRecordedOrders !== null ? fp.breakEvenRecordedOrders : "Unavailable"}
                        </dd>
                      </div>
                      <div className="py-2.5 flex justify-between gap-3">
                        <dt className="text-[var(--ink-muted)]">
                          If all {fp.reservedCount} reserved passes are used
                        </dt>
                        <dd className="font-semibold text-[var(--ink)]">
                          {formatPaiseToINR(fp.periodCostIfReservedUsedPaise)}
                          {fp.breakEvenIfReservedUsedOrders !== null
                            ? ` (${fp.breakEvenIfReservedUsedOrders} orders)`
                            : ""}
                        </dd>
                      </div>
                    </dl>

                    {fp.shortfallExplanation && (
                      <p className="text-xs text-[var(--warn-ink)] bg-[var(--warn-bg)] border border-[var(--warn-border)] p-3 rounded-sm leading-relaxed">
                        {fp.shortfallExplanation}
                      </p>
                    )}

                    <p className="text-[11px] text-[var(--ink-muted)] leading-relaxed">
                      Scenarios include the 30-day fee once and exclude future new issues. Owner
                      unit costs and contribution remain estimates.
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 4. Matched-Window Comparison */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-display text-2xl font-normal text-[var(--ink)]">
                Matched-window bill comparison
              </h3>
              <span className="text-xs font-semibold text-[var(--ink-muted)]">
                Owner-entered aggregate counts
              </span>
            </div>

            <div
              className={`p-5 rounded-sm border space-y-2 text-sm ${
                selectedReport.comparison_summary?.possibleTimeShifting
                  ? "bg-[var(--warn-bg)] border-[var(--warn-border)] text-[var(--warn-ink)]"
                  : "bg-[var(--surface-soft)] border-[var(--border)] text-[var(--ink)]"
              }`}
            >
              <p className="font-medium leading-relaxed">
                {selectedReport.comparison_summary?.summaryLine ??
                  "Insufficient evidence: add comparable window bill counts below."}
              </p>
              {selectedReport.comparison_summary?.displacementNote && (
                <p className="text-xs leading-relaxed opacity-90">
                  {selectedReport.comparison_summary.displacementNote}
                </p>
              )}
            </div>
          </section>

          {/* Collapsible Method Section */}
          <details className="border-t border-b border-[var(--border)] py-4">
            <summary className="cursor-pointer font-semibold text-sm text-[var(--ink)] min-h-[36px] flex items-center">
              How these figures are calculated
            </summary>
            <div className="pt-3 space-y-2 text-xs text-[var(--ink-muted)] leading-relaxed">
              <p>
                • Closing outstanding = Opening + Issued − Redeemed − Expired + Net corrections.
              </p>
              <p>
                • Redemptions use committed event timestamps. Expiries use effective window end
                times (IST) even if background reconciliation ran later.
              </p>
              <p>
                • Comparisons require at least 2 usable offer windows and 2 usable comparison
                windows matching weekday, duration, and local hours. Fewer pairs display
                “Insufficient evidence”.
              </p>
              <p>
                • Period fees, staff expenses, and optional extras enter a 30-day calculation
                once and are never summed across weekly reports.
              </p>
            </div>
          </details>

          {/* Revision log */}
          {revisions.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                Report revision history
              </h3>
              <ul className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)] text-xs">
                {revisions.map((rev) => (
                  <li key={rev.id} className="py-2 flex justify-between gap-4">
                    <span>
                      <strong className="tabular-nums">Rev {rev.revision}</strong> — {rev.reason}
                    </span>
                    <span className="text-[var(--ink-muted)] tabular-nums shrink-0">
                      {new Date(rev.created_at).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        dateStyle: "short",
                        timeStyle: "short",
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
      )}

      {/* Owner-entered Aggregate Bill Counts Form */}
      <section
        id="bill-counts"
        className="border border-[var(--border)] bg-[var(--surface-raised)] p-5 sm:p-7 rounded-sm space-y-5 print:hidden"
      >
        <div>
          <p className="text-xs font-semibold text-[var(--clay)]">Optional · Owner-entered</p>
          <h3 className="font-display text-2xl font-normal text-[var(--ink)] mt-1">
            Add aggregate qualifying bill counts
          </h3>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            Enter totals only — no receipt images, transaction IDs or customer details. Leave
            blank for unknown (0 means confirmed zero bills).
          </p>
        </div>

        {billError && (
          <div
            role="alert"
            className="border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-ink)] p-3.5 text-sm rounded-sm flex items-start gap-2"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{billError}</span>
          </div>
        )}
        {billSaved && (
          <div
            role="status"
            className="border border-[var(--accent)] bg-[var(--surface)] text-[var(--accent)] p-3.5 text-sm rounded-sm flex items-center gap-2"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{billSaved}</span>
          </div>
        )}

        <form onSubmit={saveBillCount} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label htmlFor="bill-date" className="block text-xs font-semibold mb-1.5">
              Window date (IST)
            </label>
            <input
              id="bill-date"
              type="date"
              required
              value={windowDate}
              onChange={(e) => setWindowDate(e.target.value)}
              className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="bill-kind" className="block text-xs font-semibold mb-1.5">
              Window type
            </label>
            <select
              id="bill-kind"
              value={windowKind}
              onChange={(e) => setWindowKind(e.target.value as "offer" | "comparison")}
              className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm"
            >
              <option value="offer">Offer window</option>
              <option value="comparison">Comparison window (no offer)</option>
            </select>
          </div>
          <div>
            <label htmlFor="bill-window-count" className="block text-xs font-semibold mb-1.5">
              Window qualifying bills (blank = unknown)
            </label>
            <input
              id="bill-window-count"
              type="text"
              inputMode="numeric"
              value={windowBills}
              onChange={(e) => setWindowBills(e.target.value)}
              placeholder="e.g. 34"
              className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="bill-day-count" className="block text-xs font-semibold mb-1.5">
              Whole-day total (optional)
            </label>
            <input
              id="bill-day-count"
              type="text"
              inputMode="numeric"
              value={wholeDayBills}
              onChange={(e) => setWholeDayBills(e.target.value)}
              placeholder="e.g. 102"
              className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="bill-exclusion" className="block text-xs font-semibold mb-1.5">
              Exclusion flag
            </label>
            <select
              id="bill-exclusion"
              value={exclusionReason}
              onChange={(e) => setExclusionReason(e.target.value)}
              className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm"
            >
              {EXCLUSION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="bill-reason" className="block text-xs font-semibold mb-1.5">
              Entry / correction note
            </label>
            <input
              id="bill-reason"
              type="text"
              maxLength={300}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Optional note"
              className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 min-h-[46px] px-5 bg-[var(--accent)] text-[var(--bg)] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save aggregate count
            </button>
          </div>
        </form>

        {billCounts.length > 0 && (
          <div className="pt-4 border-t border-[var(--border)] overflow-x-auto">
            <table className="w-full text-xs sm:text-sm tabular-nums">
              <thead>
                <tr className="text-left text-[var(--ink-muted)] border-b border-[var(--border)]">
                  <th className="py-2 pr-3 font-semibold">Date</th>
                  <th className="py-2 pr-3 font-semibold">Type</th>
                  <th className="py-2 pr-3 font-semibold">Window bills</th>
                  <th className="py-2 pr-3 font-semibold">Whole day</th>
                  <th className="py-2 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {billCounts.map((bc) => (
                  <tr key={bc.id}>
                    <td className="py-2 pr-3">{bc.window_date}</td>
                    <td className="py-2 pr-3 capitalize">{bc.window_kind}</td>
                    <td className="py-2 pr-3">{bc.window_bills === null ? "Unknown" : bc.window_bills}</td>
                    <td className="py-2 pr-3">{bc.whole_day_bills === null ? "—" : bc.whole_day_bills}</td>
                    <td className="py-2 text-[var(--ink-muted)]">
                      {bc.exclusion_reason ? bc.exclusion_reason.replace(/_/g, " ") : "Usable"} (rev {bc.revision})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
