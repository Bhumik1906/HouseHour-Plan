"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, RotateCcw, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import {
  DEMO_CAFES,
  DEMO_STEP_TITLES,
  DEMO_TIME_LABELS,
  computeDemoBudget,
  createInitialDemoState,
  defaultPerspectiveForStep,
  defaultTimeForStep,
  getDemoCafe,
  type DemoCafeId,
  type DemoPerspective,
  type DemoReturnOutcome,
  type DemoSimulatedTime,
  type DemoState,
  type DemoStep,
} from "@/lib/demo-fixture";
import { formatPaiseToINR } from "@/lib/pricing";

const STEPS: readonly DemoStep[] = [1, 2, 3, 4, 5];
const PERSPECTIVES: readonly { id: DemoPerspective; label: string }[] = [
  { id: "owner", label: "Owner" },
  { id: "guest", label: "Guest" },
  { id: "staff", label: "Staff" },
];

export function WednesdayDemo() {
  const [state, setState] = useState<DemoState>(() =>
    createInitialDemoState("alkapuri_roast")
  );

  const cafe = getDemoCafe(state.cafeId);
  const budget = computeDemoBudget(cafe, state.summaryStage);
  const claimedBudget = computeDemoBudget(cafe, "claimed");
  const redeemedBudget = computeDemoBudget(cafe, "redeemed");

  function switchCafe(cafeId: DemoCafeId) {
    setState(createInitialDemoState(cafeId));
  }

  function restart() {
    setState(createInitialDemoState(state.cafeId));
  }

  function goToStep(step: DemoStep) {
    setState((prev) => ({
      ...prev,
      step,
      perspective: defaultPerspectiveForStep(step),
      simulatedTime: defaultTimeForStep(step),
      passSaved: step >= 3 ? true : prev.passSaved,
      returnOutcome:
        step === 4 && prev.simulatedTime === "wed_window_expired"
          ? "expired"
          : prev.returnOutcome,
    }));
  }

  function handleTimeChange(simulatedTime: DemoSimulatedTime) {
    setState((prev) => ({
      ...prev,
      simulatedTime,
      returnOutcome:
        simulatedTime === "wed_window_expired"
          ? "expired"
          : prev.returnOutcome === "expired"
            ? "redeemed"
            : prev.returnOutcome,
    }));
  }

  function handleOutcomeChange(returnOutcome: DemoReturnOutcome) {
    setState((prev) => ({
      ...prev,
      returnOutcome,
      simulatedTime:
        returnOutcome === "expired" ? "wed_window_expired" : "wed_window_open",
    }));
  }

  return (
    <div className="space-y-6">
      {/* Persistent unmistakable demo banner */}
      <div
        role="status"
        className="border border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn-ink)] p-4 rounded-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
      >
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.12em]">
            Demo • fictional café
          </p>
          <p className="text-xs sm:text-sm mt-0.5">
            Simulated walk-through using isolated sample data and fixed January 2027 dates.
            No real accounts, live redemptions, QR codes or database writes occur here.
          </p>
        </div>
        <button
          type="button"
          onClick={restart}
          className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 text-xs font-semibold border border-[var(--warn-ink)]/40 bg-[var(--bg)] text-[var(--warn-ink)] rounded-sm hover:bg-[var(--surface)] shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Restart demo
        </button>
      </div>

      {/* Café switcher + perspective + simulated clock */}
      <div className="border border-[var(--border)] bg-[var(--surface-raised)] p-4 sm:p-5 rounded-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <fieldset>
            <legend className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)] mb-2">
              Fictional café sample
            </legend>
            <div className="flex flex-wrap gap-2">
              {DEMO_CAFES.map((item) => {
                const active = item.id === state.cafeId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => switchCafe(item.id)}
                    className={`min-h-[40px] px-3.5 text-xs sm:text-sm font-medium rounded-sm border transition-colors ${
                      active
                        ? "bg-[var(--accent)] text-[#FAF9F6] border-[var(--accent)]"
                        : "bg-[var(--bg)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--surface)]"
                    }`}
                  >
                    {item.name}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)] mb-2">
              Simulated perspective (demo only)
            </legend>
            <div className="inline-flex border border-[var(--border-strong)] rounded-sm overflow-hidden">
              {PERSPECTIVES.map((p) => {
                const active = state.perspective === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setState((prev) => ({ ...prev, perspective: p.id }))}
                    className={`min-h-[40px] px-3.5 text-xs sm:text-sm font-medium transition-colors border-r last:border-r-0 border-[var(--border-strong)] ${
                      active
                        ? "bg-[var(--ink)] text-[#FAF9F6]"
                        : "bg-[var(--bg)] text-[var(--ink)] hover:bg-[var(--surface)]"
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        {/* Simulated time bar */}
        <div className="pt-3 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm">
            <Clock className="h-4 w-4 text-[var(--accent)] shrink-0" aria-hidden="true" />
            <span className="font-medium text-[var(--ink)] tabular-nums">
              {DEMO_TIME_LABELS[state.simulatedTime]}
            </span>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Advance simulated clock">
            <button
              type="button"
              aria-pressed={state.simulatedTime === "mon_post_purchase"}
              onClick={() => handleTimeChange("mon_post_purchase")}
              className={`min-h-[36px] px-2.5 text-xs font-medium border rounded-sm ${
                state.simulatedTime === "mon_post_purchase"
                  ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)]"
                  : "border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--surface)]"
              }`}
            >
              Mon 4 Jan · 4:15 pm
            </button>
            <button
              type="button"
              aria-pressed={state.simulatedTime === "wed_window_open"}
              onClick={() => handleTimeChange("wed_window_open")}
              className={`min-h-[36px] px-2.5 text-xs font-medium border rounded-sm ${
                state.simulatedTime === "wed_window_open"
                  ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)]"
                  : "border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--surface)]"
              }`}
            >
              Wed 6 Jan · 2:40 pm
            </button>
            <button
              type="button"
              aria-pressed={state.simulatedTime === "wed_window_expired"}
              onClick={() => handleTimeChange("wed_window_expired")}
              className={`min-h-[36px] px-2.5 text-xs font-medium border rounded-sm ${
                state.simulatedTime === "wed_window_expired"
                  ? "border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn-ink)]"
                  : "border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--surface)]"
              }`}
            >
              Wed 6 Jan · 5:10 pm
            </button>
          </div>
        </div>
      </div>

      {/* Step progress nav */}
      <nav aria-label="Demo steps" className="grid grid-cols-5 gap-1.5 sm:gap-2">
        {STEPS.map((s) => {
          const active = state.step === s;
          const completed = state.step > s;
          return (
            <button
              key={s}
              type="button"
              aria-current={active ? "step" : undefined}
              onClick={() => goToStep(s)}
              className={`text-left p-2 sm:p-3 border rounded-sm transition-colors min-h-[48px] ${
                active
                  ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--ink)]"
                  : completed
                    ? "border-[var(--border-strong)] bg-[var(--surface-raised)] text-[var(--ink)]"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] hover:bg-[var(--surface)]"
              }`}
            >
              <span className="block text-[11px] font-semibold tabular-nums text-[var(--accent)]">
                Step {s}
              </span>
              <span className="hidden sm:block text-xs font-medium leading-tight mt-0.5">
                {DEMO_STEP_TITLES[s]}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Main step stage */}
      <section
        aria-live="polite"
        className="border border-[var(--border)] bg-[var(--surface-raised)] p-5 sm:p-8 rounded-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-6 border-b border-[var(--border)]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
              Step {state.step} of 5 · {DEMO_STEP_TITLES[state.step]}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-normal text-[var(--ink)] mt-1">
              {cafe.name}
            </h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">{cafe.neighbourhood}</p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 border border-[var(--border-strong)] bg-[var(--surface)] text-[var(--ink)] rounded-sm">
            Viewing as: {state.perspective.charAt(0).toUpperCase() + state.perspective.slice(1)}
          </span>
        </div>

        {/* STEP 1 */}
        {state.step === 1 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border border-[var(--border)] bg-[var(--bg)] p-4 rounded-sm tabular-nums">
              <div>
                <p className="text-xs text-[var(--ink-muted)]">Reward cost per claim</p>
                <p className="font-display text-2xl text-[var(--ink)] mt-0.5">
                  {formatPaiseToINR(cafe.rewardUnitPaise)}
                </p>
                <p className="text-xs text-[var(--ink-muted)]">{cafe.rewardItem}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--ink-muted)]">Agreed budget cap</p>
                <p className="font-display text-2xl text-[var(--ink)] mt-0.5">
                  {formatPaiseToINR(cafe.capPaise)}
                </p>
                <p className="text-xs text-[var(--ink-muted)]">Up to {cafe.maxRewards} redemptions</p>
              </div>
              <div>
                <p className="text-xs text-[var(--ink-muted)]">Return condition</p>
                <p className="font-display text-xl text-[var(--ink)] mt-1">
                  {cafe.qualifyingPurchase}
                </p>
                <p className="text-xs text-[var(--ink-muted)]">{cafe.returnShortDate}</p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)] mb-3">
                Original 4-frame Reel storyboard (no approved footage yet)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[var(--border)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)]">
                {cafe.storyboard.map((frame) => (
                  <div key={frame.number} className="p-4 flex flex-col justify-between bg-[var(--bg)]">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--accent)] tabular-nums">
                        Frame {frame.number} · {frame.label}
                      </p>
                      <p className="mt-2 text-xs text-[var(--ink)] font-medium leading-relaxed">
                        {frame.visual}
                      </p>
                    </div>
                    <p className="mt-3 pt-2 border-t border-[var(--border)] text-xs italic text-[var(--ink-muted)]">
                      {frame.caption}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            <p className="text-xs sm:text-sm text-[var(--ink-muted)] leading-relaxed">
              {state.perspective === "owner"
                ? "As the owner, you approve the reward cost, budget cap and exact Wednesday window before any Reel is edited. Break-even is estimated against your own order contribution — never guessed."
                : state.perspective === "staff"
                  ? "Counter staff only need to remember two moments: show the code after payment, and check the qualifying purchase during the Wednesday window."
                  : "Guests see one plain offer in the Reel with the exact date, time window and purchase rule."}
            </p>
          </div>
        )}

        {/* STEP 2 */}
        {state.step === 2 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <div className="space-y-3">
                <p className="text-sm text-[var(--ink)] leading-relaxed">
                  On <strong>{cafe.issueDateLabel}</strong> (simulated), a guest pays for{" "}
                  <strong>{cafe.initialDrink}</strong>. Only after payment does staff show the
                  demonstration code at the counter.
                </p>
                <div className="border-l-2 border-[var(--warn-ink)] bg-[var(--warn-bg)]/60 p-3.5 text-xs sm:text-sm text-[var(--warn-ink)]">
                  <strong>Important rule:</strong> Watching the Reel never earns an immediate
                  free brownie. A return pass starts only from a paid counter visit.
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setState((prev) => ({ ...prev, passSaved: true }));
                    goToStep(3);
                  }}
                  className="inline-flex items-center justify-center min-h-[44px] px-5 bg-[var(--accent)] text-[#FAF9F6] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)]"
                >
                  Simulate saving the sample pass
                </button>
              </div>

              <div className="border border-[var(--border-strong)] bg-[var(--bg)] p-5 rounded-sm text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--warn-ink)]">
                  Demonstration code · not redeemable
                </p>
                <p className="font-mono text-2xl font-semibold tracking-wider text-[var(--ink)] mt-3 mb-2 select-all">
                  {cafe.demoCode}
                </p>
                <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                  Visual cue card shown after billing on{" "}
                  <span className="tabular-nums">{cafe.issueDateLabel}</span>. No camera
                  permission, live QR token, or scanner endpoint is used in this demo.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3 */}
        {state.step === 3 && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-6">
              <div className="border border-[var(--accent)] bg-[var(--accent-tint)]/50 p-5 sm:p-6 rounded-sm">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--accent)]/25">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                    Sample return pass
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 bg-[var(--warn-bg)] border border-[var(--warn-border)] text-[var(--warn-ink)] rounded-sm">
                    Demo only
                  </span>
                </div>
                <p className="font-display text-2xl text-[var(--ink)] mt-4">{cafe.name}</p>
                <p className="text-sm font-medium text-[var(--accent)] mt-1">
                  {cafe.rewardItem} with {cafe.qualifyingPurchase.toLowerCase()}
                </p>

                <dl className="mt-4 pt-4 border-t border-[var(--border)] space-y-2.5 text-sm">
                  <div>
                    <dt className="text-xs text-[var(--ink-muted)]">Valid return window (simulated date)</dt>
                    <dd className="font-medium text-[var(--ink)] tabular-nums mt-0.5">
                      {cafe.returnWindowLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--ink-muted)]">Purchase condition</dt>
                    <dd className="font-medium text-[var(--ink)] mt-0.5">
                      {cafe.qualifyingPurchase} in one paid order
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--ink-muted)]">Expiry</dt>
                    <dd className="font-medium text-[var(--ink)] tabular-nums mt-0.5">
                      {cafe.expiryLabel}
                    </dd>
                  </div>
                </dl>

                {/* Non-scannable placeholder graphic instead of a QR code */}
                <div
                  aria-label="Non-scannable placeholder instead of a QR code"
                  className="mt-5 border border-dashed border-[var(--border-strong)] bg-[var(--bg)] py-5 px-4 text-center rounded-sm"
                >
                  <p className="font-mono text-xs font-semibold tracking-wider text-[var(--ink-muted)]">
                    [ SAMPLE PASS · NO LIVE QR ]
                  </p>
                  <p className="text-[11px] text-[var(--ink-muted)] mt-1">
                    {cafe.demoCode} · simulated fixture only
                  </p>
                </div>
              </div>
            </div>

            <div className="md:col-span-6 space-y-4">
              <h3 className="font-display text-2xl font-normal text-[var(--ink)]">
                Zero friction for guests
              </h3>
              <ul className="space-y-2.5 text-sm text-[var(--ink-muted)] leading-relaxed">
                <li>
                  • <strong className="text-[var(--ink)]">No guest account required.</strong>{" "}
                  Guests do not download an app or create a password.
                </li>
                <li>
                  • <strong className="text-[var(--ink)]">No phone number or marketing opt-in.</strong>{" "}
                  Just a clear return pass for one specific later Wednesday.
                </li>
                <li>
                  • <strong className="text-[var(--ink)]">Exact terms in IST.</strong>{" "}
                  2:00 pm inclusive to 5:00 pm exclusive removes counter arguments at 4:59 pm or
                  5:05 pm.
                </li>
              </ul>
              <button
                type="button"
                onClick={() => {
                  setState((prev) => ({
                    ...prev,
                    step: 4,
                    perspective: "staff",
                    simulatedTime: "wed_window_open",
                    returnOutcome: "redeemed",
                  }));
                }}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 bg-[var(--accent)] text-[#FAF9F6] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)]"
              >
                Advance to Wednesday 2:40 pm IST
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 4 */}
        {state.step === 4 && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Sample redemption outcome">
              <button
                type="button"
                aria-pressed={state.returnOutcome === "redeemed"}
                onClick={() => handleOutcomeChange("redeemed")}
                className={`min-h-[40px] px-3.5 text-xs sm:text-sm font-medium border rounded-sm ${
                  state.returnOutcome === "redeemed"
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[#FAF9F6]"
                    : "border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] hover:bg-[var(--surface)]"
                }`}
              >
                Valid return (redeemed)
              </button>
              <button
                type="button"
                aria-pressed={state.returnOutcome === "already_used"}
                onClick={() => handleOutcomeChange("already_used")}
                className={`min-h-[40px] px-3.5 text-xs sm:text-sm font-medium border rounded-sm ${
                  state.returnOutcome === "already_used"
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[#FAF9F6]"
                    : "border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] hover:bg-[var(--surface)]"
                }`}
              >
                Sample: already used
              </button>
              <button
                type="button"
                aria-pressed={state.returnOutcome === "expired"}
                onClick={() => handleOutcomeChange("expired")}
                className={`min-h-[40px] px-3.5 text-xs sm:text-sm font-medium border rounded-sm ${
                  state.returnOutcome === "expired"
                    ? "border-[var(--warn-ink)] bg-[var(--warn-ink)] text-[#FAF9F6]"
                    : "border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] hover:bg-[var(--surface)]"
                }`}
              >
                Sample: expired (5:10 pm)
              </button>
            </div>

            {state.returnOutcome === "redeemed" && (
              <div className="border border-[var(--accent)] bg-[var(--accent-tint)] p-5 rounded-sm flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-[var(--accent)] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-base text-[var(--accent)]">
                    Mini brownie redeemed (simulated)
                  </p>
                  <p className="text-sm text-[var(--ink)] mt-1 leading-relaxed">
                    Simulated check at <strong>{DEMO_TIME_LABELS.wed_window_open}</strong>. The
                    guest purchased <strong>{cafe.qualifyingPurchase.toLowerCase()}</strong>.
                    Staff confirmed the qualifying purchase and marked this pass used.
                  </p>
                </div>
              </div>
            )}

            {state.returnOutcome === "already_used" && (
              <div className="border border-[var(--border-strong)] bg-[var(--surface)] p-5 rounded-sm flex items-start gap-3">
                <AlertCircle className="h-5 w-5 text-[var(--ink)] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-base text-[var(--ink)]">
                    Pass already used (simulated)
                  </p>
                  <p className="text-sm text-[var(--ink-muted)] mt-1 leading-relaxed">
                    This sample pass was already marked redeemed at 2:40 pm IST. Showing it a
                    second time never deducts the ₹20 reward twice or grants a second brownie.
                  </p>
                </div>
              </div>
            )}

            {state.returnOutcome === "expired" && (
              <div className="border border-[var(--warn-border)] bg-[var(--warn-bg)] p-5 rounded-sm flex items-start gap-3">
                <Clock className="h-5 w-5 text-[var(--warn-ink)] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-base text-[var(--warn-ink)]">
                    Pass expired (simulated)
                  </p>
                  <p className="text-sm text-[var(--warn-ink)] mt-1 leading-relaxed">
                    Simulated clock is <strong>{DEMO_TIME_LABELS.wed_window_expired}</strong>.
                    The window ended at 5:00 pm exclusive IST, so the pass is expired and the
                    reserved ₹20 returns to available budget in the planned software.
                  </p>
                </div>
              </div>
            )}

            <p className="text-xs text-[var(--ink-muted)]">
              No camera permission, live QR scanner or live redemption endpoint is invoked in
              this fictional demo.
            </p>
          </div>
        )}

        {/* STEP 5 */}
        {state.step === 5 && (
          <div className="space-y-6">
            <div className="flex flex-wrap gap-2" role="group" aria-label="Budget lifecycle stage">
              <button
                type="button"
                aria-pressed={state.summaryStage === "claimed"}
                onClick={() => setState((prev) => ({ ...prev, summaryStage: "claimed" }))}
                className={`min-h-[40px] px-3.5 text-xs sm:text-sm font-medium border rounded-sm ${
                  state.summaryStage === "claimed"
                    ? "border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)]"
                    : "border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] hover:bg-[var(--surface)]"
                }`}
              >
                After simulated claim ({formatPaiseToINR(claimedBudget.reservedPaise)} reserved)
              </button>
              <button
                type="button"
                aria-pressed={state.summaryStage === "redeemed"}
                onClick={() => setState((prev) => ({ ...prev, summaryStage: "redeemed" }))}
                className={`min-h-[40px] px-3.5 text-xs sm:text-sm font-medium border rounded-sm ${
                  state.summaryStage === "redeemed"
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[#FAF9F6]"
                    : "border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] hover:bg-[var(--surface)]"
                }`}
              >
                On simulated redemption ({formatPaiseToINR(redeemedBudget.spentPaise)} spent)
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 border border-[var(--border)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)] bg-[var(--bg)] tabular-nums">
              <div className="p-4">
                <p className="text-xs text-[var(--ink-muted)]">Budget cap</p>
                <p className="font-display text-2xl sm:text-3xl text-[var(--ink)] mt-1">
                  {formatPaiseToINR(budget.capPaise)}
                </p>
              </div>
              <div className="p-4">
                <p className="text-xs text-[var(--ink-muted)]">Reserved</p>
                <p className="font-display text-2xl sm:text-3xl text-[var(--ink)] mt-1">
                  {formatPaiseToINR(budget.reservedPaise)}
                </p>
              </div>
              <div className="p-4">
                <p className="text-xs text-[var(--ink-muted)]">Spent</p>
                <p className="font-display text-2xl sm:text-3xl text-[var(--ink)] mt-1">
                  {formatPaiseToINR(budget.spentPaise)}
                </p>
              </div>
              <div className="p-4 bg-[var(--accent-tint)]/55">
                <p className="text-xs text-[var(--accent)] font-medium">Available</p>
                <p className="font-display text-2xl sm:text-3xl text-[var(--accent)] mt-1">
                  {formatPaiseToINR(budget.availablePaise)}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 text-sm text-[var(--ink-muted)] leading-relaxed">
              <p>
                <strong className="text-[var(--ink)]">Why the same reward is never deducted twice:</strong>{" "}
                saving the pass reserves{" "}
                <span className="tabular-nums font-medium text-[var(--ink)]">₹20</span> (leaving{" "}
                <span className="tabular-nums font-medium text-[var(--ink)]">₹1,180</span>{" "}
                available). Redeeming it simply converts that exact{" "}
                <span className="tabular-nums font-medium text-[var(--ink)]">₹20</span> reservation
                into <span className="tabular-nums font-medium text-[var(--ink)]">₹20</span> spent
                — <strong className="text-[var(--ink)]">available stays ₹1,180</strong>.
              </p>
              <p className="border-l-2 border-[var(--border-strong)] pl-3.5 text-xs sm:text-sm">
                <strong>Honest measurement note:</strong> One recorded redemption does not
                establish an extra sale or identify a unique customer. The fixture numbers shown
                here are static examples for demonstration only.
              </p>
            </div>

            <div className="pt-4 border-t border-[var(--border)] flex flex-col sm:flex-row sm:items-center gap-3">
              <Link
                href="/pilot?plan=campaign_partner"
                className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 bg-[var(--accent)] text-[#FAF9F6] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)]"
              >
                Request a pilot for your café
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/#pricing"
                className="inline-flex items-center justify-center min-h-[48px] px-5 border border-[var(--border-strong)] text-[var(--ink)] text-sm font-medium rounded-sm hover:bg-[var(--surface)]"
              >
                Review proposed pricing
              </Link>
            </div>
          </div>
        )}

        {/* Back / Next footer controls */}
        <div className="mt-8 pt-5 border-t border-[var(--border)] flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={state.step === 1}
            onClick={() => goToStep((state.step - 1) as DemoStep)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 text-sm font-medium border border-[var(--border-strong)] text-[var(--ink)] rounded-sm hover:bg-[var(--surface)] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back
          </button>

          <button
            type="button"
            onClick={restart}
            className="text-xs font-medium text-[var(--ink-muted)] hover:text-[var(--ink)] underline underline-offset-4 min-h-[44px] px-2"
          >
            Restart
          </button>

          <button
            type="button"
            disabled={state.step === 5}
            onClick={() => goToStep((state.step + 1) as DemoStep)}
            className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 text-sm font-semibold bg-[var(--ink)] text-[#FAF9F6] rounded-sm hover:bg-[var(--accent)] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Next
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
}
