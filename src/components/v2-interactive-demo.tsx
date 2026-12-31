"use client";

import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  RotateCcw,
  ScanLine,
  SlidersHorizontal,
} from "lucide-react";
import { formatPaiseToINR } from "@/lib/pricing";
import {
  V2_DEMO_CAFES,
  V2_LEDGER_BY_STAGE,
  V2_STAGE_LABELS,
  confirmSampleRedemption,
  createInitialV2DemoState,
  expireSamplePass,
  getV2Cafe,
  getV2ChartBars,
  saveSamplePass,
  scanSamplePass,
  skipToWednesday,
  startFromMonday,
  switchDemoRole,
  type V2DemoCafeId,
  type V2DemoRole,
  type V2DemoState,
} from "@/lib/v2-demo";
import { BrandLogo } from "@/components/brand-logo";

const ROLE_OPTIONS: readonly { id: V2DemoRole; label: string }[] = [
  { id: "owner", label: "Owner" },
  { id: "staff", label: "Staff" },
  { id: "guest", label: "Guest" },
];

export function V2InteractiveDemo({ embedded = false }: { embedded?: boolean }) {
  const [state, setState] = useState<V2DemoState>(() =>
    createInitialV2DemoState("alkapuri_roast")
  );
  const [outcomesOpen, setOutcomesOpen] = useState(false);
  const [jumpedFromMonday, setJumpedFromMonday] = useState(false);

  const cafe = getV2Cafe(state.cafeId);
  const ledger = V2_LEDGER_BY_STAGE[state.stage];
  const stageMeta = V2_STAGE_LABELS[state.stage];
  const bars = getV2ChartBars(state.stage);
  const maxBar = Math.max(16, ...bars.map((b) => b.count));

  const spentPct = (ledger.spentPaise / ledger.capPaise) * 100;
  const reservedPct = (ledger.reservedPaise / ledger.capPaise) * 100;
  const availablePct = (ledger.availablePaise / ledger.capPaise) * 100;

  const isExpired = state.stage === "wed_expired";
  const isRedeemed = state.stage === "wed_redeemed";
  const isScanned = state.stage === "wed_scanned";
  const isOpen = state.stage === "wed_open";
  const isMonBefore = state.stage === "mon_before_save";
  const isMonAfter = state.stage === "mon_after_save";

  function handleCafeChange(cafeId: V2DemoCafeId) {
    setJumpedFromMonday(false);
    setState(createInitialV2DemoState(cafeId));
  }

  function handleReset() {
    setJumpedFromMonday(false);
    setState(createInitialV2DemoState(state.cafeId));
  }

  return (
    <section
      id={embedded ? "interactive-demo" : undefined}
      className={
        embedded
          ? "w-full py-[48px] sm:py-[64px] bg-[var(--bg)] border-b border-[var(--border)] scroll-mt-[12px]"
          : "w-full"
      }
    >
      <div className={embedded ? "hh-container" : ""}>
        {/* Compact single-row header: time, sample label & Owner / Staff / Guest switch */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-[16px] pb-[20px] border-b border-[var(--border)]">
          <div className="space-y-[4px]">
            <div className="flex flex-wrap items-center gap-[10px]">
              <h2 className="font-display text-[28px] sm:text-[34px] font-normal text-[var(--ink)] leading-tight">
                Wednesday, 2:40 pm
              </h2>
              <span className="inline-flex items-center px-[10px] py-[3px] rounded-full bg-[var(--surface)] border border-[var(--border-strong)] text-[12px] font-semibold text-[var(--ink)]">
                Sample café · {cafe.cityArea}
              </span>
            </div>
            {state.role === "owner" && (
              <p className="text-[15px] text-[var(--ink-muted)]">
                The café set aside ₹1,200 for brownies. Here’s what’s left.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-[10px]">
            <div
              role="tablist"
              aria-label="Choose perspective"
              className="inline-flex p-[4px] rounded-full bg-[var(--surface)] border border-[var(--border)]"
            >
              {ROLE_OPTIONS.map((option) => {
                const selected = state.role === option.id;
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setState((prev) => switchDemoRole(prev, option.id))}
                    className={`min-h-[38px] px-[18px] sm:px-[22px] rounded-full text-[14px] font-semibold transition-colors whitespace-nowrap ${
                      selected
                        ? "bg-[var(--ink)] text-[var(--hero-cream)]"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setOutcomesOpen((v) => !v)}
              aria-expanded={outcomesOpen}
              className="inline-flex items-center gap-[6px] min-h-[42px] px-[14px] rounded-full border border-[var(--border-strong)] text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--surface)] transition-colors"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Try another outcome
            </button>
          </div>
        </div>

        {/* Hidden disclosure for scenario switching, Monday start, and Reset */}
        {outcomesOpen && (
          <div className="py-[16px] border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-[12px] text-[13px]">
            <div className="flex flex-wrap items-center gap-[8px]">
              <button
                type="button"
                onClick={() => {
                  setJumpedFromMonday(false);
                  setState((prev) => startFromMonday(prev));
                }}
                className="min-h-[38px] px-[14px] rounded-full border border-[var(--border-strong)] font-medium text-[var(--ink)] hover:bg-[var(--surface)]"
              >
                Start from Monday
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-[6px] min-h-[38px] px-[14px] rounded-full border border-[var(--border-strong)] font-medium text-[var(--ink)] hover:bg-[var(--surface)]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset scenario
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-[8px]">
              {V2_DEMO_CAFES.map((c) => {
                const active = c.id === state.cafeId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleCafeChange(c.id)}
                    className={`min-h-[38px] px-[14px] rounded-full font-medium border transition-colors ${
                      active
                        ? "bg-[var(--ink)] text-[var(--hero-cream)] border-[var(--ink)]"
                        : "bg-[var(--bg)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--surface)]"
                    }`}
                  >
                    {c.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ROLE PANEL — strictly separated per role (zero shared ledger narration on Guest or Staff) */}
        <div className="pt-[24px]">
          {state.role === "owner" && (
            <div
              role="tabpanel"
              aria-label="Owner view"
              className="relative overflow-hidden rounded-[20px] border border-[var(--border)] bg-[var(--surface-raised)] p-[24px] sm:p-[32px]"
            >
              {/* Changed-state callout only when resolved or jumped */}
              {(isRedeemed || isExpired || isMonAfter || jumpedFromMonday) && (
                <div className="mb-[20px] pb-[14px] border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-[8px] text-[14px]">
                  <p className="text-[var(--ink)]">
                    <strong className={isExpired ? "text-[var(--clay)]" : "text-[var(--accent)]"}>
                      {isRedeemed
                        ? "Changed: ₹20 moved from reserved to spent."
                        : isExpired
                          ? "Changed: ₹20 released back to available."
                          : isMonAfter
                            ? "Changed: ₹20 reserved on save."
                            : "Time jumped: 15 earlier passes were redeemed between Monday and Wednesday."}
                    </strong>{" "}
                    <span className="text-[var(--ink-muted)]">
                      {isRedeemed
                        ? "Available funds stayed ₹100 because that ₹20 was already reserved."
                        : isExpired
                          ? "The other 14 reservations stay reserved for later windows."
                          : ""}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="text-[13px] font-semibold text-[var(--accent)] hover:underline underline-offset-4"
                  >
                    Reset
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-[28px] lg:gap-[32px] items-start">
                {/* Left 7 cols: Prominent figure + chart */}
                <div className="lg:col-span-7 space-y-[20px]">
                  <div className="flex flex-wrap items-baseline gap-x-[16px] gap-y-[4px]">
                    <p
                      className={`font-display text-[48px] sm:text-[60px] leading-none font-normal tabular-nums ${
                        isRedeemed ? "text-[var(--accent)]" : "text-[var(--ink)]"
                      }`}
                    >
                      {ledger.redeemed} passes redeemed
                    </p>
                  </div>

                  <div className="text-[15px] sm:text-[16px] tabular-nums flex flex-wrap items-center gap-x-[10px] gap-y-[4px] text-[var(--ink-muted)]">
                    <span className={isRedeemed ? "font-semibold text-[var(--accent)]" : ""}>
                      {formatPaiseToINR(ledger.spentPaise)} spent
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        isRedeemed || isExpired || isMonAfter
                          ? "font-semibold text-[var(--clay)]"
                          : ""
                      }
                    >
                      {formatPaiseToINR(ledger.reservedPaise)} reserved
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={isExpired ? "font-semibold text-[var(--accent)]" : ""}>
                      {formatPaiseToINR(ledger.availablePaise)} available
                    </span>
                  </div>

                  {/* Accessible bar chart */}
                  <div
                    className="grid grid-cols-4 gap-[12px] sm:gap-[20px] items-end h-[156px] pt-[16px] border-t border-[var(--border)]"
                    aria-label="Redemptions by Wednesday"
                  >
                    {bars.map((bar) => {
                      const heightPct =
                        bar.count === 0 ? 3 : Math.max(16, (bar.count / maxBar) * 100);
                      const isLatest = bar.label === "6 Jan";
                      return (
                        <div
                          key={bar.isoDate}
                          className="flex flex-col items-center justify-end h-full gap-[6px]"
                        >
                          <span className="text-[14px] font-semibold tabular-nums text-[var(--ink)]">
                            {bar.count}
                          </span>
                          <div className="w-full max-w-[64px] flex-1 flex items-end">
                            <div
                              className={`w-full rounded-t-[6px] transition-all duration-300 ${
                                isLatest
                                  ? isExpired
                                    ? "bg-[var(--clay)]"
                                    : "bg-[var(--accent)]"
                                  : "bg-[var(--surface)] border border-[var(--border-strong)]"
                              }`}
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>
                          <span className="text-[12px] text-[var(--ink-muted)] whitespace-nowrap tabular-nums">
                            {bar.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <table className="sr-only left-0 top-0">
                    <caption>Redemptions recorded by Wednesday</caption>
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Redemptions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bars.map((bar) => (
                        <tr key={bar.isoDate}>
                          <td>{bar.label}</td>
                          <td>{bar.count}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Right 5 cols: Segmented budget bar + single primary action */}
                <div className="lg:col-span-5 lg:border-l lg:border-[var(--border)] lg:pl-[32px] space-y-[20px]">
                  <div className="space-y-[10px]">
                    <div className="flex items-baseline justify-between gap-[12px]">
                      <span className="text-[14px] font-semibold text-[var(--ink)]">
                        {cafe.name} budget
                      </span>
                      <span className="text-[20px] font-semibold tabular-nums text-[var(--ink)]">
                        {formatPaiseToINR(ledger.capPaise)} cap
                      </span>
                    </div>

                    <div
                      className="w-full h-[14px] rounded-full overflow-hidden flex bg-[var(--surface)] border border-[var(--border)]"
                      role="img"
                      aria-label={`Spent ${formatPaiseToINR(ledger.spentPaise)}, Reserved ${formatPaiseToINR(ledger.reservedPaise)}, Available ${formatPaiseToINR(ledger.availablePaise)}`}
                    >
                      <div
                        className="h-full bg-[var(--ink)] transition-all duration-300"
                        style={{ width: `${spentPct}%` }}
                      />
                      <div
                        className="h-full bg-[var(--clay)] transition-all duration-300"
                        style={{ width: `${reservedPct}%` }}
                      />
                      <div
                        className="h-full bg-[var(--surface)] transition-all duration-300"
                        style={{ width: `${availablePct}%` }}
                      />
                    </div>

                    <dl className="divide-y divide-[var(--border)] text-[14px] tabular-nums">
                      <div className="py-[10px] flex justify-between">
                        <dt className="flex items-center gap-[8px] text-[var(--ink-muted)]">
                          <span className="w-[9px] h-[9px] rounded-full bg-[var(--ink)]" />
                          Spent
                        </dt>
                        <dd className={isRedeemed ? "font-bold text-[var(--accent)]" : "font-semibold text-[var(--ink)]"}>
                          {formatPaiseToINR(ledger.spentPaise)}
                        </dd>
                      </div>
                      <div className="py-[10px] flex justify-between">
                        <dt className="flex items-center gap-[8px] text-[var(--ink-muted)]">
                          <span className="w-[9px] h-[9px] rounded-full bg-[var(--clay)]" />
                          Reserved
                        </dt>
                        <dd className={isRedeemed || isExpired || isMonAfter ? "font-bold text-[var(--clay)]" : "font-semibold text-[var(--ink)]"}>
                          {formatPaiseToINR(ledger.reservedPaise)}
                        </dd>
                      </div>
                      <div className="py-[10px] flex justify-between">
                        <dt className="flex items-center gap-[8px] text-[var(--ink-muted)]">
                          <span className="w-[9px] h-[9px] rounded-full bg-[var(--surface)] border border-[var(--border-strong)]" />
                          Available
                        </dt>
                        <dd className={isExpired ? "font-bold text-[var(--accent)]" : "font-semibold text-[var(--ink)]"}>
                          {formatPaiseToINR(ledger.availablePaise)}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <p className="text-[15px] font-medium text-[var(--ink)]">
                    <strong className="tabular-nums">
                      {ledger.roomForMorePasses} more{" "}
                      {ledger.roomForMorePasses === 1 ? "pass fits" : "passes fit"}
                    </strong>{" "}
                    at {formatPaiseToINR(ledger.unitPaise)} each.
                  </p>

                  <button
                    type="button"
                    onClick={() => setState((prev) => switchDemoRole(prev, "staff"))}
                    className="w-full inline-flex items-center justify-center gap-[8px] min-h-[50px] px-[20px] rounded-full bg-[var(--accent)] text-[var(--hero-cream)] text-[15px] font-semibold hover:bg-[var(--accent-hover)] transition-colors"
                  >
                    Try a return at the counter
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {state.role === "guest" && (
            <div
              role="tabpanel"
              aria-label="Guest view"
              className="flex flex-col items-center gap-[20px]"
            >
              {/* Deep-jade perforated guest ticket — ZERO owner finances, ZERO owner links inside */}
              <article className="w-full max-w-[380px] rounded-[24px] overflow-hidden bg-[var(--hero-mid)] text-[var(--hero-cream)] border border-[var(--hero-rule)] shadow-sm">
                <div className="p-[24px] sm:p-[28px] space-y-[16px]">
                  <div className="flex items-center justify-between gap-[12px]">
                    <BrandLogo tone="light" className="h-[16px] w-auto opacity-90" />
                    <span
                      className={`text-[12px] font-semibold px-[10px] py-[4px] rounded-full ${
                        isRedeemed
                          ? "bg-[var(--gold-cta)] text-[var(--hero-deep)]"
                          : isExpired
                            ? "bg-[var(--warn-bg)] text-[var(--warn-ink)]"
                            : "bg-white/15 text-[var(--hero-cream)]"
                      }`}
                    >
                      {stageMeta.passStatus}
                    </span>
                  </div>

                  <div>
                    <p className="text-[13px] text-[var(--hero-muted)]">{cafe.name}</p>
                    <h3 className="font-display text-[30px] font-normal leading-tight mt-[4px] text-[var(--hero-cream)]">
                      {cafe.rewardItem}
                    </h3>
                    <p className="text-[15px] text-[var(--hero-muted)] mt-[4px]">
                      Buy two cold coffees in one order.
                    </p>
                  </div>
                </div>

                <div className="border-t border-dashed border-[var(--gold)]/35 ticket-notch-left ticket-notch-right" />

                <div className="p-[24px] sm:p-[28px] space-y-[16px]">
                  <div className="space-y-[2px] text-[14px] tabular-nums">
                    <p className="font-semibold text-[var(--hero-cream)]">{cafe.wednesdayDate}</p>
                    <p className="text-[var(--hero-muted)]">From 2 pm · Use before 5 pm IST</p>
                  </div>

                  {/* Used or Expired REPLACES the code completely with a receipt/notice */}
                  {isRedeemed ? (
                    <div className="rounded-[12px] bg-[var(--hero-deep)] border border-[var(--gold)]/35 p-[16px] text-center space-y-[4px]">
                      <CheckCircle2 className="h-6 w-6 text-[var(--gold)] mx-auto" aria-hidden="true" />
                      <p className="text-[14px] font-semibold text-[var(--hero-cream)]">
                        Used receipt
                      </p>
                      <p className="text-[12px] text-[var(--hero-muted)]">
                        One mini brownie served · Wed 6 Jan, 2:41 pm IST
                      </p>
                    </div>
                  ) : isExpired ? (
                    <div className="rounded-[12px] bg-[var(--hero-deep)] border border-[var(--warn-border)]/50 p-[16px] text-center space-y-[4px]">
                      <p className="text-[14px] font-semibold text-[var(--gold)]">
                        Window closed
                      </p>
                      <p className="text-[12px] text-[var(--hero-muted)]">
                        This pass expired unused at 5:00 pm IST and can no longer be redeemed.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-[12px] bg-white p-[16px] text-center space-y-[6px]">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                        Sample code · Demo only
                      </p>
                      <p className="font-mono text-[20px] font-bold tracking-[0.18em] text-[var(--ink)]">
                        {cafe.sampleCode}
                      </p>
                    </div>
                  )}
                </div>
              </article>

              {/* Demo navigation sits OUTSIDE the simulated guest device */}
              <div className="flex flex-wrap items-center justify-center gap-[10px]">
                {isMonBefore && (
                  <button
                    type="button"
                    onClick={() => setState((prev) => saveSamplePass(prev))}
                    className="min-h-[46px] px-[22px] rounded-full bg-[var(--accent)] text-[var(--hero-cream)] text-[14px] font-semibold hover:bg-[var(--accent-hover)]"
                  >
                    Save my pass
                  </button>
                )}
                {(isMonBefore || isMonAfter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setJumpedFromMonday(true);
                      setState((prev) => skipToWednesday(prev));
                    }}
                    className="min-h-[46px] px-[22px] rounded-full border border-[var(--ink)] text-[var(--ink)] text-[14px] font-semibold hover:bg-[var(--surface)]"
                  >
                    Save &amp; skip to Wednesday
                  </button>
                )}
                {(isRedeemed || isExpired) && (
                  <button
                    type="button"
                    onClick={() => setState((prev) => switchDemoRole(prev, "owner"))}
                    className="min-h-[46px] px-[22px] rounded-full bg-[var(--ink)] text-[var(--hero-cream)] text-[14px] font-semibold hover:bg-[var(--accent)]"
                  >
                    See what changed (demo)
                  </button>
                )}
              </div>
            </div>
          )}

          {state.role === "staff" && (
            <div
              role="tabpanel"
              aria-label="Staff view"
              className="max-w-[440px] mx-auto space-y-[16px]"
            >
              {/* Clean counter surface — ZERO owner financials, ZERO owner narration */}
              <div className="p-[24px] sm:p-[28px] rounded-[20px] border border-[var(--border)] bg-[var(--surface-raised)] space-y-[20px]">
                <div className="space-y-[4px]">
                  <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    Counter · {cafe.name}
                  </p>
                  <h3 className="font-display text-[28px] font-normal text-[var(--ink)] leading-tight">
                    {isRedeemed
                      ? "Serve one mini brownie."
                      : isExpired
                        ? "Pass expired — do not serve."
                        : isScanned
                          ? "Two cold coffees on this bill?"
                          : isMonBefore || isMonAfter
                            ? "Valid next Wednesday"
                            : "Check a return pass"}
                  </h3>
                  <p className="text-[14px] text-[var(--ink-muted)]">
                    {isMonBefore || isMonAfter
                      ? "“Back on Wednesday? Show this with two cold coffees and the brownie’s on us.”"
                      : isRedeemed
                        ? "Confirmed once. Ready for the next guest."
                        : isExpired
                          ? "Closed at 5:00 pm IST."
                          : "Buy two cold coffees · get one mini brownie."}
                  </p>
                </div>

                {state.duplicateScanAttempted && (
                  <div
                    role="alert"
                    className="p-[14px] rounded-[12px] border border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn-ink)] flex items-start gap-[10px] text-[14px]"
                  >
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>
                      {isExpired
                        ? "Expired pass rejected — do not redeem."
                        : "Already used — this pass cannot be served twice."}
                    </span>
                  </div>
                )}

                <div className="space-y-[10px]">
                  {(isMonBefore || isMonAfter) && (
                    <button
                      type="button"
                      onClick={() => {
                        setJumpedFromMonday(true);
                        setState((prev) => skipToWednesday(prev));
                      }}
                      className="w-full min-h-[56px] px-[24px] rounded-full bg-[var(--accent)] text-[var(--hero-cream)] text-[15px] font-semibold hover:bg-[var(--accent-hover)]"
                    >
                      Skip to Wednesday
                    </button>
                  )}

                  {isOpen && (
                    <button
                      type="button"
                      onClick={() => setState((prev) => scanSamplePass(prev))}
                      className="w-full min-h-[56px] px-[24px] rounded-full bg-[var(--accent)] text-[var(--hero-cream)] text-[15px] font-semibold hover:bg-[var(--accent-hover)] inline-flex items-center justify-center gap-[8px]"
                    >
                      <ScanLine className="h-5 w-5" aria-hidden="true" />
                      Scan return pass
                    </button>
                  )}

                  {isScanned && (
                    <button
                      type="button"
                      onClick={() => setState((prev) => confirmSampleRedemption(prev))}
                      className="w-full min-h-[56px] px-[24px] rounded-full bg-[var(--accent)] text-[var(--hero-cream)] text-[15px] font-semibold hover:bg-[var(--accent-hover)]"
                    >
                      Confirm &amp; serve brownie
                    </button>
                  )}

                  {(isOpen || isScanned) && (
                    <button
                      type="button"
                      onClick={() => setState((prev) => expireSamplePass(prev))}
                      className="w-full min-h-[48px] px-[20px] rounded-full border border-[var(--border-strong)] text-[14px] font-medium text-[var(--ink)] hover:bg-[var(--surface)]"
                    >
                      Expire sample pass instead
                    </button>
                  )}

                  {(isRedeemed || isExpired) && (
                    <button
                      type="button"
                      onClick={() => setState((prev) => scanSamplePass(prev))}
                      className="w-full min-h-[48px] px-[20px] rounded-full border border-[var(--border-strong)] text-[14px] font-medium text-[var(--ink)] hover:bg-[var(--surface)]"
                    >
                      Try scanning again
                    </button>
                  )}
                </div>
              </div>

              {(isRedeemed || isExpired) && (
                <div className="flex justify-center">
                  <button
                    type="button"
                    onClick={() => setState((prev) => switchDemoRole(prev, "owner"))}
                    className="inline-flex items-center gap-[6px] min-h-[44px] px-[20px] rounded-full bg-[var(--ink)] text-[var(--hero-cream)] text-[14px] font-semibold hover:bg-[var(--accent)]"
                  >
                    See what changed (demo)
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
