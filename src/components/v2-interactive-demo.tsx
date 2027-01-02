"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  type V2DemoStage,
  type V2DemoState,
} from "@/lib/v2-demo";
import { BrandLogo } from "@/components/brand-logo";

const DEMO_STORAGE_KEY = "hh_demo_state_v1";

const ROLE_OPTIONS: readonly { id: V2DemoRole; label: string }[] = [
  { id: "owner", label: "Owner" },
  { id: "staff", label: "Staff" },
  { id: "guest", label: "Guest" },
];

function isDemoRole(value: string | null | undefined): value is V2DemoRole {
  return value === "owner" || value === "staff" || value === "guest";
}

function isDemoStage(value: string | null | undefined): value is V2DemoStage {
  return (
    value === "mon_before_save" ||
    value === "mon_after_save" ||
    value === "wed_open" ||
    value === "wed_scanned" ||
    value === "wed_redeemed" ||
    value === "wed_expired"
  );
}

function isCafeId(value: string | null | undefined): value is V2DemoCafeId {
  return value === "alkapuri_roast" || value === "racecourse_crumb";
}

function readStoredState(): V2DemoState | null {
  try {
    const raw = window.sessionStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<V2DemoState>;
    if (!isCafeId(parsed.cafeId) || !isDemoRole(parsed.role) || !isDemoStage(parsed.stage)) {
      return null;
    }
    return {
      cafeId: parsed.cafeId,
      role: parsed.role,
      stage: parsed.stage,
      duplicateScanAttempted: Boolean(parsed.duplicateScanAttempted),
    };
  } catch {
    return null;
  }
}

