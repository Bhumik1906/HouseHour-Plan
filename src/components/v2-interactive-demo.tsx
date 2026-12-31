"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  RotateCcw,
  ScanLine,
  Settings2,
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

const ROLE_OPTIONS: readonly { id: V2DemoRole; label: string; hint: string }[] = [
  { id: "owner", label: "Owner", hint: "Budget & results" },
  { id: "guest", label: "Guest", hint: "Saved pass" },
  { id: "staff", label: "Staff", hint: "Counter check" },
];

export function V2InteractiveDemo({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const [state, setState] = useState<V2DemoState>(() =>
    createInitialV2DemoState("alkapuri_roast")
  );
  const [settingsOpen, setSettingsOpen] = useState(false);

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
    setState(createInitialV2DemoState(cafeId));
  }

  return (
    <section
      id={embedded ? "interactive-demo" : undefined}
      className={
        embedded
          ? "w-full py-[64px] sm:py-[88px] lg:py-[96px] bg-[var(--bg)] border-b border-[var(--border)] scroll-mt-[24px]"
          : "w-full"
      }
    >
      <div className={embedded ? "hh-container" : ""}>
        {/* Section header + prominent single fictional label */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-[24px] mb-[32px] sm:mb-[40px]">
          <div className="space-y-[12px] max-w-[640px]">
            <div className="flex flex-wrap items-center gap-[12px]">
              <span className="inline-flex items-center px-[12px] py-[4px] rounded-full bg-[var(--surface)] border border-[var(--border-strong)] text-[12px] font-semibold text-[var(--ink)]">
                Fictional example
              </span>
              <span className="inline-flex items-center gap-[6px] text-[13px] text-[var(--ink-muted)] tabular-nums">
                <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                {stageMeta.clock}
              </span>
            </div>
            <h2 className="font-display type-section font-normal text-[var(--ink)]">
              One pass. Three views.
            </h2>
            <p className="text-[16px] sm:text-[18px] text-[var(--ink-muted)] leading-relaxed">
              See how the exact same return pass looks to the owner, guest, and counter staff
              at <strong className="text-[var(--ink)]">{cafe.name}</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-[12px]">
            <Link
              href="/pilot?plan=automate"
              className="inline-flex items-center justify-center gap-[8px] min-h-[48px] px-[24px] rounded-full bg-[var(--accent)] text-[var(--hero-cream)] text-[14px] font-semibold hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap"
            >
              Request a pilot
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <button
              type="button"
              onClick={() => setSettingsOpen((v) => !v)}
              aria-expanded={settingsOpen}
              className="inline-flex items-center gap-[6px] min-h-[48px] px-[16px] rounded-full border border-[var(--border-strong)] text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--surface)] transition-colors"
            >
              <Settings2 className="h-4 w-4" aria-hidden="true" />
              Scenario settings
            </button>
          </div>
        </div>

        {/* Collapsible café switcher (keeps primary canvas calm) */}
        {settingsOpen && (
          <div className="mb-[24px] p-[20px] rounded-[16px] border border-[var(--border)] bg-[var(--surface-raised)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-[16px]">
            <div>
              <p className="text-[14px] font-semibold text-[var(--ink)]">
                Switch fictional café
              </p>
              <p className="text-[13px] text-[var(--ink-muted)]">
                Both cafés run completely isolated client-side simulations — zero live writes.
              </p>
            </div>
            <div className="flex flex-wrap gap-[8px]">
              {V2_DEMO_CAFES.map((c) => {
                const active = c.id === state.cafeId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleCafeChange(c.id)}
                    className={`min-h-[40px] px-[16px] rounded-full text-[13px] font-medium border transition-colors ${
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

        {/* Segmented Role Switch + Scenario Timeline Bar */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-[16px] pb-[24px] border-b border-[var(--border)]">
          <div
            role="tablist"
            aria-label="Choose perspective"
            className="inline-flex p-[4px] rounded-full bg-[var(--surface)] border border-[var(--border)] self-start"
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
                  className={`min-h-[40px] px-[18px] sm:px-[24px] rounded-full text-[14px] font-semibold transition-colors whitespace-nowrap ${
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

          <div className="flex flex-wrap items-center gap-[8px]">
            <button
              type="button"
              onClick={() => setState((prev) => startFromMonday(prev))}
              className="min-h-[40px] px-[14px] rounded-full border border-[var(--border-strong)] text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--surface)]"
            >
              Start from Monday
            </button>
            <button
              type="button"
              onClick={() => setState(createInitialV2DemoState(state.cafeId))}
              className="inline-flex items-center gap-[6px] min-h-[40px] px-[14px] rounded-full border border-[var(--border-strong)] text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--surface)]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset scenario
            </button>
          </div>
        </div>

        {/* Status narration line */}
        <p className="py-[16px] text-[14px] text-[var(--ink-muted)] border-b border-[var(--border)]">
          <strong className="text-[var(--ink)]">Current moment:</strong> {stageMeta.summary}
        </p>

        {/* ROLE PANEL — strictly isolated per role so Guest/Staff never see Owner finances */}
        <div className="pt-[32px]">
          {state.role === "owner" && (
            <div
              role="tabpanel"
              aria-label="Owner view"
              className="grid grid-cols-1 lg:grid-cols-12 gap-[24px] items-stretch"
            >
              {/* Left 7 cols: Weekly redemptions chart */}
              <div className="relative overflow-hidden lg:col-span-7 p-[24px] sm:p-[32px] rounded-[20px] border border-[var(--border)] bg-[var(--surface-raised)] flex flex-col justify-between gap-[24px]">
                <div className="flex flex-wrap items-baseline justify-between gap-[12px]">
                  <div>
                    <p className="text-[13px] font-medium text-[var(--ink-muted)]">
                      {cafe.name} · {cafe.cityArea}
                    </p>
                    <h3 className="font-display text-[28px] sm:text-[34px] font-normal text-[var(--ink)] leading-tight mt-[4px]">
                      {ledger.redeemed} passes redeemed
                    </h3>
                  </div>
                  <span className="text-[13px] font-medium text-[var(--accent)] bg-[var(--surface)] px-[12px] py-[4px] rounded-full tabular-nums">
                    Offer: {cafe.rewardItem}
                  </span>
                </div>

                {/* Accessible bar chart */}
                <div
                  className="grid grid-cols-4 gap-[12px] sm:gap-[20px] items-end h-[180px] pt-[24px] border-t border-[var(--border)]"
                  aria-label="Redemptions by Wednesday"
                >
                  {bars.map((bar) => {
                    const heightPct = bar.count === 0 ? 3 : Math.max(14, (bar.count / maxBar) * 100);
                    const isLatest = bar.label === "6 Jan";
                    return (
                      <div key={bar.isoDate} className="flex flex-col items-center justify-end h-full gap-[8px]">
                        <span className="text-[14px] font-semibold tabular-nums text-[var(--ink)]">
                          {bar.count}
                        </span>
                        <div className="w-full max-w-[68px] flex-1 flex items-end">
                          <div
                            className={`w-full rounded-t-[8px] transition-all duration-300 ${
                              isLatest
                                ? isExpired
                                  ? "bg-[var(--clay)]"
                                  : "bg-[var(--accent)]"
                                : "bg-[var(--surface)] border border-[var(--border-strong)]"
                            }`}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span className="text-[12px] sm:text-[13px] text-[var(--ink-muted)] whitespace-nowrap tabular-nums">
                          {bar.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Screen-reader data table equivalent */}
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

                <p className="text-[13px] text-[var(--ink-muted)] pt-[12px] border-t border-[var(--border)]">
                  A recorded redemption never proves a brand-new customer or extra bill on its own.
                  Compare quiet hours against normal weeks in your owner report.
                </p>
              </div>

              {/* Right 5 cols: Reward budget ledger */}
              <div className="lg:col-span-5 p-[24px] sm:p-[32px] rounded-[20px] border border-[var(--border)] bg-[var(--surface-raised)] flex flex-col justify-between gap-[24px]">
                <div className="space-y-[16px]">
                  <div className="flex items-baseline justify-between gap-[12px]">
                    <p className="text-[14px] font-semibold text-[var(--ink)]">
                      Reward budget cap
                    </p>
                    <p className="font-display text-[32px] sm:text-[36px] leading-none tabular-nums text-[var(--ink)]">
                      {formatPaiseToINR(ledger.capPaise)}
                    </p>
                  </div>

                  {/* Segmented budget bar */}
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

                  <dl className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)] text-[14px] tabular-nums">
                    <div className="py-[12px] flex items-center justify-between gap-[12px]">
                      <dt className="flex items-center gap-[8px] text-[var(--ink-muted)]">
                        <span className="w-[10px] h-[10px] rounded-full bg-[var(--ink)] shrink-0" />
                        Spent
                      </dt>
                      <dd className="font-semibold text-[var(--ink)]">
                        {formatPaiseToINR(ledger.spentPaise)}
                      </dd>
                    </div>
                    <div className="py-[12px] flex items-center justify-between gap-[12px]">
                      <dt className="flex items-center gap-[8px] text-[var(--ink-muted)]">
                        <span className="w-[10px] h-[10px] rounded-full bg-[var(--clay)] shrink-0" />
                        Reserved
                      </dt>
                      <dd className="font-semibold text-[var(--ink)]">
                        {formatPaiseToINR(ledger.reservedPaise)}
                      </dd>
                    </div>
                    <div className="py-[12px] flex items-center justify-between gap-[12px]">
                      <dt className="flex items-center gap-[8px] text-[var(--ink-muted)]">
                        <span className="w-[10px] h-[10px] rounded-full bg-[var(--surface)] border border-[var(--border-strong)] shrink-0" />
                        Available
                      </dt>
                      <dd className="font-semibold text-[var(--accent)]">
                        {formatPaiseToINR(ledger.availablePaise)}
                      </dd>
                    </div>
                  </dl>

                  <p className="text-[15px] font-medium text-[var(--ink)]">
                    Room for{" "}
                    <span className="tabular-nums font-bold">
                      {ledger.roomForMorePasses} more{" "}
                      {ledger.roomForMorePasses === 1 ? "pass" : "passes"}
                    </span>{" "}
                    at {formatPaiseToINR(ledger.unitPaise)} each.
                  </p>
                </div>

                <div className="flex flex-wrap gap-[8px] pt-[8px]">
                  <button
                    type="button"
                    onClick={() => setState((prev) => switchDemoRole(prev, "guest"))}
                    className="flex-1 min-h-[44px] px-[16px] rounded-full border border-[var(--ink)] text-[13px] font-semibold text-[var(--ink)] hover:bg-[var(--surface)]"
                  >
                    Preview guest pass
                  </button>
                  <button
                    type="button"
                    onClick={() => setState((prev) => switchDemoRole(prev, "staff"))}
                    className="flex-1 min-h-[44px] px-[16px] rounded-full bg-[var(--accent)] text-[var(--hero-cream)] text-[13px] font-semibold hover:bg-[var(--accent-hover)]"
                  >
                    Open staff counter
                  </button>
                </div>
              </div>
            </div>
          )}

          {state.role === "guest" && (
            <div
              role="tabpanel"
              aria-label="Guest view"
              className="flex flex-col items-center gap-[24px]"
            >
              {/* Deep-jade perforated guest ticket — ZERO owner financial data */}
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
                    <h3 className="font-display text-[32px] font-normal leading-tight mt-[4px] text-[var(--hero-cream)]">
                      {cafe.rewardItem}
                    </h3>
                    <p className="text-[15px] text-[var(--hero-muted)] mt-[4px]">
                      with <strong className="text-[var(--hero-cream)]">{cafe.qualifyingPurchase}</strong>
                    </p>
                  </div>
                </div>

                <div className="border-t border-dashed border-[var(--gold)]/35 ticket-notch-left ticket-notch-right" />

                <div className="p-[24px] sm:p-[28px] space-y-[16px]">
                  <div className="space-y-[4px] text-[14px] tabular-nums">
                    <p className="font-semibold text-[var(--hero-cream)]">{cafe.wednesdayDate}</p>
                    <p className="text-[var(--hero-muted)]">{cafe.wednesdayWindow}</p>
                  </div>

                  <div className="rounded-[12px] bg-white p-[16px] text-center space-y-[8px]">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                      Simulated sample code · Not redeemable
                    </p>
                    <p className="font-mono text-[20px] font-bold tracking-[0.18em] text-[var(--ink)]">
                      {cafe.sampleCode}
                    </p>
                  </div>

                  <p className="text-[12px] text-[var(--hero-muted)] text-center leading-relaxed">
                    No app download, phone number or guest account required.
                  </p>
                </div>
              </article>

              {/* Guest interactive controls */}
              <div className="flex flex-wrap items-center justify-center gap-[12px]">
                {isMonBefore && (
                  <button
                    type="button"
                    onClick={() => setState((prev) => saveSamplePass(prev))}
                    className="min-h-[48px] px-[24px] rounded-full bg-[var(--accent)] text-[var(--hero-cream)] text-[14px] font-semibold hover:bg-[var(--accent-hover)]"
                  >
                    Save my pass
                  </button>
                )}
                {(isMonBefore || isMonAfter) && (
                  <button
                    type="button"
                    onClick={() => setState((prev) => skipToWednesday(prev))}
                    className="min-h-[48px] px-[24px] rounded-full border border-[var(--ink)] text-[var(--ink)] text-[14px] font-semibold hover:bg-[var(--surface)]"
                  >
                    {isMonBefore ? "Save & skip to Wednesday" : "Skip to Wednesday"}
                  </button>
                )}
                {(isOpen || isScanned) && (
                  <button
                    type="button"
                    onClick={() => setState((prev) => switchDemoRole(prev, "staff"))}
                    className="min-h-[48px] px-[24px] rounded-full bg-[var(--accent)] text-[var(--hero-cream)] text-[14px] font-semibold hover:bg-[var(--accent-hover)]"
                  >
                    Show pass to staff →
                  </button>
                )}
                {(isRedeemed || isExpired) && (
                  <button
                    type="button"
                    onClick={() => setState((prev) => switchDemoRole(prev, "owner"))}
                    className="min-h-[48px] px-[24px] rounded-full border border-[var(--ink)] text-[var(--ink)] text-[14px] font-semibold hover:bg-[var(--surface)]"
                  >
                    See owner update →
                  </button>
                )}
              </div>
            </div>
          )}

          {state.role === "staff" && (
            <div
              role="tabpanel"
              aria-label="Staff view"
              className="max-w-[460px] mx-auto p-[24px] sm:p-[32px] rounded-[20px] border border-[var(--border)] bg-[var(--surface-raised)] space-y-[24px]"
            >
              {/* Staff counter view — ZERO owner financial data */}
              <div className="space-y-[4px]">
                <p className="text-[12px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Counter view · {cafe.name}
                </p>
                <h3 className="font-display text-[28px] font-normal text-[var(--ink)] leading-tight">
                  {isRedeemed
                    ? "Redeemed · Serve one mini brownie"
                    : isExpired
                      ? "Pass expired — do not redeem"
                      : isScanned
                        ? "Pass ready — confirm order"
                        : isMonBefore || isMonAfter
                          ? "Opens Wednesday afternoon"
                          : "Check a return pass"}
                </h3>
                <p className="text-[14px] text-[var(--ink-muted)] leading-relaxed">
                  {isMonBefore || isMonAfter
                    ? "Return passes issued today are only valid starting on the next approved Wednesday window."
                    : `Qualifying purchase: ${cafe.qualifyingPurchase}. Reward: ${cafe.rewardItem}.`}
                </p>
              </div>

              {state.duplicateScanAttempted && (
                <div
                  role="alert"
                  className="p-[16px] rounded-[12px] border border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn-ink)] flex items-start gap-[10px] text-[14px]"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    {isExpired
                      ? "Expired pass rejected — this pass can no longer be redeemed."
                      : "Already redeemed — this sample pass cannot be used twice."}
                  </span>
                </div>
              )}

              {isRedeemed && (
                <div className="p-[16px] rounded-[12px] bg-[var(--ok-bg)] text-[var(--ok-ink)] flex items-center gap-[10px] text-[14px] font-semibold">
                  <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                  Confirmed once. Staff never see owner budget totals here.
                </div>
              )}

              <div className="space-y-[12px]">
                {(isMonBefore || isMonAfter) && (
                  <button
                    type="button"
                    onClick={() => setState((prev) => skipToWednesday(prev))}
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
                    Confirm redemption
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
                  <>
                    <button
                      type="button"
                      onClick={() => setState((prev) => scanSamplePass(prev))}
                      className="w-full min-h-[48px] px-[20px] rounded-full border border-[var(--border-strong)] text-[14px] font-medium text-[var(--ink)] hover:bg-[var(--surface)]"
                    >
                      Try scanning again
                    </button>
                    <button
                      type="button"
                      onClick={() => setState((prev) => switchDemoRole(prev, "owner"))}
                      className="w-full min-h-[56px] px-[24px] rounded-full bg-[var(--ink)] text-[var(--hero-cream)] text-[15px] font-semibold hover:bg-[var(--accent)]"
                    >
                      Next customer · View owner update
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
