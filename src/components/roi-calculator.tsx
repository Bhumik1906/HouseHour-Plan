"use client";

import { useMemo, useState } from "react";
import { Calculator } from "lucide-react";
import {
  AUTOMATE_PRICE_PAISE,
  CAMPAIGN_PARTNER_PRICE_PAISE,
  STUDIO_PRICE_PAISE,
  formatPaiseToINR,
} from "@/lib/pricing";
import { parseRedemptionCount, parseRupeesToPaise } from "@/lib/finance";
import { computeRoiEstimate } from "@/lib/roi-calculator";
import { AnimatedNumber } from "@/components/motion-primitives";

const SERVICE_PRESETS = [
  { id: "automate", label: "Automate (₹1,499)", value: "1499", paise: AUTOMATE_PRICE_PAISE },
  { id: "studio", label: "Studio (₹2,500)", value: "2500", paise: STUDIO_PRICE_PAISE },
  {
    id: "campaign_partner",
    label: "Campaign Partner (₹3,999)",
    value: "3999",
    paise: CAMPAIGN_PARTNER_PRICE_PAISE,
  },
] as const;

export function RoiCalculator() {
  const [additionalOrders, setAdditionalOrders] = useState("24");
  const [contribution, setContribution] = useState("110");
  const [rewardCost, setRewardCost] = useState("20");
  const [redemptions, setRedemptions] = useState("40");
  const [serviceFee, setServiceFee] = useState("1499");
  const [staffCost, setStaffCost] = useState("250");

  const parsed = useMemo(() => {
    const o = parseRedemptionCount(additionalOrders || "0", "Additional orders");
    const c = parseRupeesToPaise(contribution || "0", { allowZero: true, fieldLabel: "Contribution per order" });
    const r = parseRupeesToPaise(rewardCost || "0", { allowZero: true, fieldLabel: "Reward cost" });
    const red = parseRedemptionCount(redemptions || "0", "Expected redemptions");
    const s = parseRupeesToPaise(serviceFee || "0", { allowZero: true, fieldLabel: "Service fee" });
    const st = parseRupeesToPaise(staffCost || "0", { allowZero: true, fieldLabel: "Staff cost" });

    const errors = [
      !o.ok ? o.error : null,
      !c.ok ? c.error : null,
      !r.ok ? r.error : null,
      !red.ok ? red.error : null,
      !s.ok ? s.error : null,
      !st.ok ? st.error : null,
    ].filter(Boolean) as string[];

    if (errors.length > 0 || !o.ok || !c.ok || !r.ok || !red.ok || !s.ok || !st.ok) {
      return { ok: false as const, errors };
    }

    return {
      ok: true as const,
      estimate: computeRoiEstimate({
        expectedAdditionalOrders: o.count,
        contributionPerOrderPaise: c.paise,
        rewardCostPaise: r.paise,
        expectedRedemptions: red.count,
        serviceFeePaise: s.paise,
        staffCostPaise: st.paise,
      }),
    };
  }, [additionalOrders, contribution, rewardCost, redemptions, serviceFee, staffCost]);

  return (
    <section
      id="calculator"
      aria-label="Illustrative ROI and reward budget calculator"
      className="w-full py-[80px] sm:py-[112px] bg-[#EDE9E0] border-b border-[var(--border)] scroll-anchor"
    >
      <div className="hh-container space-y-[40px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[20px] items-end">
          <div className="lg:col-span-7 space-y-[10px]">
            <p className="inline-flex items-center gap-[6px] text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--eucalyptus-deep)]">
              <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
              Illustrative ROI Calculator
            </p>
            <h2 className="font-display type-section text-[var(--ink)]">
              Model your month <em className="italic text-[var(--eucalyptus-deep)]">before</em> you
              commit.
            </h2>
          </div>
          <p className="lg:col-span-5 text-[15px] sm:text-[16px] text-[var(--ink-muted)] leading-relaxed">
            Adjust any assumption below. Every figure updates live in integer paise and never
            implies guaranteed customer demand.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[24px] lg:gap-[32px] items-stretch">
          {/* Inputs panel */}
          <div className="lg:col-span-7 rounded-[24px] border border-[var(--border)] bg-[var(--surface-raised)] p-[24px] sm:p-[32px] space-y-[24px]">
            <div className="space-y-[10px]">
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--ink-muted)]">
                Service fee preset
              </span>
              <div className="flex flex-wrap gap-[8px]">
                {SERVICE_PRESETS.map((preset) => {
                  const active = serviceFee.trim() === preset.value;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setServiceFee(preset.value)}
                      className={`hh-press min-h-[38px] px-[15px] rounded-full text-[13px] font-semibold border transition-colors ${
                        active
                          ? "bg-[#382F28] text-[#FBFAF7] border-[#382F28]"
                          : "bg-[#F3F0E9] text-[#252722] border-[#C2B9AA] hover:border-[#252722]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[16px]">
              {[
                { id: "calc-orders", label: "Expected additional orders", val: additionalOrders, set: setAdditionalOrders, step: "1", mode: "numeric" as const },
                { id: "calc-contribution", label: "Contribution per additional order (₹)", val: contribution, set: setContribution, step: "1", mode: "decimal" as const },
                { id: "calc-reward-cost", label: "Reward cost per redemption (₹)", val: rewardCost, set: setRewardCost, step: "1", mode: "decimal" as const },
                { id: "calc-redemptions", label: "Expected redemptions", val: redemptions, set: setRedemptions, step: "1", mode: "numeric" as const },
                { id: "calc-service-fee", label: "Service fee (₹)", val: serviceFee, set: setServiceFee, step: "1", mode: "decimal" as const },
                { id: "calc-staff-cost", label: "Optional staffing cost (₹)", val: staffCost, set: setStaffCost, step: "1", mode: "decimal" as const },
              ].map((f) => (
                <div key={f.id}>
                  <label htmlFor={f.id} className="block text-[13px] font-semibold text-[var(--ink)] mb-1.5">
                    {f.label}
                  </label>
                  <input
                    id={f.id}
                    type="number"
                    min={0}
                    step={f.step}
                    inputMode={f.mode}
                    value={f.val}
                    onChange={(e) => f.set(e.target.value)}
                    className="w-full min-h-[48px] px-3.5 border border-[#C2B9AA] bg-[#F3F0E9] text-[#252722] text-[15px] rounded-xl tabular-nums focus:border-[#382F28] focus:bg-[#FBFAF7] transition-colors"
                  />
                </div>
              ))}
            </div>

            {!parsed.ok && (
              <div
                role="alert"
                className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-ink)] px-3.5 py-2.5 text-[13px]"
              >
                {parsed.errors[0]}
              </div>
            )}
          </div>

          {/* Sleek dark-ink numerical dashboard output */}
          <div
            aria-live="polite"
            className="on-dark lg:col-span-5 rounded-[20px] bg-[#252722] text-[#F3F0E9] p-[26px] sm:p-[32px] flex flex-col justify-between gap-[22px]"
          >
            <div className="space-y-[18px]">
              <div className="flex items-center justify-between gap-[8px]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#C7967A]">
                  Estimated 30-day ledger
                </p>
                <span className="text-[11px] text-[#F4F1E9]/55">Illustrative</span>
              </div>

              {parsed.ok ? (
                <>
                  <dl className="divide-y divide-[rgba(244,241,233,0.12)] text-[14px] tabular-nums">
                    <div className="py-[10px] flex justify-between gap-[12px]">
                      <dt className="text-[#F4F1E9]/68">Total service cost</dt>
                      <dd data-testid="calc-service-cost" className="font-semibold text-[#F4F1E9]">
                        <AnimatedNumber value={parsed.estimate.totalServiceCostPaise} format={formatPaiseToINR} />
                      </dd>
                    </div>
                    <div className="py-[10px] flex justify-between gap-[12px]">
                      <dt className="text-[#F4F1E9]/68">Total reward expenditure</dt>
                      <dd data-testid="calc-reward-cost" className="font-semibold text-[#F4F1E9]">
                        <AnimatedNumber value={parsed.estimate.totalRewardCostPaise} format={formatPaiseToINR} />
                      </dd>
                    </div>
                    <div className="py-[10px] flex justify-between gap-[12px]">
                      <dt className="text-[#F4F1E9]/68">Estimated total campaign cost</dt>
                      <dd data-testid="calc-total-cost" className="font-bold text-[#F4F1E9]">
                        <AnimatedNumber value={parsed.estimate.totalCampaignCostPaise} format={formatPaiseToINR} />
                      </dd>
                    </div>
                    <div className="py-[10px] flex justify-between gap-[12px]">
                      <dt className="text-[#F4F1E9]/68">Estimated contribution</dt>
                      <dd data-testid="calc-contribution-total" className="font-semibold text-[#F4F1E9]">
                        <AnimatedNumber value={parsed.estimate.estimatedContributionPaise} format={formatPaiseToINR} />
                      </dd>
                    </div>
                    <div className="py-[10px] flex justify-between gap-[12px]">
                      <dt className="text-[#F4F1E9]/68">Illustrative break-even</dt>
                      <dd data-testid="calc-breakeven" className="font-bold text-[#B8C0A8]">
                        {parsed.estimate.breakEvenOrders === null
                          ? "—"
                          : `${parsed.estimate.breakEvenOrders} extra orders`}
                      </dd>
                    </div>
                  </dl>

                  <div
                    className={`rounded-2xl p-[18px] border tabular-nums ${
                      parsed.estimate.coversCosts
                        ? "bg-[#777D69]/22 border-[#B8C0A8]/35"
                        : "bg-[var(--terracotta)]/18 border-[var(--terracotta)]/45"
                    }`}
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#F4F1E9]/70">
                      Estimated net contribution
                    </p>
                    <p
                      data-testid="calc-net"
                      className={`font-display text-[40px] leading-none mt-[6px] ${
                        parsed.estimate.coversCosts ? "text-[#D6DCCB]" : "text-[#E6B89E]"
                      }`}
                    >
                      {parsed.estimate.estimatedNetContributionPaise < 0 ? "−" : ""}
                      <AnimatedNumber
                        value={Math.abs(parsed.estimate.estimatedNetContributionPaise)}
                        format={formatPaiseToINR}
                      />
                    </p>
                  </div>
                </>
              ) : (
                <p className="text-[14px] text-[#F4F1E9]/65 py-6">
                  Enter valid non-negative numbers to calculate your estimate.
                </p>
              )}
            </div>

            <p className="text-[12px] text-[#F4F1E9]/55 leading-relaxed pt-[12px] border-t border-[rgba(244,241,233,0.12)]">
              Illustrative estimate only. Depends on your actual order volume, margin, and
              staffing assumptions. Never guarantees incremental sales.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
