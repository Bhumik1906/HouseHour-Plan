"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import { formatPaiseToINR } from "@/lib/pricing";
import { AnimatedNumber } from "@/components/motion-primitives";

type LedgerMode = "initial" | "claimed" | "redeemed" | "expired";

const CAP_PAISE = 120_000;

const LEDGER_STATES: Record<
  LedgerMode,
  {
    label: string;
    note: string;
    spentPaise: number;
    reservedPaise: number;
    availablePaise: number;
    redeemedCount: number;
  }
> = {
  initial: {
    label: "Starting snapshot",
    note: "Approved budget is ₹1,200. ₹800 is spent, ₹300 is held for active saved passes, and ₹100 remains available for new claims.",
    spentPaise: 80_000,
    reservedPaise: 30_000,
    availablePaise: 10_000,
    redeemedCount: 40,
  },
  claimed: {
    label: "Guest claims a ₹20 pass",
    note: "Available decreases from ₹100 to ₹80 and Reserved increases from ₹300 to ₹320. Spent does not change until staff confirm a return.",
    spentPaise: 80_000,
    reservedPaise: 32_000,
    availablePaise: 8_000,
    redeemedCount: 40,
  },
  redeemed: {
    label: "Staff redeem a ₹20 pass",
    note: "Reserved decreases from ₹300 to ₹280 and Spent increases from ₹800 to ₹820. Available stays ₹100 because that rupee was already held.",
    spentPaise: 82_000,
    reservedPaise: 28_000,
    availablePaise: 10_000,
    redeemedCount: 41,
  },
  expired: {
    label: "A ₹20 pass expires unused",
    note: "Reserved decreases from ₹300 to ₹280 and Available increases from ₹100 to ₹120. Spent remains ₹800. Release happens once.",
    spentPaise: 80_000,
    reservedPaise: 28_000,
    availablePaise: 12_000,
    redeemedCount: 40,
  },
};

/**
 * Interactive demonstration of HouseHour's integer-paise budget equation:
 * Approved Budget = Spent + Reserved + Available.
 */
