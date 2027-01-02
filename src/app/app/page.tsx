import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, BarChart3, FileText, LogOut, QrCode } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { OutletSettingsForm, OutletSetupForm } from "@/components/outlet-forms";
import { BudgetBar } from "@/components/budget-bar";
import type { OutletRecord, OutletRole } from "@/lib/outlet-validation";
import { formatWeekRangeLabel } from "@/lib/reports";
import {
  formatIstDate,
  formatWindowRangeIst,
  getIstParts,
  getNextEligibleReturnDate,
  isExistingWindowOpenNow,
} from "@/lib/schedule";

export const metadata: Metadata = {
  title: "Outlet Overview",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface MembershipRow {
  role: OutletRole;
  outlet: (OutletRecord & { entitled_plan?: string }) | null;
}

interface StaffApprovedTerms {
  campaign_status: string;
  version_number: number;
  name: string;
  qualifying_purchase: string;
  reward_item: string;
  period_start_date: string;
  period_end_date: string;
  start_time_local: string;
  end_time_local: string;
  active_dates: string[];
  comparison_dates: string[];
}

export default async function AppHomePage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) redirect("/sign-in");

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/sign-in?next=/app");

  const { data: rawMemberships } = await supabase
    .from("outlet_members")
    .select(
      "role, outlet:outlets(id, name, location, timezone, quiet_period, created_at, updated_at, entitled_plan)"
    )
    .eq("user_id", user.id);

  const memberships = (rawMemberships ?? []) as unknown as MembershipRow[];
  const activeMembership = memberships.find((m) => m.outlet !== null) ?? null;
  const serverNow = new Date();
  const todayIst = getIstParts(serverNow).isoDate;

  let ownerCampaign: { status: string; active_version_id: string | null; draft_version_id: string | null } | null = null;
  let ownerVersion: {
    id: string;
    version_number: number;
    state: string;
    name: string;
    qualifying_purchase: string;
    reward_item: string;
    reward_cost_paise: number | null;
    period_start_date: string;
    period_end_date: string;
    start_time_local: string;
    end_time_local: string;
    active_dates: string[];
    comparison_dates: string[];
  } | null = null;
  let fundingPeriod: { budget_cap_paise: number; spent_paise: number; reserved_paise: number } | null = null;
  let latestReport: { week_start_date: string; week_end_date: string; takeaway_text: string; status: string } | null = null;
  let staffTerms: StaffApprovedTerms | null = null;

  if (activeMembership?.outlet) {
    if (activeMembership.role === "owner") {
      const [{ data: c }, { data: p }, { data: rep }] = await Promise.all([
        supabase
          .from("campaigns")
          .select("status, active_version_id, draft_version_id")
          .eq("outlet_id", activeMembership.outlet.id)
          .maybeSingle(),
        supabase
          .from("funding_periods")
          .select("budget_cap_paise, spent_paise, reserved_paise")
          .eq("outlet_id", activeMembership.outlet.id)
          .order("start_date", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("weekly_reports")
          .select("week_start_date, week_end_date, takeaway_text, status")
          .eq("outlet_id", activeMembership.outlet.id)
          .order("week_start_date", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);
      ownerCampaign = c ?? null;
      fundingPeriod = p ?? null;
      latestReport = rep ?? null;
      const targetVersionId = ownerCampaign?.active_version_id ?? ownerCampaign?.draft_version_id;
      if (targetVersionId) {
        const { data: v } = await supabase
          .from("campaign_versions")
          .select(
            "id, version_number, state, name, qualifying_purchase, reward_item, reward_cost_paise, period_start_date, period_end_date, start_time_local, end_time_local, active_dates, comparison_dates"
          )
          .eq("id", targetVersionId)
          .maybeSingle();
        ownerVersion = v ?? null;
      }
    } else {
      const { data: terms } = await supabase.rpc("get_staff_approved_offer", {
        p_outlet_id: activeMembership.outlet.id,
      });
      if (Array.isArray(terms) && terms.length > 0) {
        staffTerms = terms[0] as StaffApprovedTerms;
      }
    }
  }

  const nextReturnDate =
    ownerVersion?.active_dates
      ? getNextEligibleReturnDate(
          ownerVersion.active_dates.filter(
            (d) => !(ownerVersion?.comparison_dates ?? []).includes(d)
          ),
          serverNow,
          ownerVersion.period_start_date,
          ownerVersion.period_end_date
        )
      : null;

  const existingOpen =
    ownerVersion && ownerVersion.state === "approved"
      ? isExistingWindowOpenNow(
          {
            activeDates: ownerVersion.active_dates,
            comparisonDates: ownerVersion.comparison_dates,
            startTimeLocal: ownerVersion.start_time_local,
            endTimeLocal: ownerVersion.end_time_local,
          },
          serverNow
        )
      : null;

  return (
    <div className="mx-auto max-w-[1180px] px-5 sm:px-6 py-10 sm:py-12 space-y-10">
      {/* Compact Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 pb-6 border-b border-[var(--border)]">
        <div>
          <p className="text-xs font-semibold text-[var(--clay)] tabular-nums mb-1">
            {formatIstDate(todayIst)} · Asia/Kolkata
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-normal text-[var(--ink)] tracking-[-0.015em]">
            {activeMembership?.outlet ? activeMembership.outlet.name : "Set up your café"}
          </h1>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            {activeMembership
              ? `${activeMembership.role === "owner" ? "Owner" : "Staff (read-only)"} · ${user.email}`
              : user.email}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeMembership?.outlet && activeMembership.role === "owner" && (
            <>
              <Link
                href="/app/passes"
                className="hh-press inline-flex items-center gap-1.5 min-h-[42px] px-4 border border-[var(--border-strong)] bg-[#FBFAF7] text-sm font-medium text-[var(--ink)] rounded-full hover:bg-[var(--surface)]"
              >
                Passes
              </Link>
              <Link
                href="/app/staff"
                className="hh-press inline-flex items-center gap-1.5 min-h-[42px] px-4 border border-[var(--border-strong)] bg-[#FBFAF7] text-sm font-medium text-[var(--ink)] rounded-full hover:bg-[var(--surface)]"
              >
                Staff
              </Link>
              <Link
                href="/app/reports"
                className="hh-press inline-flex items-center gap-1.5 min-h-[42px] px-4 border border-[var(--ink)] bg-[#FBFAF7] text-sm font-semibold text-[var(--ink)] rounded-full hover:bg-[var(--surface)]"
              >
                <BarChart3 className="h-4 w-4" aria-hidden="true" />
                Reports
              </Link>
            </>
          )}
          {activeMembership?.outlet && (
            <Link
              href="/app/counter"
              className="hh-press inline-flex items-center gap-1.5 min-h-[42px] px-5 bg-[#252722] text-[#FBFAF7] text-sm font-semibold rounded-full hover:bg-[#3B3028]"
            >
              <QrCode className="h-4 w-4" aria-hidden="true" />
              Open counter
            </Link>
          )}
          <form action="/auth/sign-out" method="post">
            <button
              type="submit"
              className="hh-press inline-flex items-center gap-1.5 min-h-[42px] px-4 border border-[var(--border-strong)] bg-[#FBFAF7] text-sm font-medium text-[var(--ink)] rounded-full hover:bg-[var(--surface)]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign out
            </button>
          </form>
        </div>
      </div>

      {/* Case 1: New Owner without outlet */}
      {!activeMembership?.outlet && <OutletSetupForm />}

      {/* Case 2: Owner overview — offer summary LEFT, single budget panel RIGHT */}
      {activeMembership?.outlet && activeMembership.role === "owner" && (
        <div className="space-y-10">
          {!ownerVersion ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-b border-[var(--border)] pb-10">
              <div className="lg:col-span-7 space-y-4">
                <p className="text-xs font-semibold text-[var(--clay)]">First step</p>
                <h2 className="font-display text-3xl font-normal text-[var(--ink)]">
                  Create your weekly return offer
                </h2>
                <p className="text-base text-[var(--ink-muted)] leading-relaxed max-w-xl">
                  Pick your active Wednesday dates, set a reward budget cap, check how many
                  extra paid orders cover the cost, and approve the terms for your editors.
                </p>
                <Link
                  href="/app/offer"
                  className="inline-flex items-center gap-2 min-h-[48px] px-6 bg-[var(--accent)] text-[var(--bg)] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)]"
                >
                  Create return offer
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
              <div className="lg:col-span-5 bg-[var(--surface-soft)] border border-[var(--border)] p-6 rounded-sm space-y-2 text-sm">
                <p className="font-semibold text-[var(--ink)]">No recorded commitments yet</p>
                <p className="text-[var(--ink-muted)] leading-relaxed">
                  Authenticated accounts never show fictional performance charts. Real balances
                  appear here once you approve an offer and issue passes at the counter.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 border-b border-[var(--border)] pb-10">
              {/* LEFT: Concise offer summary */}
              <div className="lg:col-span-7 space-y-5">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 bg-[var(--surface)] text-[var(--ink)] rounded-sm">
                    {(ownerCampaign?.status ?? ownerVersion.state)} · v{ownerVersion.version_number}
                  </span>
                  <h2 className="font-display text-2xl sm:text-3xl font-normal text-[var(--ink)]">
                    {ownerVersion.name}
                  </h2>
                </div>

                <p className="text-base text-[var(--ink)]">
                  <strong>{ownerVersion.qualifying_purchase}</strong> →{" "}
                  <strong className="text-[var(--accent)]">{ownerVersion.reward_item}</strong>
                </p>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[var(--border)] text-sm">
                  <div>
                    <dt className="text-xs text-[var(--ink-muted)]">
                      Valid for existing passes now
                    </dt>
                    <dd className="font-semibold text-[var(--ink)] mt-1">
                      {existingOpen
                        ? existingOpen.open
                          ? "Yes — window open now"
                          : "Closed right now"
                        : "Draft — not active"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--ink-muted)]">
                      Next return date for a pass issued today
                    </dt>
                    <dd className="font-semibold text-[var(--ink)] mt-1 tabular-nums">
                      {nextReturnDate ? formatIstDate(nextReturnDate) : "No future return date"}
                    </dd>
                  </div>
                </dl>

                {ownerCampaign?.status === "paused" && (
                  <p className="text-xs text-[var(--warn-ink)] bg-[var(--warn-bg)] border border-[var(--warn-border)] p-3 rounded-sm leading-relaxed">
                    <strong>Offer paused:</strong> New invitations and claims are blocked.
                    Previously issued passes keep their agreed terms and remain redeemable
                    during their original windows.
                  </p>
                )}

                <div className="flex flex-wrap gap-2.5 pt-2">
                  <Link
                    href="/app/counter"
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 bg-[var(--accent)] text-[var(--bg)] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)]"
                  >
                    <QrCode className="h-4 w-4" aria-hidden="true" />
                    Go to counter
                  </Link>
                  <Link
                    href="/app/offer"
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 border border-[var(--ink)] text-sm font-semibold text-[var(--ink)] rounded-sm hover:bg-[var(--surface)]"
                  >
                    Review / edit offer
                  </Link>
                  <Link
                    href={`/app/brief?versionId=${ownerVersion.id}`}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-4 border border-[var(--border-strong)] text-sm font-medium text-[var(--ink)] rounded-sm hover:bg-[var(--surface)]"
                  >
                    <FileText className="h-4 w-4" aria-hidden="true" />
                    Editor brief
                  </Link>
                </div>
              </div>

              {/* RIGHT: Single authoritative budget panel */}
              <div className="lg:col-span-5 bg-[#FBFAF7] border border-[var(--border-strong)]/70 p-6 rounded-[22px] flex flex-col justify-between shadow-[0_18px_40px_-30px_rgba(37,39,34,0.2)]">
                <BudgetBar
                  capPaise={Number(fundingPeriod?.budget_cap_paise ?? 0)}
                  spentPaise={Number(fundingPeriod?.spent_paise ?? 0)}
                  reservedPaise={Number(fundingPeriod?.reserved_paise ?? 0)}
                  unitCostPaise={
                    ownerVersion.reward_cost_paise !== null
                      ? Number(ownerVersion.reward_cost_paise)
                      : null
                  }
                />
              </div>
            </div>
          )}

          {/* Compact latest-week report summary (owner-only) */}
          <div className="bg-[#FBFAF7] border border-[var(--border-strong)]/70 p-6 rounded-[20px] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-[0_14px_30px_-24px_rgba(37,39,34,0.16)]">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-[var(--clay)]">
                {latestReport
                  ? `Latest report · ${formatWeekRangeLabel(latestReport.week_start_date, latestReport.week_end_date)}`
                  : "Weekly reports"}
              </p>
              <p className="text-sm text-[var(--ink)]">
                {latestReport
                  ? latestReport.takeaway_text
                  : "No completed weekly report yet. Reports generate for completed Monday–Sunday IST weeks."}
              </p>
            </div>
            <Link
              href="/app/reports"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:underline underline-offset-4 shrink-0 min-h-[42px]"
            >
              Open reports
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Outlet settings */}
          <div className="max-w-3xl space-y-4">
            <OutletSettingsForm outlet={activeMembership.outlet} />
            <p className="text-xs text-[var(--ink-muted)]">
              Want to walk through a fictional café instead?{" "}
              <Link href="/demo" className="font-semibold text-[var(--accent)] underline underline-offset-4">
                Open the isolated Wednesday demo
              </Link>
              .
            </p>
          </div>
        </div>
      )}

      {/* Case 3: Staff view (operational terms + counter button only — ZERO financials/drafts) */}
      {activeMembership?.outlet && activeMembership.role === "staff" && (
        <div className="max-w-2xl space-y-6">
          <div className="bg-[var(--surface)] border border-[var(--border)] p-6 rounded-sm space-y-4">
            <h2 className="font-display text-2xl font-normal text-[var(--ink)]">
              Ready at the counter
            </h2>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
              Use the counter desk to issue a pass after payment or scan a returning guest’s
              pass. Drafts and financial budgets are restricted to the owner.
            </p>
            <Link
              href="/app/counter"
              className="inline-flex items-center gap-2 min-h-[48px] px-6 bg-[var(--accent)] text-[var(--bg)] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)]"
            >
              <QrCode className="h-4 w-4" aria-hidden="true" />
              Open counter desk
            </Link>
          </div>

          {staffTerms && (
            <section className="border-t border-b border-[var(--border)] py-5 space-y-2 text-sm">
              <p className="text-xs font-semibold text-[var(--clay)]">
                Approved offer · v{staffTerms.version_number} ({staffTerms.campaign_status})
              </p>
              <h3 className="font-display text-xl text-[var(--ink)]">{staffTerms.name}</h3>
              <p>
                <strong>Qualifying order:</strong> {staffTerms.qualifying_purchase}
              </p>
              <p>
                <strong>Reward:</strong> {staffTerms.reward_item}
              </p>
              <p className="tabular-nums">
                <strong>Hours:</strong>{" "}
                {formatWindowRangeIst(staffTerms.start_time_local, staffTerms.end_time_local)}
              </p>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
