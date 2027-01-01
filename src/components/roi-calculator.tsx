"use client";

import { useMemo, useState } from "react";
import { Calculator } from "lucide-react";
import {
  AUTOMATE_PRICE_PAISE,
  CAMPAIGN_PARTNER_PRICE_PAISE,
  STUDIO_PRICE_PAISE,
  formatPaiseToINR,
} from "@/lib/pricing";
import { parseRupeesToPaise, parseRedemptionCount } from "@/lib/finance";
import { computeRoiEstimate } from "@/lib/roi-calculator";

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
    const c = parseRupeesToPaise(contribution || "0", {
      allowZero: true,
      fieldLabel: "Contribution per order",
    });
    const r = parseRupeesToPaise(rewardCost || "0", {
      allowZero: true,
      fieldLabel: "Reward cost",
    });
    const red = parseRedemptionCount(redemptions || "0", "Expected redemptions");
    const s = parseRupeesToPaise(serviceFee || "0", {
      allowZero: true,
      fieldLabel: "Service fee",
    });
    const st = parseRupeesToPaise(staffCost || "0", {
      allowZero: true,
      fieldLabel: "Staff cost",
    });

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

    const estimate = computeRoiEstimate({
      expectedAdditionalOrders: o.count,
      contributionPerOrderPaise: c.paise,
      rewardCostPaise: r.paise,
      expectedRedemptions: red.count,
      serviceFeePaise: s.paise,
      staffCostPaise: st.paise,
    });

    return { ok: true as const, estimate };
  }, [additionalOrders, contribution, rewardCost, redemptions, serviceFee, staffCost]);

  return (
    <section
      id="calculator"
      aria-label="Illustrative ROI and reward budget calculator"
      className="w-full py-[64px] sm:py-[88px] bg-[var(--surface-soft)] border-b border-[var(--border)] scroll-anchor"
    >
      <div className="hh-container space-y-[32px]">
        <div className="max-w-2xl space-y-[10px]">
          <p className="inline-flex items-center gap-[6px] text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
            <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
            Illustrative budget calculator
          </p>
          <h2 className="font-display type-section font-normal text-[var(--ink)]">
            Check the numbers before you spend.
          </h2>
          <p className="text-[15px] sm:text-[16px] text-[var(--ink-muted)] leading-relaxed">
            Adjust any input to estimate total campaign cost, illustrative break-even orders,
            and net contribution. All calculations run strictly in integer paise.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[24px] lg:gap-[32px] items-start">
          {/* Inputs (7 cols) */}
          <div className="lg:col-span-7 rounded-[20px] border border-[var(--border)] bg-[var(--surface-raised)] p-[22px] sm:p-[28px] space-y-[20px]">
            {/* Quick service presets */}
            <div className="space-y-[8px]">
              <span className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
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
                      className={`hh-press min-h-[38px] px-[14px] rounded-full text-[13px] font-medium border transition-colors ${
                        active
                          ? "bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]"
                          : "bg-[var(--bg)] text-[var(--ink)] border-[var(--border-strong)] hover:bg-[var(--surface)]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-[16px]">
              <div>
                <label
                  htmlFor="calc-orders"
                  className="block text-[13px] font-semibold text-[var(--ink)] mb-1.5"
                >
                  Expected additional orders
                </label>
                <input
                  id="calc-orders"
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={additionalOrders}
                  onChange={(e) => setAdditionalOrders(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] text-[15px] rounded-lg tabular-nums focus:border-[var(--accent)]"
                />
              </div>

              <div>
                <label
                  htmlFor="calc-contribution"
                  className="block text-[13px] font-semibold text-[var(--ink)] mb-1.5"
                >
                  Contribution per additional order (₹)
                </label>
                <input
                  id="calc-contribution"
                  type="number"
                  min={0}
                  step="1"
                  inputMode="decimal"
                  value={contribution}
                  onChange={(e) => setContribution(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] text-[15px] rounded-lg tabular-nums focus:border-[var(--accent)]"
                />
              </div>

              <div>
                <label
                  htmlFor="calc-reward-cost"
                  className="block text-[13px] font-semibold text-[var(--ink)] mb-1.5"
                >
                  Reward cost per redemption (₹)
                </label>
                <input
                  id="calc-reward-cost"
                  type="number"
                  min={0}
                  step="1"
                  inputMode="decimal"
                  value={rewardCost}
                  onChange={(e) => setRewardCost(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] text-[15px] rounded-lg tabular-nums focus:border-[var(--accent)]"
                />
              </div>

              <div>
                <label
                  htmlFor="calc-redemptions"
                  className="block text-[13px] font-semibold text-[var(--ink)] mb-1.5"
                >
                  Expected redemptions
                </label>
                <input
                  id="calc-redemptions"
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={redemptions}
                  onChange={(e) => setRedemptions(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] text-[15px] rounded-lg tabular-nums focus:border-[var(--accent)]"
                />
              </div>

              <div>
                <label
                  htmlFor="calc-service-fee"
                  className="block text-[13px] font-semibold text-[var(--ink)] mb-1.5"
                >
                  Service fee (₹)
                </label>
                <input
                  id="calc-service-fee"
                  type="number"
                  min={0}
                  step="1"
                  inputMode="decimal"
                  value={serviceFee}
                  onChange={(e) => setServiceFee(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] text-[15px] rounded-lg tabular-nums focus:border-[var(--accent)]"
                />
              </div>

              <div>
                <label
                  htmlFor="calc-staff-cost"
                  className="block text-[13px] font-semibold text-[var(--ink)] mb-1.5"
                >
                  Optional staff cost (₹)
                </label>
                <input
                  id="calc-staff-cost"
                  type="number"
                  min={0}
                  step="1"
                  inputMode="decimal"
                  value={staffCost}
                  onChange={(e) => setStaffCost(e.target.value)}
                  className="w-full min-h-[46px] px-3.5 border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] text-[15px] rounded-lg tabular-nums focus:border-[var(--accent)]"
                />
              </div>
            </div>

            {!parsed.ok && (
              <div
                role="alert"
                className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-ink)] px-3.5 py-2.5 text-[13px]"
              >
                {parsed.errors[0]}
              </div>
            )}
          </div>

          {/* Live Receipt Output (5 cols) */}
          <div
            aria-live="polite"
            className="lg:col-span-5 rounded-[20px] border border-dashed border-[#BFA98B] hh-paper-card p-[24px] sm:p-[28px] space-y-[16px] shadow-[0_14px_30px_-22px_rgba(33,27,23,0.28)]"
          >
            <div className="flex items-center justify-between gap-[8px]">
              <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--accent)]">
                Estimated 30-day summary
              </p>
              <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                Illustrative
              </span>
            </div>

            {parsed.ok ? (
              <>
                <dl className="divide-y divide-[var(--border)] text-[14px] tabular-nums">
                  <div className="py-[9px] flex justify-between gap-[12px]">
                    <dt className="text-[var(--ink-muted)]">Total service cost</dt>
                    <dd
                      data-testid="calc-service-cost"
                      className="font-semibold text-[var(--ink)]"
                    >
                      {formatPaiseToINR(parsed.estimate.totalServiceCostPaise)}
                    </dd>
                  </div>
                  <div className="py-[9px] flex justify-between gap-[12px]">
                    <dt className="text-[var(--ink-muted)]">Total reward expenditure</dt>
                    <dd
                      data-testid="calc-reward-cost"
                      className="font-semibold text-[var(--ink)]"
                    >
                      {formatPaiseToINR(parsed.estimate.totalRewardCostPaise)}
                    </dd>
                  </div>
                  <div className="py-[9px] flex justify-between gap-[12px]">
                    <dt className="text-[var(--ink-muted)]">Estimated total campaign cost</dt>
                    <dd
                      data-testid="calc-total-cost"
                      className="font-bold text-[var(--ink)]"
                    >
                      {formatPaiseToINR(parsed.estimate.totalCampaignCostPaise)}
                    </dd>
                  </div>
                  <div className="py-[9px] flex justify-between gap-[12px]">
                    <dt className="text-[var(--ink-muted)]">Estimated contribution</dt>
                    <dd
                      data-testid="calc-contribution-total"
                      className="font-semibold text-[var(--ink)]"
                    >
                      {formatPaiseToINR(parsed.estimate.estimatedContributionPaise)}
                    </dd>
                  </div>
                  <div className="py-[9px] flex justify-between gap-[12px]">
                    <dt className="text-[var(--ink-muted)]">Illustrative break-even orders</dt>
                    <dd
                      data-testid="calc-breakeven"
                      className="font-bold text-[var(--accent)]"
                    >
                      {parsed.estimate.breakEvenOrders === null
                        ? "—"
                        : `${parsed.estimate.breakEvenOrders} extra orders`}
                    </dd>
                  </div>
                </dl>

                <div
                  className={`rounded-xl px-4 py-3.5 border tabular-nums ${
                    parsed.estimate.coversCosts
                      ? "bg-[var(--ok-bg)] border-[var(--jade)]/30 text-[var(--ok-ink)]"
                      : "bg-[var(--warn-bg)] border-[var(--warn-border)] text-[var(--warn-ink)]"
                  }`}
                >
                  <p className="text-[12px] font-semibold uppercase tracking-[0.05em]">
                    Estimated net contribution
                  </p>
                  <p
                    data-testid="calc-net"
                    className="font-display text-[32px] leading-tight mt-0.5"
                  >
                    {parsed.estimate.estimatedNetContributionPaise < 0 ? "−" : ""}
                    {formatPaiseToINR(Math.abs(parsed.estimate.estimatedNetContributionPaise))}
                  </p>
                </div>
              </>
            ) : (
              <p className="text-[14px] text-[var(--ink-muted)] py-6">
                Enter valid whole numbers to calculate your estimate.
              </p>
            )}

            <p className="text-[12px] text-[var(--ink-muted)] leading-relaxed pt-[4px] border-t border-[var(--border)]">
              Illustrative estimate only. Results depend entirely on your own order, margin,
              and staffing assumptions. HouseHour never guarantees additional customers or
              incremental sales.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
