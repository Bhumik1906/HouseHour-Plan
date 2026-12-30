import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { buildDefaultDraftTemplate } from "@/lib/campaign-validation";
import { getIstParts } from "@/lib/schedule";
import {
  OfferWorkbench,
  type FundingPeriodRow,
  type HistoryRow,
  type OfferVersionRow,
} from "@/components/offer-workbench";
import type { EntitledPlan } from "@/lib/finance";

export const metadata: Metadata = {
  title: "Return Offer & Budget",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function OfferPage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) redirect("/sign-in");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in?next=/app/offer");

  const { data: membership } = await supabase
    .from("outlet_members")
    .select("role, outlet_id, outlet:outlets(id, name, entitled_plan)")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership?.outlet_id || !membership.outlet) {
    redirect("/app");
  }

  // Staff are never permitted to access drafts or financial settings.
  if (membership.role !== "owner") {
    redirect("/app");
  }

  const outletId = membership.outlet_id as string;
  const outlet = membership.outlet as unknown as {
    id: string;
    name: string;
    entitled_plan: EntitledPlan;
  };

  const [{ data: campaign }, { data: versions }, { data: period }, { data: history }] =
    await Promise.all([
      supabase.from("campaigns").select("*").eq("outlet_id", outletId).maybeSingle(),
      supabase
        .from("campaign_versions")
        .select("*")
        .eq("outlet_id", outletId)
        .order("version_number", { ascending: false }),
      supabase
        .from("funding_periods")
        .select("*")
        .eq("outlet_id", outletId)
        .order("start_date", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("campaign_history")
        .select("id, action, version_id, note, created_at")
        .eq("outlet_id", outletId)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

  const versionRows = (versions ?? []) as OfferVersionRow[];
  const draftRow = versionRows.find((v) => v.is_draft) ?? null;
  const activeRow =
    versionRows.find((v) => v.id === campaign?.active_version_id) ?? null;
  const seedSource = draftRow ?? activeRow;

  const serverNow = new Date();
  const initialDraft = seedSource
    ? {
        expectedRevision: draftRow ? draftRow.revision : null,
        name: seedSource.name,
        qualifyingPurchase: seedSource.qualifying_purchase,
        rewardItem: seedSource.reward_item,
        guestTerms: seedSource.guest_terms ?? "",
        periodStartDate: seedSource.period_start_date,
        periodEndDate: seedSource.period_end_date,
        weekday: seedSource.weekday,
        startTimeLocal: seedSource.start_time_local,
        endTimeLocal: seedSource.end_time_local,
        activeDates: seedSource.active_dates ?? [],
        comparisonDates: seedSource.comparison_dates ?? [],
        selectedPackage: seedSource.selected_package,
        rewardCostRupees:
          seedSource.reward_cost_paise !== null
            ? String(Number(seedSource.reward_cost_paise) / 100)
            : "",
        budgetCapRupees:
          seedSource.budget_cap_paise !== null
            ? String(Number(seedSource.budget_cap_paise) / 100)
            : "",
        expectedRedemptions:
          seedSource.expected_redemptions !== null
            ? String(seedSource.expected_redemptions)
            : "",
        contributionRupees:
          seedSource.contribution_paise !== null
            ? String(Number(seedSource.contribution_paise) / 100)
            : "",
        staffExpenseRupees:
          seedSource.staff_expense_paise !== null
            ? String(Number(seedSource.staff_expense_paise) / 100)
            : "",
        extraExpenseRupees:
          seedSource.extra_expense_paise !== null
            ? String(Number(seedSource.extra_expense_paise) / 100)
            : "0",
        replacedEditingSpendRupees:
          seedSource.replaced_editing_spend_paise !== null
            ? String(Number(seedSource.replaced_editing_spend_paise) / 100)
            : "",
        economicWarningAcknowledged: seedSource.economic_warning_acknowledged,
      }
    : buildDefaultDraftTemplate(getIstParts(serverNow).isoDate);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 sm:py-12 space-y-6">
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
        <div>
          <Link
            href="/app"
            className="text-xs font-semibold text-[var(--accent)] hover:underline underline-offset-4"
          >
            ← Back to workspace
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl font-normal text-[var(--ink)] mt-2">
            Return offer &amp; budget
          </h1>
        </div>
        <span className="text-xs font-semibold px-2.5 py-1 border border-[var(--border-strong)] bg-[var(--surface)] rounded-sm uppercase">
          {outlet.entitled_plan.replace("_", " ")}
        </span>
      </div>

      <OfferWorkbench
        outletName={outlet.name}
        entitledPlan={outlet.entitled_plan}
        serverNowIso={serverNow.toISOString()}
        initialDraft={initialDraft}
        campaignStatus={
          (campaign?.status as
            | "draft"
            | "approved"
            | "paused"
            | "exhausted"
            | "closed"
            | null) ?? null
        }
        activeVersion={activeRow}
        versions={versionRows}
        fundingPeriod={(period as FundingPeriodRow | null) ?? null}
        history={(history ?? []) as HistoryRow[]}
      />
    </div>
  );
}