export function BudgetEngineSection() {
  const [mode, setMode] = useState<LedgerMode>("initial");
  const s = LEDGER_STATES[mode];
  const spentPct = (s.spentPaise / CAP_PAISE) * 100;
  const reservedPct = (s.reservedPaise / CAP_PAISE) * 100;
  const availablePct = (s.availablePaise / CAP_PAISE) * 100;

  return (
    <section
      id="budget-engine"
      aria-label="The reward budget ledger"
      className="w-full py-[80px] sm:py-[112px] bg-[#EDE9E0] text-[#252722] border-b border-[var(--border)] scroll-anchor"
    >
      <div id="budget" className="hh-container space-y-[44px] scroll-anchor">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[24px] items-end">
          <div className="lg:col-span-7 space-y-[10px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--olive-deep)]">
              The Reward Budget · Integer paise
            </p>
            <h2 className="font-display type-section text-[#252722]">
              You approve the cap. <em className="italic text-[#85543C]">The server</em> holds the line.
            </h2>
          </div>
          <p className="lg:col-span-5 text-[15px] sm:text-[16px] text-[#5A5D54] leading-relaxed">
            Try each event below to watch how a ₹20 reward moves through an approved ₹1,200
            budget. Unclaimed 90-second invitations never reserve money.
          </p>
        </div>

        <div className="rounded-[20px] border border-[var(--border-strong)]/70 bg-[#FBFAF7] p-[24px] sm:p-[36px] space-y-[32px] shadow-[0_18px_40px_-30px_rgba(37,39,34,0.2)]">
          {/* Equation bar */}
          <div className="flex flex-wrap items-center justify-between gap-[14px] pb-[20px] border-b border-[var(--border)]">
            <div className="font-mono text-[12.5px] sm:text-[13.5px] text-[#252722] flex flex-wrap items-center gap-[8px] tabular-nums">
              <strong className="font-semibold">Approved ₹1,200</strong>
              <span className="text-[#85543C]">=</span>
              <span>Spent</span>
              <span className="text-[#85543C]">+</span>
              <span>Reserved</span>
              <span className="text-[#85543C]">+</span>
              <span>Available</span>
            </div>
            <span className="px-[10px] py-[3px] rounded-full bg-[#EDE9E0] text-[11px] font-semibold uppercase tracking-[0.08em] text-[#5A5D54]">
              Illustrative ledger
            </span>
          </div>

          {/* Segmented proportional bar */}
          <div
            className="w-full h-[18px] sm:h-[22px] rounded-full overflow-hidden flex bg-[#E5E0D7] p-[2px] gap-[2px]"
            role="img"
            aria-label={`Spent ${formatPaiseToINR(s.spentPaise)}, Reserved ${formatPaiseToINR(s.reservedPaise)}, Available ${formatPaiseToINR(s.availablePaise)}`}
          >
            <div
              className="h-full rounded-l-full bg-[#252722] transition-all duration-500 ease-[var(--ease-ritual)]"
              style={{ width: `${spentPct}%` }}
            />
            <div
              className="h-full bg-[#AA765B] transition-all duration-500 ease-[var(--ease-ritual)]"
              style={{ width: `${reservedPct}%` }}
            />
            <div
              className="h-full rounded-r-full bg-[#777D69] transition-all duration-500 ease-[var(--ease-ritual)]"
              style={{ width: `${availablePct}%` }}
            />
          </div>

          {/* Numeric ledger readout */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-[20px] sm:gap-[28px] tabular-nums">
            <div className="space-y-[6px]">
              <p className="flex items-center gap-[7px] text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[#5A5D54]">
                <span className="w-[8px] h-[8px] rounded-full bg-[#252722]" />
                Spent
              </p>
              <p className="font-display text-[38px] sm:text-[48px] leading-none text-[#252722]">
                <AnimatedNumber value={s.spentPaise} format={formatPaiseToINR} />
              </p>
            </div>
            <div className="space-y-[6px]">
              <p className="flex items-center gap-[7px] text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[#5A5D54]">
                <span className="w-[8px] h-[8px] rounded-full bg-[#AA765B]" />
                Reserved
              </p>
              <p className="font-display text-[38px] sm:text-[48px] leading-none text-[#85543C]">
                <AnimatedNumber value={s.reservedPaise} format={formatPaiseToINR} />
              </p>
            </div>
            <div className="space-y-[6px]">
              <p className="flex items-center gap-[7px] text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[#5A5D54]">
                <span className="w-[8px] h-[8px] rounded-full bg-[#777D69]" />
                Available
              </p>
              <p className="font-display text-[38px] sm:text-[48px] leading-none text-[#4F5544]">
                <AnimatedNumber value={s.availablePaise} format={formatPaiseToINR} />
              </p>
            </div>
            <div className="space-y-[6px] lg:border-l lg:border-[var(--border)] lg:pl-[28px]">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[#5A5D54]">
                Redeemed
              </p>
              <p className="font-display text-[38px] sm:text-[48px] leading-none text-[#252722]">
                <AnimatedNumber value={s.redeemedCount} format={(n) => `${n} passes`} />
              </p>
            </div>
          </div>

          {/* Interactive controls */}
          <div className="pt-[24px] border-t border-[var(--border)] flex flex-col xl:flex-row xl:items-center xl:justify-between gap-[18px]">
            <p className="text-[14px] text-[#5A5D54] max-w-xl leading-relaxed" aria-live="polite">
              <strong className="text-[#252722]">{s.label}:</strong> {s.note}
            </p>
            <div className="flex flex-wrap gap-[8px] shrink-0">
              {(
                [
                  { id: "claimed", label: "Claim ₹20 pass" },
                  { id: "redeemed", label: "Redeem ₹20 pass" },
                  { id: "expired", label: "Expire unused" },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => setMode(btn.id)}
                  className={`hh-press min-h-[42px] px-[16px] rounded-full text-[13.5px] font-semibold border transition-colors ${
                    mode === btn.id
                      ? "bg-[#382F28] text-[#FBFAF7] border-[#382F28]"
                      : "bg-[#F3F0E9] text-[#252722] border-[#C2B9AA] hover:border-[#252722]"
                  }`}
                >
                  {btn.label}
                </button>
              ))}
              {mode !== "initial" && (
                <button
                  type="button"
                  onClick={() => setMode("initial")}
                  className="inline-flex items-center gap-[5px] min-h-[42px] px-[14px] rounded-full text-[13px] font-medium text-[#5A5D54] hover:text-[#252722]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