function writeStoredState(next: V2DemoState) {
  try {
    window.sessionStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

function syncViewQueryParam(role: V2DemoRole, includeHash = false) {
  if (typeof window === "undefined") return;
  try {
    const url = new URL(window.location.href);
    url.searchParams.set("view", role);
    if (includeHash && window.location.pathname === "/") {
      url.hash = "product";
    }
    window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  } catch {
    // ignore history errors
  }
}

export function V2InteractiveDemo({ embedded = false }: { embedded?: boolean }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const [state, setState] = useState<V2DemoState>(() =>
    createInitialV2DemoState("alkapuri_roast")
  );
  const [outcomesOpen, setOutcomesOpen] = useState(false);
  const [jumpedFromMonday, setJumpedFromMonday] = useState(false);

  const focusDemoPanel = useCallback(() => {
    window.requestAnimationFrame(() => {
      sectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      panelRef.current?.focus({ preventScroll: true });
    });
  }, []);

  // Hydrate role from URL query (?view=...) and scenario from sessionStorage once on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlView = params.get("view");
    const stored = readStoredState();
    const hasBareDemoHash =
      (window.location.hash === "#product" || window.location.hash === "#interactive-demo") &&
      !urlView;

    if (stored || isDemoRole(urlView)) {
      const base = stored ?? createInitialV2DemoState("alkapuri_roast");
      const targetRole: V2DemoRole = isDemoRole(urlView)
        ? urlView
        : hasBareDemoHash
          ? "owner"
          : base.role;
      const hydrated = switchDemoRole(base, targetRole);
      queueMicrotask(() => {
        setState(hydrated);
        writeStoredState(hydrated);
        if (
          isDemoRole(urlView) &&
          (window.location.hash === "#product" || window.location.hash === "#interactive-demo")
        ) {
          focusDemoPanel();
        }
      });
    }

    const onDemoView = (event: Event) => {
      const detail = (event as CustomEvent<{ role?: V2DemoRole }>).detail;
      const nextRole = detail?.role && isDemoRole(detail.role) ? detail.role : "owner";
      setState((prev) => {
        const next = switchDemoRole(prev, nextRole);
        writeStoredState(next);
        return next;
      });
      syncViewQueryParam(nextRole, embedded);
      focusDemoPanel();
    };

    const onHashOrPop = () => {
      const p = new URLSearchParams(window.location.search);
      const qView = p.get("view");
      if (isDemoRole(qView)) {
        setState((prev) => {
          const next = switchDemoRole(prev, qView);
          writeStoredState(next);
          return next;
        });
      } else if (window.location.hash === "#product" || window.location.hash === "#interactive-demo") {
        setState((prev) => {
          const next = switchDemoRole(prev, "owner");
          writeStoredState(next);
          return next;
        });
      }
    };

    window.addEventListener("hh:demo-view", onDemoView);
    window.addEventListener("popstate", onHashOrPop);
    window.addEventListener("hashchange", onHashOrPop);
    return () => {
      window.removeEventListener("hh:demo-view", onDemoView);
      window.removeEventListener("popstate", onHashOrPop);
      window.removeEventListener("hashchange", onHashOrPop);
    };
  }, [embedded, focusDemoPanel]);

  const updateState = useCallback(
    (updater: (prev: V2DemoState) => V2DemoState, syncRole = false) => {
      setState((prev) => {
        const next = updater(prev);
        writeStoredState(next);
        if (syncRole) syncViewQueryParam(next.role, false);
        return next;
      });
    },
    []
  );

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
    updateState((prev) => ({
      ...createInitialV2DemoState(cafeId),
      role: prev.role,
    }));
  }

  function handleReset() {
    setJumpedFromMonday(false);
    updateState((prev) => ({
      ...createInitialV2DemoState(prev.cafeId),
      role: prev.role,
    }));
  }

  function handleRoleSelect(role: V2DemoRole) {
    updateState((prev) => switchDemoRole(prev, role), true);
  }

  return (
    <section
      ref={sectionRef}
      id={embedded ? "product" : undefined}
      className={
        embedded
          ? "relative w-full py-[72px] sm:py-[96px] bg-[var(--bg)] border-b border-[var(--border)] scroll-anchor"
          : "w-full"
      }
    >
      {/* Keep #interactive-demo anchor pointing cleanly to the same product simulator */}
      {embedded && <span id="interactive-demo" className="block -mt-[88px] pt-[88px] pointer-events-none" aria-hidden="true" />}
      <div className={embedded ? "hh-container" : ""}>
        <div className="mb-[18px] flex flex-wrap items-center justify-between gap-[10px]">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--eucalyptus-deep)]">
            Interactive Product Experience · Owner · Staff · Guest
          </p>
          <span className="inline-flex items-center px-[10px] py-[3px] rounded-full bg-[var(--terracotta-soft)] border border-[var(--terracotta)]/30 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--warn-ink)]">
            Fictional sample data
          </span>
        </div>
        {/* Compact header synced directly to the active scenario clock */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-[16px] pb-[20px] border-b border-[var(--border)]">
          <div className="space-y-[4px]">
            <div className="flex flex-wrap items-center gap-[10px]">
              <h2
                data-testid="demo-clock-heading"
                className="font-display text-[30px] sm:text-[38px] font-normal text-[var(--ink)] leading-tight tabular-nums"
              >
                {stageMeta.clock}
              </h2>
              <span className="inline-flex items-center px-[10px] py-[3px] rounded-full bg-[var(--surface)] border border-[var(--border-strong)] text-[12px] font-semibold text-[var(--ink)]">
                Sample · {cafe.cityArea}
              </span>
            </div>
            <p className="text-[14px] sm:text-[15px] text-[var(--ink-muted)]">
              {state.role === "owner"
                ? `Sample return pass valid Wed 6 Jan, 2–5 pm IST. ${cafe.name} set aside ₹1,200 for mini brownies.`
                : state.role === "guest"
                  ? isRedeemed
                    ? "One mini brownie served · Wed 6 Jan, 2:41 pm IST."
                    : isExpired
                      ? "This sample pass expired at 5:00 pm IST."
                      : isMonBefore
                        ? "Save this sample pass for next Wednesday."
                        : "Show this sample pass at the counter between 2 and 5 pm IST."
                  : isRedeemed
                    ? "Order confirmed once — serve one mini brownie."
                    : isExpired
                      ? "Window ended at 5:00 pm IST — do not serve."
                      : isMonBefore || isMonAfter
                        ? "Offer after payment for next Wednesday."
                        : "Check the qualifying order before serving."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-[10px]">
            <div
              role="tablist"
              aria-label="Choose view"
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
                    onClick={() => handleRoleSelect(option.id)}
                    className={`hh-press min-h-[38px] px-[18px] sm:px-[22px] rounded-full text-[14px] font-semibold transition-colors whitespace-nowrap ${
                      selected
                        ? "bg-[var(--ink)] text-[var(--bg)]"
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
              className="hh-press inline-flex items-center gap-[6px] min-h-[42px] px-[14px] rounded-full border border-[var(--border-strong)] text-[13px] font-medium text-[var(--ink)] hover:bg-[var(--surface)]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Try another outcome
            </button>
          </div>
        </div>

        {/* Optional scenario controls tucked behind disclosure */}
        {outcomesOpen && (
          <div className="py-[16px] border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-[12px] text-[13px]">
            <div className="flex flex-wrap items-center gap-[8px]">
              <button
                type="button"
                onClick={() => {
                  setJumpedFromMonday(false);
                  updateState((prev) => startFromMonday(prev));
                }}
                className="hh-press min-h-[38px] px-[14px] rounded-full border border-[var(--border-strong)] font-medium text-[var(--ink)] hover:bg-[var(--surface)]"
              >
                Start from Monday
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="hh-press inline-flex items-center gap-[6px] min-h-[38px] px-[14px] rounded-full border border-[var(--border-strong)] font-medium text-[var(--ink)] hover:bg-[var(--surface)]"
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
                    className={`hh-press min-h-[38px] px-[14px] rounded-full font-medium border transition-colors ${
                      active
                        ? "bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]"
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

        {/* Active role panel */}
        <div
          ref={panelRef}
          tabIndex={-1}
          className="pt-[24px] focus:outline-none"
        >
          {state.role === "owner" && (
            <div
              role="tabpanel"
              aria-label="Owner view"
              className="rounded-[22px] border border-[var(--border)] bg-[var(--surface-raised)] p-[22px] sm:p-[32px] shadow-[0_12px_36px_-24px_rgba(33,27,23,0.28)]"
            >
              {/* Action delta callout — explains ONLY what changed */}
              {(isRedeemed || isExpired || isMonAfter || jumpedFromMonday) && (
                <div
                  role="status"
                  className="mb-[20px] pb-[14px] border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-[8px] text-[14px]"
                >
                  <p className="text-[var(--ink)]">
                    <strong className={isExpired ? "text-[var(--accent)]" : "text-[var(--jade)]"}>
                      {isRedeemed
                        ? "₹20 moved from reserved to spent."
                        : isExpired
                          ? "₹20 returned to available."
                          : isMonAfter
                            ? "₹20 reserved when the guest saved the pass."
                            : "15 earlier passes were redeemed between Monday and Wednesday."}
                    </strong>{" "}
                    <span className="text-[var(--ink-muted)]">
                      {isRedeemed
                        ? "Available stayed ₹100 because that brownie was already reserved."
                        : isExpired
                          ? "Unused passes close automatically at 5:00 pm IST."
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
                {/* Left 7 cols: Redeemed headline + weekly bar chart (no duplicate money row!) */}
                <div className="lg:col-span-7 space-y-[20px]">
                  <div className="space-y-[4px]">
                    <p
                      className={`font-display text-[46px] sm:text-[62px] leading-none font-normal tabular-nums ${
                        isRedeemed ? "text-[var(--jade)]" : "text-[var(--ink)]"
                      }`}
                    >
                      {ledger.redeemed} passes redeemed
                    </p>
                    <p className="text-[14px] text-[var(--ink-muted)] tabular-nums">
                      {isMonBefore || isMonAfter
                        ? "Through 30 Dec · Wed 6 Jan opens at 2:00 pm IST"
                        : "Last four Wednesdays · Alkapuri Roast House (sample)"}
                    </p>
                  </div>

                  {/* Accessible bar chart */}
                  <div
                    className="grid grid-cols-4 gap-[12px] sm:gap-[20px] items-end h-[176px] pt-[20px] border-t border-[var(--border)]"
                    aria-label="Passes redeemed by Wednesday"
                  >
                    {bars.map((bar) => {
                      const heightPct =
                        bar.count === 0 ? 4 : Math.max(16, (bar.count / maxBar) * 100);
                      const isLatest = bar.label === "6 Jan";
                      return (
                        <div
                          key={bar.isoDate}
                          className="flex flex-col items-center justify-end h-full gap-[6px]"
                        >
                          <span className="text-[14px] font-semibold tabular-nums text-[var(--ink)]">
                            {bar.count}
                          </span>
                          <div className="w-full max-w-[68px] flex-1 flex items-end">
                            <div
                              className={`w-full rounded-t-[6px] transition-all duration-300 ${
                                isLatest
                                  ? isExpired
                                    ? "bg-[var(--brass)]"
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

                  {/* Screen-reader table equivalent */}
                  <table className="sr-only">
                    <caption>Passes redeemed by Wednesday</caption>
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

                {/* Right 5 cols: Single authoritative home for spent, reserved, and available */}
                <div className="lg:col-span-5 lg:border-l lg:border-[var(--border)] lg:pl-[32px] space-y-[20px]">
                  <div className="space-y-[12px]">
                    <div className="flex items-baseline justify-between gap-[12px]">
                      <span className="text-[14px] font-semibold text-[var(--ink)]">
                        {cafe.name}
                      </span>
                      <span className="text-[20px] font-semibold tabular-nums text-[var(--ink)]">
                        {formatPaiseToINR(ledger.capPaise)} limit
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
                        className="h-full bg-[var(--accent)] transition-all duration-300"
                        style={{ width: `${reservedPct}%` }}
                      />
                      <div
                        className="h-full bg-[var(--brass)]/35 transition-all duration-300"
                        style={{ width: `${availablePct}%` }}
                      />
                    </div>

                    <dl className="divide-y divide-[var(--border)] text-[15px] tabular-nums">
                      <div className="py-[10px] flex justify-between">
                        <dt className="flex items-center gap-[8px] text-[var(--ink-muted)]">
                          <span className="w-[10px] h-[10px] rounded-full bg-[var(--ink)]" aria-hidden="true" />
                          Spent
                        </dt>
                        <dd
                          data-testid="owner-spent"
                          className={
                            isRedeemed
                              ? "font-bold text-[var(--jade)]"
                              : "font-semibold text-[var(--ink)]"
                          }
                        >
                          {formatPaiseToINR(ledger.spentPaise)}
                        </dd>
                      </div>
                      <div className="py-[10px] flex justify-between">
                        <dt className="flex items-center gap-[8px] text-[var(--ink-muted)]">
                          <span className="w-[10px] h-[10px] rounded-full bg-[var(--accent)]" aria-hidden="true" />
                          Reserved
                        </dt>
                        <dd
                          data-testid="owner-reserved"
                          className={
                            isRedeemed || isExpired || isMonAfter
                              ? "font-bold text-[var(--accent)]"
                              : "font-semibold text-[var(--ink)]"
                          }
                        >
                          {formatPaiseToINR(ledger.reservedPaise)}
                        </dd>
                      </div>
                      <div className="py-[10px] flex justify-between">
                        <dt className="flex items-center gap-[8px] text-[var(--ink-muted)]">
                          <span className="w-[10px] h-[10px] rounded-full bg-[var(--brass)]/55 border border-[var(--brass-deep)]" aria-hidden="true" />
                          Available
                        </dt>
                        <dd
                          data-testid="owner-available"
                          className={
                            isExpired
                              ? "font-bold text-[var(--jade)]"
                              : "font-semibold text-[var(--ink)]"
                          }
                        >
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
                    onClick={() => handleRoleSelect("staff")}
                    className="hh-press w-full inline-flex items-center justify-center gap-[8px] min-h-[52px] px-[20px] rounded-full bg-[var(--accent)] text-[var(--bg)] text-[15px] font-semibold hover:bg-[var(--accent-hover)]"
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
              {/* Warm printed return pass — ZERO owner finances, ZERO owner links inside */}
              <article className="relative w-full max-w-[388px] rounded-[24px] overflow-hidden hh-paper-card text-[var(--ink)] border border-[#C9B99F] shadow-[0_22px_44px_-18px_rgba(33,27,23,0.34)]">
                {/* Brass cup-ring accent */}
                <div className="p-[24px] sm:p-[28px] space-y-[16px]">
                  <div className="flex items-center justify-between gap-[12px]">
                    <BrandLogo tone="dark" className="h-[15px] w-auto opacity-90" decorative />
                    <span
                      className={`text-[12px] font-semibold px-[10px] py-[4px] rounded-full ${
                        isRedeemed
                          ? "bg-[var(--ink)] text-[var(--bg)]"
                          : isExpired
                            ? "bg-[var(--warn-bg)] text-[var(--warn-ink)] border border-[var(--warn-border)]"
                            : "bg-[var(--jade-soft)] text-[var(--jade)]"
                      }`}
                    >
                      {stageMeta.passStatus}
                    </span>
                  </div>

                  <div>
                    <p className="text-[13px] font-medium text-[var(--accent)]">{cafe.name}</p>
                    <h3 className="font-display text-[32px] font-normal leading-[1.08] mt-[4px] text-[var(--ink)]">
                      {cafe.rewardItem}
                    </h3>
                    <p className="text-[15px] text-[var(--ink-muted)] mt-[4px]">
                      Buy two cold coffees on one bill.
                    </p>
                  </div>
                </div>

                {/* Perforation divider with incomplete cup-ring notches */}
                <div
                  className="border-t border-dashed border-[#BFA98B] ticket-notch-left ticket-notch-right"
                  style={{ "--notch-bg": "var(--bg)" } as React.CSSProperties}
                />

                <div className="p-[24px] sm:p-[28px] space-y-[16px]">
                  <div className="space-y-[2px] text-[14px] tabular-nums">
                    <p className="font-semibold text-[var(--ink)]">{cafe.wednesdayDate}</p>
                    <p className="text-[var(--ink-muted)]">Valid 2:00 pm – 5:00 pm IST</p>
                  </div>

                  {/* Used or Expired COMPLETELY removes any usable code from the DOM */}
                  {isRedeemed ? (
                    <div className="relative rounded-[14px] bg-[#EFE8DA] border border-[#C9B99F] p-[18px] text-center space-y-[4px]">
                      <span
                        aria-hidden="true"
                        className="hh-stamp absolute -top-[10px] right-[12px] px-[10px] py-[2px] border-2 border-[var(--accent)] text-[var(--accent)] text-[11px] font-bold uppercase tracking-[0.14em] rounded-[4px] bg-[#FAF5EA]"
                      >
                        Used
                      </span>
                      <CheckCircle2 className="h-6 w-6 text-[var(--jade)] mx-auto" aria-hidden="true" />
                      <p className="text-[15px] font-semibold text-[var(--ink)]">
                        Used receipt
                      </p>
                      <p className="text-[13px] text-[var(--ink-muted)]">
                        One mini brownie served · Wed 6 Jan, 2:41 pm IST
                      </p>
                    </div>
                  ) : isExpired ? (
                    <div className="rounded-[14px] bg-[#EFE8DA] border border-[var(--warn-border)] p-[18px] text-center space-y-[4px]">
                      <p className="text-[15px] font-semibold text-[var(--warn-ink)]">
                        Window closed
                      </p>
                      <p className="text-[13px] text-[var(--ink-muted)]">
                        This pass expired at 5:00 pm IST and can no longer be used.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-[14px] bg-white border border-[#D8CDBC] p-[16px] text-center space-y-[6px]">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-muted)]">
                        Sample pass · Demo only
                      </p>
                      <p className="font-mono text-[22px] font-bold tracking-[0.16em] text-[var(--ink)]">
                        {cafe.sampleCode}
                      </p>
                    </div>
                  )}
                </div>
              </article>

              {/* Demo actions sit clearly OUTSIDE the guest ticket */}
              <div className="flex flex-wrap items-center justify-center gap-[10px]">
                {isMonBefore && (
                  <button
                    type="button"
                    onClick={() => updateState((prev) => saveSamplePass(prev))}
                    className="hh-press min-h-[46px] px-[22px] rounded-full bg-[var(--accent)] text-[var(--bg)] text-[14px] font-semibold hover:bg-[var(--accent-hover)]"
                  >
                    Save my pass
                  </button>
                )}
                {(isMonBefore || isMonAfter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setJumpedFromMonday(true);
                      updateState((prev) => skipToWednesday(prev));
                    }}
                    className="hh-press min-h-[46px] px-[22px] rounded-full border border-[var(--ink)] text-[var(--ink)] text-[14px] font-semibold hover:bg-[var(--surface)]"
                  >
                    Skip to Wednesday
                  </button>
                )}
                {(isRedeemed || isExpired) && (
                  <button
                    type="button"
                    onClick={() => handleRoleSelect("owner")}
                    className="hh-press min-h-[46px] px-[22px] rounded-full bg-[var(--ink)] text-[var(--bg)] text-[14px] font-semibold hover:bg-[var(--accent)]"
                  >
                    See owner summary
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
              {/* Clean one-handed counter surface — ZERO owner financials */}
              <div className="p-[24px] sm:p-[28px] rounded-[22px] border border-[var(--border)] bg-[var(--surface-raised)] space-y-[20px]">
                <div className="space-y-[6px]">
                  <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)]">
                    Counter · {cafe.name}
                  </p>
                  <h3 className="font-display text-[30px] font-normal text-[var(--ink)] leading-tight">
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
                  <p className="text-[14px] text-[var(--ink-muted)] leading-relaxed">
                    {isMonBefore || isMonAfter
                      ? "“Back on Wednesday? Show this with two cold coffees and the brownie’s on us.”"
                      : isRedeemed
                        ? "Done for this guest. Ready for the next order."
                        : isExpired
                          ? "The Wednesday 2–5 pm window ended at 5:00 pm IST."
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
                        ? "Expired pass — cannot be served."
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
                        updateState((prev) => skipToWednesday(prev));
                      }}
                      className="hh-press w-full min-h-[56px] px-[24px] rounded-full bg-[var(--accent)] text-[var(--bg)] text-[15px] font-semibold hover:bg-[var(--accent-hover)]"
                    >
                      Skip to Wednesday
                    </button>
                  )}

                  {isOpen && (
                    <button
                      type="button"
                      onClick={() => updateState((prev) => scanSamplePass(prev))}
                      className="hh-press w-full min-h-[56px] px-[24px] rounded-full bg-[var(--accent)] text-[var(--bg)] text-[15px] font-semibold hover:bg-[var(--accent-hover)] inline-flex items-center justify-center gap-[8px]"
                    >
                      <ScanLine className="h-5 w-5" aria-hidden="true" />
                      Scan return pass
                    </button>
                  )}

                  {isScanned && (
                    <button
                      type="button"
                      onClick={() => updateState((prev) => confirmSampleRedemption(prev))}
                      className="hh-press w-full min-h-[56px] px-[24px] rounded-full bg-[var(--jade)] text-[#F6F1E7] text-[15px] font-semibold hover:bg-[#1B382D]"
                    >
                      Confirm &amp; serve brownie
                    </button>
                  )}

                  {(isOpen || isScanned) && (
                    <button
                      type="button"
                      onClick={() => updateState((prev) => expireSamplePass(prev))}
                      className="hh-press w-full min-h-[48px] px-[20px] rounded-full border border-[var(--border-strong)] text-[14px] font-medium text-[var(--ink)] hover:bg-[var(--surface)]"
                    >
                      Expire sample pass instead
                    </button>
                  )}

                  {(isRedeemed || isExpired) && (
                    <button
                      type="button"
                      onClick={() => updateState((prev) => scanSamplePass(prev))}
                      className="hh-press w-full min-h-[48px] px-[20px] rounded-full border border-[var(--border-strong)] text-[14px] font-medium text-[var(--ink)] hover:bg-[var(--surface)]"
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
                    onClick={() => handleRoleSelect("owner")}
                    className="hh-press inline-flex items-center gap-[6px] min-h-[44px] px-[20px] rounded-full bg-[var(--ink)] text-[var(--bg)] text-[14px] font-semibold hover:bg-[var(--accent)]"
                  >
                    See owner summary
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
