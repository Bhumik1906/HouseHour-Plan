"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileText,
  Loader2,
  PauseCircle,
  PlayCircle,
  Save,
} from "lucide-react";
import {
  WEEKDAY_NAMES,
  compute30DayEndDate,
  formatIstDate,
  formatWindowRangeIst,
  getNextEligibleReturnDate,
  isExistingWindowOpenNow,
  listCandidateDatesInPeriod,
  validateOfferSchedule,
} from "@/lib/schedule";
import {
  calculateCampaignFinance,
  parseRedemptionCount,
  parseRupeesToPaise,
  type EntitledPlan,
} from "@/lib/finance";
import { formatPaiseToINR, type PlanSlug } from "@/lib/pricing";
import type { CampaignDraftPayload } from "@/lib/campaign-validation";

export interface OfferVersionRow {
  id: string;
  version_number: number;
  revision: number;
  is_draft: boolean;
  state: "draft" | "approved" | "superseded";
  name: string;
  qualifying_purchase: string;
  reward_item: string;
  guest_terms: string;
  period_start_date: string;
  period_end_date: string;
  weekday: number;
  start_time_local: string;
  end_time_local: string;
  active_dates: string[];
  comparison_dates: string[];
  selected_package: PlanSlug;
  package_fee_paise: number;
  reward_cost_paise: number | null;
  budget_cap_paise: number | null;
  expected_redemptions: number | null;
  contribution_paise: number | null;
  staff_expense_paise: number | null;
  extra_expense_paise: number | null;
  replaced_editing_spend_paise: number | null;
  projected_reward_cost_paise: number | null;
  projected_total_paise: number | null;
  additional_orders_needed: number | null;
  economic_warning_acknowledged: boolean;
  approved_at: string | null;
}

export interface FundingPeriodRow {
  id: string;
  start_date: string;
  end_date: string;
  budget_cap_paise: number;
  spent_paise: number;
  reserved_paise: number;
}

export interface HistoryRow {
  id: string;
  action: string;
  version_id: string | null;
  note: string;
  created_at: string;
}

interface OfferWorkbenchProps {
  outletName: string;
  entitledPlan: EntitledPlan;
  serverNowIso: string;
  initialDraft: CampaignDraftPayload;
  campaignStatus: "draft" | "approved" | "paused" | "exhausted" | "closed" | null;
  activeVersion: OfferVersionRow | null;
  versions: OfferVersionRow[];
  fundingPeriod: FundingPeriodRow | null;
  history: HistoryRow[];
}

function makeKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `approve-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function OfferWorkbench({
  outletName,
  entitledPlan,
  serverNowIso,
  initialDraft,
  campaignStatus,
  activeVersion,
  versions,
  fundingPeriod,
  history,
}: OfferWorkbenchProps) {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [form, setForm] = useState<CampaignDraftPayload>(initialDraft);
  const [compareEditing, setCompareEditing] = useState(
    Boolean(initialDraft.replacedEditingSpendRupees)
  );
  const [saving, setSaving] = useState(false);
  const [approving, setApproving] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const approvalKeyRef = useRef<string>(makeKey());

  const serverNow = useMemo(() => new Date(serverNowIso), [serverNowIso]);
  const spentPaise = Number(fundingPeriod?.spent_paise ?? 0);
  const reservedPaise = Number(fundingPeriod?.reserved_paise ?? 0);
  const hasCommitments = spentPaise > 0 || reservedPaise > 0;

  const candidateDates = useMemo(
    () => listCandidateDatesInPeriod(form.periodStartDate, form.weekday),
    [form.periodStartDate, form.weekday]
  );

  const scheduleValidation = useMemo(
    () =>
      validateOfferSchedule(
        {
          periodStartDate: form.periodStartDate,
          periodEndDate: form.periodEndDate,
          weekday: form.weekday,
          startTimeLocal: form.startTimeLocal,
          endTimeLocal: form.endTimeLocal,
          activeDates: form.activeDates,
          comparisonDates: form.comparisonDates,
        },
        serverNow,
        {
          existingActiveDates: activeVersion?.active_dates ?? [],
          requireFutureDate: true,
        }
      ),
    [form, serverNow, activeVersion]
  );

  const nextReturnDate = useMemo(
    () =>
      getNextEligibleReturnDate(
        form.activeDates.filter((d) => !form.comparisonDates.includes(d)),
        serverNow,
        form.periodStartDate,
        form.periodEndDate
      ),
    [form.activeDates, form.comparisonDates, serverNow, form.periodStartDate, form.periodEndDate]
  );

  const existingOpenStatus = useMemo(
    () =>
      activeVersion
        ? isExistingWindowOpenNow(
            {
              activeDates: activeVersion.active_dates,
              comparisonDates: activeVersion.comparison_dates,
              startTimeLocal: activeVersion.start_time_local,
              endTimeLocal: activeVersion.end_time_local,
            },
            serverNow
          )
        : null,
    [activeVersion, serverNow]
  );

  const financePreview = useMemo(() => {
    const reward = parseRupeesToPaise(form.rewardCostRupees, {
      allowZero: false,
      fieldLabel: "Reward cost",
    });
    const cap = parseRupeesToPaise(form.budgetCapRupees, {
      allowZero: true,
      fieldLabel: "Reward budget cap",
    });
    const count = parseRedemptionCount(form.expectedRedemptions, "Expected redemptions");
    const contrib = parseRupeesToPaise(form.contributionRupees, {
      allowZero: false,
      fieldLabel: "Contribution",
    });
    const staff = parseRupeesToPaise(form.staffExpenseRupees || "0", {
      allowZero: true,
      fieldLabel: "Staff expense",
    });
    const extra = parseRupeesToPaise(form.extraExpenseRupees || "0", {
      allowZero: true,
      fieldLabel: "Additional expense",
    });
    const replaced =
      compareEditing && form.replacedEditingSpendRupees.trim()
        ? parseRupeesToPaise(form.replacedEditingSpendRupees, {
            allowZero: true,
            fieldLabel: "Replaced editing spend",
          })
        : null;

    if (!reward.ok || !cap.ok || !count.ok || !contrib.ok || !staff.ok || !extra.ok) {
      return {
        ok: false as const,
        result: null,
        errors: [
          !reward.ok ? reward.error : null,
          !cap.ok ? cap.error : null,
          !count.ok ? count.error : null,
          !contrib.ok ? contrib.error : null,
          !staff.ok ? staff.error : null,
          !extra.ok ? extra.error : null,
          replaced && !replaced.ok ? replaced.error : null,
        ].filter(Boolean) as string[],
      };
    }

    const result = calculateCampaignFinance({
      selectedPackage: form.selectedPackage,
      rewardCostPaise: reward.paise,
      budgetCapPaise: cap.paise,
      expectedRedemptions: count.count,
      contributionPaise: contrib.paise,
      staffExpensePaise: staff.paise,
      extraExpensePaise: extra.paise,
      spentRewardPaise: spentPaise,
      reservedRewardPaise: reservedPaise,
      compareReplacedEditingSpend: compareEditing && Boolean(replaced?.ok),
      replacedEditingSpendPaise: replaced?.ok ? replaced.paise : 0,
    });

    return { ok: true as const, result, errors: [] };
  }, [form, compareEditing, spentPaise, reservedPaise]);

  const canApproveOnPackage =
    entitledPlan === "automate" || entitledPlan === "campaign_partner";

  function updateField<K extends keyof CampaignDraftPayload>(
    key: K,
    value: CampaignDraftPayload[K]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setStatusMessage(null);
  }

  function handlePeriodStartChange(startDate: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      updateField("periodStartDate", startDate);
      return;
    }
    const endDate = compute30DayEndDate(startDate);
    const matching = listCandidateDatesInPeriod(startDate, form.weekday);
    setForm((prev) => ({
      ...prev,
      periodStartDate: startDate,
      periodEndDate: endDate,
      activeDates: matching,
      comparisonDates: [],
    }));
    setStatusMessage(null);
  }

  function handleWeekdayChange(weekday: number) {
    const matching = listCandidateDatesInPeriod(form.periodStartDate, weekday);
    setForm((prev) => ({
      ...prev,
      weekday,
      activeDates: matching,
      comparisonDates: [],
    }));
  }

  function setDateClassification(date: string, kind: "active" | "comparison" | "skip") {
    setForm((prev) => {
      const nextActive = prev.activeDates.filter((d) => d !== date);
      const nextComp = prev.comparisonDates.filter((d) => d !== date);
      if (kind === "active") nextActive.push(date);
      if (kind === "comparison") nextComp.push(date);
      return {
        ...prev,
        activeDates: nextActive.sort(),
        comparisonDates: nextComp.sort(),
      };
    });
  }

  async function saveDraft(): Promise<number | null> {
    setErrorMessage(null);
    setStatusMessage(null);
    setFieldErrors({});
    setSaving(true);
    try {
      const res = await fetch("/api/campaign/draft", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          replacedEditingSpendRupees: compareEditing ? form.replacedEditingSpendRupees : "",
        }),
      });
      const data = (await res.json()) as {
        draft?: OfferVersionRow;
        error?: string;
        fieldErrors?: Record<string, string>;
        scheduleErrors?: string[];
      };
      if (!res.ok || !data.draft) {
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        setErrorMessage(
          data.error ??
            data.scheduleErrors?.[0] ??
            "Could not save draft. Your edits are still on screen."
        );
        return null;
      }
      setForm((prev) => ({ ...prev, expectedRevision: data.draft!.revision }));
      setStatusMessage(
        `Draft saved (v${data.draft.version_number}, revision ${data.draft.revision}).`
      );
      router.refresh();
      return data.draft.revision;
    } catch {
      setErrorMessage("Network error while saving draft. Your edits are preserved — please retry.");
      return null;
    } finally {
      setSaving(false);
    }
  }

  async function approveTerms() {
    setErrorMessage(null);
    setStatusMessage(null);
    setApproving(true);
    try {
      // Save latest draft first so server approval validates exact visible inputs.
      const savedRevision = await saveDraft();
      if (savedRevision === null) return;

      const res = await fetch("/api/campaign/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          expectedRevision: savedRevision,
          idempotencyKey: approvalKeyRef.current,
          economicWarningAcknowledged: form.economicWarningAcknowledged,
        }),
      });
      const data = (await res.json()) as {
        approved?: OfferVersionRow;
        error?: string;
        note?: string;
      };
      if (!res.ok || !data.approved) {
        setErrorMessage(data.error ?? "Approval failed. Please check the warnings above.");
        return;
      }
      approvalKeyRef.current = makeKey();
      setStatusMessage(
        data.note ??
          "Terms approved for future issuance. No real pass was created, no guest was notified, and nothing was published."
      );
      router.refresh();
    } catch {
      setErrorMessage("Network error during approval. Please retry safely.");
    } finally {
      setApproving(false);
    }
  }

  async function togglePause(action: "pause" | "resume") {
    setErrorMessage(null);
    setStatusMessage(null);
    setToggling(true);
    try {
      const res = await fetch(`/api/campaign/${action}`, { method: "POST" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMessage(data.error ?? `Could not ${action} offer.`);
        return;
      }
      setStatusMessage(
        action === "pause"
          ? "Offer paused. Unpublished editing assets are flagged for review; existing commitments remain intact."
          : "Offer resumed by owner."
      );
      router.refresh();
    } catch {
      setErrorMessage(`Network error while trying to ${action}.`);
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Honest issuance banner */}
      <div className="border border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn-ink)] p-4 rounded-sm text-xs sm:text-sm leading-relaxed">
        <strong>Authorisation only:</strong> Approving terms authorises them for future
        issuance. It does <strong>not</strong> create a real guest pass, notify guests, charge a
        fee or publish a campaign.
      </div>

      {/* Package eligibility banner */}
      {!canApproveOnPackage && (
        <div
          role="note"
          className="border border-[var(--border-strong)] bg-[var(--surface)] p-4 rounded-sm text-sm text-[var(--ink)]"
        >
          {entitledPlan === "studio" ? (
            <>
              <strong>Studio plan (editing only):</strong> You can explore an automation estimate
              below, but you cannot approve an automated return offer on Studio. Selecting a
              scenario never purchases or changes a subscription.
            </>
          ) : (
            <>
              <strong>Package confirmation needed:</strong> Your outlet’s eligible plan has not
              been assigned yet. You can save drafts and test scenarios, while approval waits
              until Bhumik confirms your package.
            </>
          )}
        </div>
      )}

      {/* Status / Error alerts */}
      {errorMessage && (
        <div
          role="alert"
          className="border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-ink)] p-4 rounded-sm flex items-start gap-2.5 text-sm"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}
      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="border border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)] p-4 rounded-sm flex items-start gap-2.5 text-sm"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Active offer controls bar */}
      {activeVersion && (
        <div className="border border-[var(--border)] bg-[var(--surface-raised)] p-4 rounded-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm">
          <div>
            <p className="font-medium text-[var(--ink)]">
              Current active version:{" "}
              <span className="tabular-nums font-semibold">v{activeVersion.version_number}</span>{" "}
              · Status:{" "}
              <span className="uppercase text-xs font-bold tracking-wider text-[var(--accent)]">
                {campaignStatus ?? "approved"}
              </span>
            </p>
            {existingOpenStatus && (
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                Previously promised window ({existingOpenStatus.windowIst}):{" "}
                <strong>{existingOpenStatus.open ? "Open right now" : "Closed right now"}</strong>
                . Never use a currently open window for a pass earned today.
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <Link
              href={`/app/brief?versionId=${activeVersion.id}`}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 border border-[var(--ink)] text-xs font-semibold text-[var(--ink)] rounded-sm hover:bg-[var(--surface)]"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Editor brief
            </Link>
            {campaignStatus === "paused" ? (
              <button
                type="button"
                disabled={toggling}
                onClick={() => togglePause("resume")}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 bg-[var(--accent)] text-[#FAF9F6] text-xs font-semibold rounded-sm hover:bg-[var(--accent-hover)] disabled:opacity-50"
              >
                <PlayCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Resume
              </button>
            ) : (
              <button
                type="button"
                disabled={toggling}
                onClick={() => togglePause("pause")}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 border border-[var(--warn-ink)] text-[var(--warn-ink)] text-xs font-semibold rounded-sm hover:bg-[var(--warn-bg)] disabled:opacity-50"
              >
                <PauseCircle className="h-3.5 w-3.5" aria-hidden="true" />
                Pause offer
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3-Step Selector */}
      <nav aria-label="Offer setup decisions" className="grid grid-cols-3 gap-2">
        {[
          { id: 1 as const, label: "1. Offer & schedule" },
          { id: 2 as const, label: "2. Budget & economics" },
          { id: 3 as const, label: "3. Review & decide" },
        ].map((item) => {
          const active = step === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? "step" : undefined}
              onClick={() => setStep(item.id)}
              className={`min-h-[46px] px-3 py-2 text-xs sm:text-sm font-semibold border rounded-sm text-center transition-colors ${
                active
                  ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:bg-[var(--surface)]"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* STEP 1 — OFFER & SCHEDULE */}
      {step === 1 && (
        <section className="border border-[var(--border)] bg-[var(--surface-raised)] p-5 sm:p-7 rounded-sm space-y-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              Decision A · {outletName}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-normal text-[var(--ink)] mt-1">
              Define the offer &amp; schedule
            </h2>
            <p className="text-sm text-[var(--ink-muted)] mt-1">
              Guests earn a return pass after paying on an earlier visit. Seeing a Reel never
              earns a reward. All dates use <strong>Asia/Kolkata (IST)</strong>.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="offer-name" className="block text-sm font-semibold mb-1.5">
                Campaign name
              </label>
              <input
                id="offer-name"
                type="text"
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm"
              />
              {fieldErrors.name && (
                <p className="mt-1 text-xs text-[var(--danger-ink)]">{fieldErrors.name}</p>
              )}
            </div>
            <div>
              <label htmlFor="offer-reward" className="block text-sm font-semibold mb-1.5">
                Reward item
              </label>
              <input
                id="offer-reward"
                type="text"
                value={form.rewardItem}
                onChange={(e) => updateField("rewardItem", e.target.value)}
                className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="offer-qualifying" className="block text-sm font-semibold mb-1.5">
              Qualifying return purchase
            </label>
            <input
              id="offer-qualifying"
              type="text"
              value={form.qualifyingPurchase}
              onChange={(e) => updateField("qualifyingPurchase", e.target.value)}
              className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm"
            />
          </div>

          <div>
            <label htmlFor="offer-terms" className="block text-sm font-semibold mb-1.5">
              Clear guest-facing terms
            </label>
            <textarea
              id="offer-terms"
              rows={2}
              value={form.guestTerms}
              onChange={(e) => updateField("guestTerms", e.target.value)}
              className="w-full p-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2 border-t border-[var(--border)]">
            <div>
              <label htmlFor="offer-start-date" className="block text-xs font-semibold mb-1.5">
                30-day period start (IST)
              </label>
              <input
                id="offer-start-date"
                type="date"
                value={form.periodStartDate}
                onChange={(e) => handlePeriodStartChange(e.target.value)}
                className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm tabular-nums"
              />
              <p className="text-[11px] text-[var(--ink-muted)] mt-1 tabular-nums">
                Ends {form.periodEndDate} (inclusive)
              </p>
            </div>

            <div>
              <label htmlFor="offer-weekday" className="block text-xs font-semibold mb-1.5">
                Offer weekday
              </label>
              <select
                id="offer-weekday"
                value={form.weekday}
                onChange={(e) => handleWeekdayChange(Number(e.target.value))}
                className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm"
              >
                {WEEKDAY_NAMES.map((day, idx) => (
                  <option key={day} value={idx}>
                    {day}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="offer-start-time" className="block text-xs font-semibold mb-1.5">
                Start time (inclusive)
              </label>
              <input
                id="offer-start-time"
                type="time"
                value={form.startTimeLocal}
                onChange={(e) => updateField("startTimeLocal", e.target.value)}
                className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="offer-end-time" className="block text-xs font-semibold mb-1.5">
                End time (exclusive)
              </label>
              <input
                id="offer-end-time"
                type="time"
                value={form.endTimeLocal}
                onChange={(e) => updateField("endTimeLocal", e.target.value)}
                className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Choose active vs comparison dates inside the 30-day period
            </p>
            <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-sm bg-[var(--bg)]">
              {candidateDates.map((d) => {
                const isActive = form.activeDates.includes(d);
                const isComp = form.comparisonDates.includes(d);
                return (
                  <div
                    key={d}
                    className="p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-sm"
                  >
                    <span className="font-medium tabular-nums text-[var(--ink)]">
                      {formatIstDate(d)}
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setDateClassification(d, "active")}
                        className={`min-h-[36px] px-3 text-xs font-semibold border rounded-sm ${
                          isActive
                            ? "border-[var(--accent)] bg-[var(--accent)] text-[#FAF9F6]"
                            : "border-[var(--border-strong)] text-[var(--ink)] hover:bg-[var(--surface)]"
                        }`}
                      >
                        Active
                      </button>
                      <button
                        type="button"
                        aria-pressed={isComp}
                        onClick={() => setDateClassification(d, "comparison")}
                        className={`min-h-[36px] px-3 text-xs font-semibold border rounded-sm ${
                          isComp
                            ? "border-[var(--warn-ink)] bg-[var(--warn-bg)] text-[var(--warn-ink)]"
                            : "border-[var(--border-strong)] text-[var(--ink)] hover:bg-[var(--surface)]"
                        }`}
                      >
                        Comparison
                      </button>
                      <button
                        type="button"
                        aria-pressed={!isActive && !isComp}
                        onClick={() => setDateClassification(d, "skip")}
                        className={`min-h-[36px] px-3 text-xs font-medium border rounded-sm ${
                          !isActive && !isComp
                            ? "border-[var(--ink)] bg-[var(--surface)] text-[var(--ink)]"
                            : "border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--surface)]"
                        }`}
                      >
                        Skip
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Next eligible return date summary */}
          <div className="p-4 border border-[var(--accent)]/40 bg-[var(--accent-tint)]/55 rounded-sm text-sm">
            {nextReturnDate ? (
              <>
                <p className="font-semibold text-[var(--accent)]">
                  Next eligible return date (if a guest pays today):{" "}
                  <span className="tabular-nums">{formatIstDate(nextReturnDate)}</span>
                </p>
                <p className="text-xs text-[var(--ink-muted)] mt-1 tabular-nums">
                  {formatWindowRangeIst(form.startTimeLocal, form.endTimeLocal)}. Strictly later
                  than today in IST.
                </p>
              </>
            ) : (
              <p className="font-semibold text-[var(--danger-ink)]">
                No future return date remains in this funded period. Add an active future date
                or choose a new 30-day period.
              </p>
            )}
          </div>

          {!scheduleValidation.ok && (
            <ul className="space-y-1 text-xs text-[var(--danger-ink)] list-disc list-inside">
              {scheduleValidation.errors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap justify-between gap-3 pt-3 border-t border-[var(--border)]">
            <button
              type="button"
              disabled={saving}
              onClick={saveDraft}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 border border-[var(--ink)] text-sm font-medium rounded-sm hover:bg-[var(--surface)]"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save draft
            </button>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-5 bg-[var(--accent)] text-[#FAF9F6] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)]"
            >
              Continue to budget
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* STEP 2 — BUDGET & ECONOMICS */}
      {step === 2 && (
        <section className="border border-[var(--border)] bg-[var(--surface-raised)] p-5 sm:p-7 rounded-sm space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              Decision B · Assumptions (never reserve funds)
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-normal text-[var(--ink)] mt-1">
              Set the budget &amp; break-even
            </h2>
            <p className="text-sm text-[var(--ink-muted)] mt-1 leading-relaxed">
              Contribution means what remains from one qualifying bill after its variable costs,
              before subtracting the promotional reward.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label htmlFor="fin-package" className="block text-xs font-semibold mb-1.5">
                Package scenario (server gates approval)
              </label>
              <select
                id="fin-package"
                value={form.selectedPackage}
                onChange={(e) =>
                  updateField("selectedPackage", e.target.value as PlanSlug)
                }
                className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm"
              >
                <option value="automate">Automate — ₹1,499</option>
                <option value="studio">Studio — ₹2,500 (editing only)</option>
                <option value="campaign_partner">Campaign Partner — ₹3,999</option>
              </select>
            </div>
            <div>
              <label htmlFor="fin-reward" className="block text-xs font-semibold mb-1.5">
                Reward cost per redemption (₹)
              </label>
              <input
                id="fin-reward"
                type="text"
                inputMode="decimal"
                value={form.rewardCostRupees}
                onChange={(e) => updateField("rewardCostRupees", e.target.value)}
                className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="fin-cap" className="block text-xs font-semibold mb-1.5">
                Reward budget cap (₹)
              </label>
              <input
                id="fin-cap"
                type="text"
                inputMode="decimal"
                value={form.budgetCapRupees}
                onChange={(e) => updateField("budgetCapRupees", e.target.value)}
                className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="fin-expected" className="block text-xs font-semibold mb-1.5">
                {hasCommitments
                  ? "Further expected redemptions"
                  : "Expected redemptions (30 days)"}
              </label>
              <input
                id="fin-expected"
                type="text"
                inputMode="numeric"
                value={form.expectedRedemptions}
                onChange={(e) => updateField("expectedRedemptions", e.target.value)}
                className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="fin-contrib" className="block text-xs font-semibold mb-1.5">
                Contribution per extra bill (₹)
              </label>
              <input
                id="fin-contrib"
                type="text"
                inputMode="decimal"
                value={form.contributionRupees}
                onChange={(e) => updateField("contributionRupees", e.target.value)}
                className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="fin-staff" className="block text-xs font-semibold mb-1.5">
                Additional staff expense (₹)
              </label>
              <input
                id="fin-staff"
                type="text"
                inputMode="decimal"
                value={form.staffExpenseRupees}
                onChange={(e) => updateField("staffExpenseRupees", e.target.value)}
                className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="fin-extra" className="block text-xs font-semibold mb-1.5">
                Optional extra expense (₹)
              </label>
              <input
                id="fin-extra"
                type="text"
                inputMode="decimal"
                value={form.extraExpenseRupees}
                onChange={(e) => updateField("extraExpenseRupees", e.target.value)}
                className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm tabular-nums"
              />
            </div>
          </div>

          {/* Optional editing spend comparison (default OFF) */}
          <div className="pt-3 border-t border-[var(--border)] space-y-2">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[var(--ink)] cursor-pointer">
              <input
                type="checkbox"
                checked={compareEditing}
                onChange={(e) => setCompareEditing(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              Compare against documented editing spend this replaces (optional, off by default)
            </label>
            {compareEditing && (
              <div className="max-w-xs">
                <label htmlFor="fin-replaced-editing" className="block text-xs font-semibold mb-1">
                  Documented monthly editing spend replaced (₹)
                </label>
                <input
                  id="fin-replaced-editing"
                  type="text"
                  inputMode="decimal"
                  value={form.replacedEditingSpendRupees}
                  onChange={(e) => updateField("replacedEditingSpendRupees", e.target.value)}
                  className="w-full min-h-[42px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm tabular-nums"
                />
              </div>
            )}
          </div>

          {!financePreview.ok && (
            <ul className="space-y-1 text-xs text-[var(--danger-ink)] list-disc list-inside">
              {financePreview.errors.map((err) => (
                <li key={err}>{err}</li>
              ))}
            </ul>
          )}

          {financePreview.ok && financePreview.result && (
            <div className="border border-[var(--border)] bg-[var(--bg)] p-5 rounded-sm space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
                <div>
                  <p className="text-xs text-[var(--ink-muted)]">Total projected cost</p>
                  <p className="font-display text-2xl text-[var(--ink)] mt-0.5">
                    {formatPaiseToINR(financePreview.result.projectedTotalPaise)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--ink-muted)]">Extra orders needed</p>
                  <p className="font-display text-2xl text-[var(--ink)] mt-0.5">
                    {financePreview.result.additionalOrdersNeeded}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--ink-muted)]">Max funded rewards</p>
                  <p className="font-display text-2xl text-[var(--accent)] mt-0.5">
                    {financePreview.result.maxFurtherRewards}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--ink-muted)]">Available reward cap</p>
                  <p className="font-display text-2xl text-[var(--ink)] mt-0.5">
                    {formatPaiseToINR(Math.max(0, financePreview.result.availableRewardBudgetPaise))}
                  </p>
                </div>
              </div>

              <p
                className={`text-sm font-medium p-3 rounded-sm border ${
                  financePreview.result.exceedsBudgetCap
                    ? "bg-[var(--danger-bg)] border-[var(--danger-border)] text-[var(--danger-ink)]"
                    : financePreview.result.exceedsExpectedVolume
                      ? "bg-[var(--warn-bg)] border-[var(--warn-border)] text-[var(--warn-ink)]"
                      : "bg-[var(--accent-tint)] border-[var(--accent)]/30 text-[var(--accent)]"
                }`}
              >
                {financePreview.result.volumeGuidanceMessage}
              </p>

              {financePreview.result.editingComparison && (
                <p className="text-xs text-[var(--ink-muted)] border-t border-[var(--border)] pt-3 tabular-nums">
                  <strong>Separate comparison only (full fee unchanged):</strong> subtracting{" "}
                  {formatPaiseToINR(
                    financePreview.result.editingComparison.replacedEditingSpendPaise
                  )}{" "}
                  of replaced editing spend yields{" "}
                  {formatPaiseToINR(
                    financePreview.result.editingComparison.effectiveIncrementalTotalPaise
                  )}{" "}
                  incremental cost ({financePreview.result.editingComparison.effectiveOrdersNeeded}{" "}
                  extra orders).
                </p>
              )}

              {hasCommitments && (
                <p className="text-xs text-[var(--ink-muted)] tabular-nums">
                  Recorded commitments preserved at original values: spent{" "}
                  {formatPaiseToINR(spentPaise)}, reserved {formatPaiseToINR(reservedPaise)}.
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap justify-between gap-3 pt-3 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 border border-[var(--border-strong)] text-sm font-medium rounded-sm hover:bg-[var(--surface)]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={saveDraft}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 border border-[var(--ink)] text-sm font-medium rounded-sm hover:bg-[var(--surface)]"
              >
                Save draft
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-5 bg-[var(--accent)] text-[#FAF9F6] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)]"
              >
                Review &amp; decide
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* STEP 3 — REVIEW & DECIDE */}
      {step === 3 && (
        <section className="border border-[var(--border)] bg-[var(--surface-raised)] p-5 sm:p-7 rounded-sm space-y-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              Decision C · Final owner review
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-normal text-[var(--ink)] mt-1">
              Review terms before approving
            </h2>
          </div>

          <dl className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)] text-sm">
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[var(--ink-muted)]">Purchase condition &amp; reward</dt>
              <dd className="font-medium text-right">
                {form.qualifyingPurchase} → {form.rewardItem}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[var(--ink-muted)]">Window (IST)</dt>
              <dd className="font-medium text-right tabular-nums">
                {formatWindowRangeIst(form.startTimeLocal, form.endTimeLocal)}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[var(--ink-muted)]">Active dates</dt>
              <dd className="font-medium text-right tabular-nums">
                {form.activeDates.length > 0 ? form.activeDates.join(", ") : "None"}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-[var(--ink-muted)]">Comparison dates (no offer)</dt>
              <dd className="font-medium text-right tabular-nums">
                {form.comparisonDates.length > 0 ? form.comparisonDates.join(", ") : "None"}
              </dd>
            </div>
            {financePreview.ok && financePreview.result && (
              <>
                <div className="py-3 flex justify-between gap-4 tabular-nums">
                  <dt className="text-[var(--ink-muted)]">Package fee (30 days)</dt>
                  <dd className="font-semibold">
                    {formatPaiseToINR(financePreview.result.packageFeePaise)}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4 tabular-nums">
                  <dt className="text-[var(--ink-muted)]">Estimated reward cost</dt>
                  <dd className="font-semibold">
                    {formatPaiseToINR(financePreview.result.projectedRewardCostPaise)}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4 tabular-nums">
                  <dt className="text-[var(--ink-muted)]">Total projected cost</dt>
                  <dd className="font-semibold text-[var(--ink)]">
                    {formatPaiseToINR(financePreview.result.projectedTotalPaise)}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4 tabular-nums">
                  <dt className="text-[var(--ink-muted)]">Additional paid orders needed</dt>
                  <dd className="font-semibold text-[var(--accent)]">
                    {financePreview.result.additionalOrdersNeeded}
                  </dd>
                </div>
              </>
            )}
          </dl>

          {financePreview.ok && financePreview.result?.warningMessages.map((msg) => (
            <div
              key={msg}
              role="alert"
              className="p-3.5 rounded-sm border border-[var(--warn-border)] bg-[var(--warn-bg)] text-xs sm:text-sm text-[var(--warn-ink)]"
            >
              {msg}
            </div>
          ))}

          {financePreview.ok && financePreview.result?.requiresEconomicAcknowledgement && (
            <label className="flex items-start gap-2.5 text-xs sm:text-sm text-[var(--ink)] cursor-pointer p-3.5 border border-[var(--border-strong)] bg-[var(--bg)] rounded-sm">
              <input
                type="checkbox"
                checked={form.economicWarningAcknowledged}
                onChange={(e) =>
                  updateField("economicWarningAcknowledged", e.target.checked)
                }
                className="h-4 w-4 accent-[var(--accent)] mt-0.5 shrink-0"
              />
              <span>
                I understand the shortfall risk above under the assumption of at most one extra
                paid bill per redemption, and still want to approve these terms.
              </span>
            </label>
          )}

          <div className="flex flex-wrap justify-between gap-3 pt-4 border-t border-[var(--border)]">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 border border-[var(--border-strong)] text-sm font-medium rounded-sm hover:bg-[var(--surface)]"
            >
              Edit assumptions
            </button>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={saving || approving}
                onClick={saveDraft}
                className="inline-flex items-center gap-1.5 min-h-[46px] px-4 border border-[var(--ink)] text-sm font-medium rounded-sm hover:bg-[var(--surface)] disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save draft
              </button>
              <button
                type="button"
                disabled={
                  approving ||
                  saving ||
                  !canApproveOnPackage ||
                  !scheduleValidation.ok ||
                  !financePreview.ok ||
                  Boolean(financePreview.result?.exceedsBudgetCap)
                }
                onClick={approveTerms}
                className="inline-flex items-center gap-1.5 min-h-[46px] px-6 bg-[var(--accent)] text-[#FAF9F6] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {approving && <Loader2 className="h-4 w-4 animate-spin" />}
                Approve terms
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Version & change history */}
      {(versions.length > 0 || history.length > 0) && (
        <section className="border border-[var(--border)] bg-[var(--bg)] p-5 rounded-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-xl font-normal text-[var(--ink)]">
              Version &amp; decision history
            </h2>
            {versions[0] && (
              <Link
                href={`/app/brief?versionId=${activeVersion?.id ?? versions[0].id}`}
                className="text-xs font-semibold text-[var(--accent)] hover:underline underline-offset-4"
              >
                Open editor brief →
              </Link>
            )}
          </div>
          <ul className="divide-y divide-[var(--border)] text-xs">
            {history.map((item) => (
              <li key={item.id} className="py-2 flex justify-between gap-4">
                <span className="text-[var(--ink)]">
                  <strong className="uppercase tracking-wider text-[var(--accent)] mr-2">
                    {item.action}
                  </strong>
                  {item.note}
                </span>
                <span className="text-[var(--ink-muted)] tabular-nums shrink-0">
                  {new Date(item.created_at).toLocaleString("en-IN", {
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
    </div>
  );
}
