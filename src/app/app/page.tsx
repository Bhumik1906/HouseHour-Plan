import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, FileText, LogOut } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { OutletSettingsForm, OutletSetupForm } from "@/components/outlet-forms";
import type { OutletRecord, OutletRole } from "@/lib/outlet-validation";
import { formatPaiseToINR } from "@/lib/pricing";
import { formatIstDate, formatWindowRangeIst, getNextEligibleReturnDate } from "@/lib/schedule";

export const metadata: Metadata = {
  title: "Outlet Workspace",
  description: "Authenticated HouseHour owner outlet setup, return offer, and staff counter walkthrough.",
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
  guest_terms: string;
  period_start_date: string;
  period_end_date: string;
  start_time_local: string;
  end_time_local: string;
  active_dates: string[];
  comparison_dates: string[];
}

export default async function AppHomePage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    redirect("/sign-in");
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/sign-in?next=/app");
  }

  const { data: rawMemberships } = await supabase
    .from("outlet_members")
    .select(
      "role, outlet:outlets(id, name, location, timezone, quiet_period, created_at, updated_at, entitled_plan)"
    )
    .eq("user_id", user.id);

  const memberships = (rawMemberships ?? []) as unknown as MembershipRow[];
  const activeMembership = memberships.find((m) => m.outlet !== null) ?? null;

  let ownerCampaign: { status: string; active_version_id: string | null; draft_version_id: string | null } | null = null;
  let ownerVersion: {
    id: string;
    version_number: number;
    state: string;
    period_start_date: string;
    period_end_date: string;
    start_time_local: string;
    end_time_local: string;
    active_dates: string[];
    comparison_dates: string[];
  } | null = null;
  let fundingPeriod: { budget_cap_paise: number; spent_paise: number; reserved_paise: number } | null = null;
  let staffTerms: StaffApprovedTerms | null = null;

  if (activeMembership?.outlet) {
    if (activeMembership.role === "owner") {
      const [{ data: c }, { data: p }] = await Promise.all([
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
      ]);
      ownerCampaign = c ?? null;
      fundingPeriod = p ?? null;
      const targetVersionId = ownerCampaign?.active_version_id ?? ownerCampaign?.draft_version_id;
      if (targetVersionId) {
        const { data: v } = await supabase
          .from("campaign_versions")
          .select(
            "id, version_number, state, period_start_date, period_end_date, start_time_local, end_time_local, active_dates, comparison_dates"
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
    ownerVersion && ownerVersion.active_dates
      ? getNextEligibleReturnDate(
          ownerVersion.active_dates.filter(
            (d) => !(ownerVersion?.comparison_dates ?? []).includes(d)
          ),
          new Date(),
          ownerVersion.period_start_date,
          ownerVersion.period_end_date
        )
      : null;

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-[var(--border)]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)] mb-1">
            {activeMembership
              ? activeMembership.role === "owner"
                ? "Owner workspace"
                : "Staff view (read-only)"
              : "First-time setup"}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-normal text-[var(--ink)]">
            {activeMembership?.outlet ? activeMembership.outlet.name : "Your café outlet"}
          </h1>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            Signed in as <span className="font-medium text-[var(--ink)]">{user.email}</span>
          </p>
        </div>

        <form action="/auth/sign-out" method="post">
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 border border-[var(--border-strong)] text-xs sm:text-sm font-medium text-[var(--ink)] rounded-sm hover:bg-[var(--surface)]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </form>
      </div>

      {/* Case 1: Owner without an outlet yet */}
      {!activeMembership?.outlet && <OutletSetupForm />}

      {/* Case 2: Owner with saved outlet */}
      {activeMembership?.outlet && activeMembership.role === "owner" && (
        <div className="space-y-6">
          {/* Primary Phase 2 action card */}
          {!ownerVersion ? (
            <div className="border border-[var(--accent)] bg-[var(--accent-tint)]/60 p-6 rounded-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                  Return offer · Not set up yet
                </p>
                <h2 className="font-display text-2xl font-normal text-[var(--ink)] mt-1">
                  Create your Wednesday return offer
                </h2>
                <p className="text-sm text-[var(--ink-muted)] mt-1">
                  Pick active dates, check your cap and break-even, approve terms and generate
                  the editor brief.
                </p>
              </div>
              <Link
                href="/app/offer"
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 bg-[var(--accent)] text-[#FAF9F6] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)] shrink-0"
              >
                Create return offer
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="border border-[var(--border-strong)] bg-[var(--surface-raised)] p-6 rounded-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                    Offer v{ownerVersion.version_number} ·{" "}
                    {(ownerCampaign?.status ?? ownerVersion.state).toUpperCase()}
                  </p>
                  <h2 className="font-display text-2xl font-normal text-[var(--ink)] mt-0.5">
                    {nextReturnDate
                      ? `Next eligible: ${formatIstDate(nextReturnDate)}`
                      : "No future return date"}
                  </h2>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href="/app/offer"
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-4 bg-[var(--accent)] text-[#FAF9F6] text-xs sm:text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)]"
                  >
                    Manage offer
                  </Link>
                  <Link
                    href={`/app/brief?versionId=${ownerVersion.id}`}
                    className="inline-flex items-center gap-1.5 min-h-[42px] px-4 border border-[var(--ink)] text-xs sm:text-sm font-semibold text-[var(--ink)] rounded-sm hover:bg-[var(--surface)]"
                  >
                    <FileText className="h-4 w-4" aria-hidden="true" />
                    Editor brief
                  </Link>
                </div>
              </div>
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[var(--border)] text-sm tabular-nums">
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">Budget cap</dt>
                  <dd className="font-semibold text-[var(--ink)]">
                    {fundingPeriod
                      ? formatPaiseToINR(Number(fundingPeriod.budget_cap_paise))
                      : "Draft only"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">Spent / reserved</dt>
                  <dd className="font-semibold text-[var(--ink)]">
                    {fundingPeriod
                      ? `${formatPaiseToINR(Number(fundingPeriod.spent_paise))} / ${formatPaiseToINR(Number(fundingPeriod.reserved_paise))}`
                      : "₹0 / ₹0"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[var(--ink-muted)]">Local window</dt>
                  <dd className="font-medium text-[var(--ink)]">
                    {ownerVersion.start_time_local}–{ownerVersion.end_time_local} IST
                  </dd>
                </div>
              </dl>
            </div>
          )}

          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 border border-[var(--border)] bg-[var(--surface)]/60 p-5 rounded-sm text-sm">
            <div>
              <dt className="text-xs text-[var(--ink-muted)]">Neighbourhood / city</dt>
              <dd className="font-medium text-[var(--ink)] mt-0.5">
                {activeMembership.outlet.location}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--ink-muted)]">Time zone</dt>
              <dd className="font-medium text-[var(--ink)] mt-0.5 tabular-nums">
                {activeMembership.outlet.timezone}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--ink-muted)]">Quiet period</dt>
              <dd className="font-medium text-[var(--ink)] mt-0.5">
                {activeMembership.outlet.quiet_period || "Not specified yet"}
              </dd>
            </div>
          </dl>

          <OutletSettingsForm outlet={activeMembership.outlet} />

          {/* Honest empty state for live guest issuance */}
          <div className="border border-dashed border-[var(--border-strong)] bg-[var(--bg)] p-6 rounded-sm space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Live guest issuance status
            </p>
            <h2 className="font-display text-xl text-[var(--ink)]">
              Zero real commitments yet
            </h2>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
              Phase 2 stores your offer terms, schedule and budget safeguards. Live QR passes,
              guest claims, scanning and automated reports are not active in this release.
            </p>
            <div className="pt-2">
              <Link
                href="/demo"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:underline underline-offset-4 min-h-[40px]"
              >
                Open the separate Wednesday demo (fictional café)
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Case 3: Staff member (read-only approved operational terms ONLY — zero drafts or financials) */}
      {activeMembership?.outlet && activeMembership.role === "staff" && (
        <div className="space-y-6">
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 border border-[var(--border)] bg-[var(--surface)]/60 p-5 rounded-sm text-sm">
            <div>
              <dt className="text-xs text-[var(--ink-muted)]">Assigned café</dt>
              <dd className="font-medium text-[var(--ink)] mt-0.5">
                {activeMembership.outlet.name}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--ink-muted)]">Location</dt>
              <dd className="font-medium text-[var(--ink)] mt-0.5">
                {activeMembership.outlet.location}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--ink-muted)]">Quiet period</dt>
              <dd className="font-medium text-[var(--ink)] mt-0.5">
                {activeMembership.outlet.quiet_period || "Ask your owner"}
              </dd>
            </div>
          </dl>

          {staffTerms && (
            <section className="border border-[var(--accent)]/40 bg-[var(--accent-tint)]/45 p-6 rounded-sm space-y-3 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                Approved operational terms · v{staffTerms.version_number} ({staffTerms.campaign_status})
              </p>
              <h2 className="font-display text-2xl font-normal text-[var(--ink)]">
                {staffTerms.name}
              </h2>
              <p>
                <strong>Qualifying purchase:</strong> {staffTerms.qualifying_purchase}
              </p>
              <p>
                <strong>Reward:</strong> {staffTerms.reward_item}
              </p>
              <p className="tabular-nums">
                <strong>Hours:</strong>{" "}
                {formatWindowRangeIst(staffTerms.start_time_local, staffTerms.end_time_local)}
              </p>
              <p className="tabular-nums">
                <strong>Active dates:</strong>{" "}
                {(staffTerms.active_dates ?? []).join(", ") || "None"}
              </p>
            </section>
          )}

          <section className="border border-[var(--border)] bg-[var(--surface-raised)] p-6 rounded-sm space-y-4">
            <h2 className="font-display text-2xl font-normal text-[var(--ink)]">
              Counter walkthrough
            </h2>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
              Staff accounts can view only approved operational terms and this checklist. Drafts,
              financial budgets, settings, role assignments and pilot enquiries are restricted to
              owners and HouseHour admin.
            </p>
            <ol className="space-y-3 text-sm text-[var(--ink)] list-decimal list-inside">
              <li>
                <strong>After a guest pays:</strong> show the café’s return cue card so they can
                save the pass for the announced Wednesday window. Never promise a free item for
                watching a Reel alone.
              </li>
              <li>
                <strong>On the return Wednesday:</strong> check that the current time is inside
                the announced window (start inclusive, end exclusive IST).
              </li>
              <li>
                <strong>Confirm the qualifying purchase:</strong> verify the required drinks are
                billed before handing over the reward. One pass covers one reward only.
              </li>
            </ol>
          </section>
        </div>
      )}
    </div>
  );
}
