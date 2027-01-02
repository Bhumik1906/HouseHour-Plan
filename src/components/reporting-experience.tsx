"use client";

import { useState } from "react";
import { Info } from "lucide-react";

const MATCHED_WEEKS = [
  { label: "Week 1", bills: 18, redeemed: 6 },
  { label: "Week 2", bills: 22, redeemed: 9 },
  { label: "Week 3", bills: 20, redeemed: 8 },
  { label: "Week 4", bills: 25, redeemed: 11 },
] as const;

/**
 * Dedicated V5 Reporting Experience section.
 * Clearly distinguishes directly recorded platform events from owner-entered
 * aggregate paid-bill counts, and demonstrates the honest insufficient-data state.
 */
export function ReportingExperience() {
  const [view, setView] = useState<"populated" | "insufficient">("populated");
  const maxBills = 28;

  return (
    <section
      id="reporting"
      aria-label="Owner reporting experience"
      className="w-full py-[80px] sm:py-[112px] bg-[#FBFAF7] border-b border-[var(--border)] scroll-anchor"
    >
      <div className="hh-container space-y-[44px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[24px] items-end">
          <div className="lg:col-span-7 space-y-[10px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--olive-deep)]">
              The Reporting Experience
            </p>
            <h2 className="font-display type-section text-[#252722]">
              Weekly summaries that say what is <em className="italic text-[#85543C]">proven</em> —
              and what isn’t.
            </h2>
          </div>
          <div className="lg:col-span-5 flex flex-col items-start lg:items-end gap-[12px]">
            <p className="text-[15px] text-[#5A5D54] leading-relaxed lg:text-right max-w-md">
              HouseHour separates recorded pass events from manually entered aggregate bill
              counts. Sample figures below are illustrative.
            </p>
            <div
              className="inline-flex rounded-full border border-[var(--border-strong)] bg-[#F3F0E9] p-[3px]"
              role="group"
              aria-label="Toggle report example state"
            >
              <button
                type="button"
                onClick={() => setView("populated")}
                className={`hh-press min-h-[34px] px-[14px] rounded-full text-[12.5px] font-semibold ${
                  view === "populated"
                    ? "bg-[#252722] text-[#FBFAF7]"
                    : "text-[#5A5D54] hover:text-[#252722]"
                }`}
              >
                Sample 4-week view
              </button>
              <button
                type="button"
                onClick={() => setView("insufficient")}
                className={`hh-press min-h-[34px] px-[14px] rounded-full text-[12.5px] font-semibold ${
                  view === "insufficient"
                    ? "bg-[#252722] text-[#FBFAF7]"
                    : "text-[#5A5D54] hover:text-[#252722]"
                }`}
              >
                Insufficient data
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[24px] items-stretch">
          {/* Recorded platform metrics */}
          <div className="lg:col-span-7 rounded-[20px] border border-[var(--border)] bg-[#F3F0E9] p-[24px] sm:p-[32px] space-y-[24px]">
            <div className="flex flex-wrap items-center justify-between gap-[10px] pb-[16px] border-b border-[var(--border)]">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#4F5544]">
                  Directly recorded by HouseHour
                </p>
                <h3 className="font-display text-[26px] text-[#252722] mt-[2px]">
                  Wed · 2–5 pm IST · Illustrative example
                </h3>
              </div>
              <span className="px-[10px] py-[3px] rounded-full bg-[#FBFAF7] border border-[var(--border)] text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#5A5D54]">
                Sample data
              </span>
            </div>

            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-[18px] tabular-nums">
              <div className="rounded-[12px] bg-[#FBFAF7] border border-[var(--border)] p-[14px]">
                <dt className="text-[11.5px] text-[#5A5D54]">Issued</dt>
                <dd className="font-display text-[32px] text-[#252722] leading-tight">64</dd>
              </div>
              <div className="rounded-[12px] bg-[#FBFAF7] border border-[var(--border)] p-[14px]">
                <dt className="text-[11.5px] text-[#5A5D54]">Claimed</dt>
                <dd className="font-display text-[32px] text-[#252722] leading-tight">55</dd>
              </div>
              <div className="rounded-[12px] bg-[#FBFAF7] border border-[var(--border)] p-[14px]">
                <dt className="text-[11.5px] text-[#5A5D54]">Redeemed</dt>
                <dd className="font-display text-[32px] text-[#4F5544] leading-tight">34</dd>
              </div>
              <div className="rounded-[12px] bg-[#FBFAF7] border border-[var(--border)] p-[14px]">
                <dt className="text-[11.5px] text-[#5A5D54]">Expired unused</dt>
                <dd className="font-display text-[32px] text-[#85543C] leading-tight">11</dd>
              </div>
              <div className="rounded-[12px] bg-[#FBFAF7] border border-[var(--border)] p-[14px]">
                <dt className="text-[11.5px] text-[#5A5D54]">Reward cost</dt>
                <dd className="font-display text-[32px] text-[#252722] leading-tight">₹680</dd>
              </div>
              <div className="rounded-[12px] bg-[#FBFAF7] border border-[var(--border)] p-[14px]">
                <dt className="text-[11.5px] text-[#5A5D54]">Remaining</dt>
                <dd className="font-display text-[32px] text-[#4F5544] leading-tight">₹320</dd>
              </div>
            </dl>

            <p className="text-[12.5px] text-[#5A5D54] leading-relaxed flex items-start gap-[8px]">
              <Info className="h-4 w-4 text-[#85543C] shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                10 passes remain active and reserved (₹200) inside the ₹1,200 approved cap.
                Redemptions never guarantee that a guest would not have visited otherwise.
              </span>
            </p>
          </div>

          {/* Matched-window aggregate bill comparison */}
          <div className="lg:col-span-5 rounded-[20px] border border-[var(--border)] bg-[#F3F0E9] p-[24px] sm:p-[32px] flex flex-col justify-between gap-[20px]">
            <div className="space-y-[6px]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#85543C]">
                Owner-entered aggregate bill counts
              </p>
              <h3 className="font-display text-[26px] text-[#252722]">
                Matched-window comparison
              </h3>
            </div>

            {view === "populated" ? (
              <div className="space-y-[16px]">
                <div className="flex items-end gap-[14px] h-[156px] pt-[12px] border-b border-[var(--border-strong)] pb-[8px]">
                  {MATCHED_WEEKS.map((w) => (
                    <div key={w.label} className="flex-1 flex flex-col items-center gap-[6px] h-full justify-end">
                      <span className="font-mono text-[11px] font-semibold text-[#252722] tabular-nums">
                        {w.bills}
                      </span>
                      <div className="w-full max-w-[44px] flex items-end justify-center gap-[3px] flex-1">
                        <div
                          className="w-1/2 rounded-t-[4px] bg-[#252722] transition-all duration-300"
                          style={{ height: `${(w.bills / maxBills) * 100}%` }}
                          title={`${w.bills} total bills (manual)`}
                        />
                        <div
                          className="w-1/2 rounded-t-[4px] bg-[#777D69] transition-all duration-300"
                          style={{ height: `${(w.redeemed / maxBills) * 100}%` }}
                          title={`${w.redeemed} passes redeemed (recorded)`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-4 gap-[14px] text-center font-mono text-[11px] text-[#5A5D54] tabular-nums">
                  {MATCHED_WEEKS.map((w) => (
                    <span key={w.label}>{w.label}</span>
                  ))}
                </div>
                <div className="flex flex-wrap gap-[14px] text-[11.5px] text-[#5A5D54]">
                  <span className="inline-flex items-center gap-[6px]">
                    <span className="w-[8px] h-[8px] rounded-[2px] bg-[#252722]" />
                    Paid bills (entered manually)
                  </span>
                  <span className="inline-flex items-center gap-[6px]">
                    <span className="w-[8px] h-[8px] rounded-[2px] bg-[#777D69]" />
                    Passes redeemed (recorded)
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col justify-center rounded-[14px] border border-dashed border-[var(--border-strong)] bg-[#FBFAF7] p-[22px] space-y-[8px]">
                <p className="text-[13.5px] font-semibold text-[#252722]">
                  Insufficient data for comparison
                </p>
                <p className="text-[13px] text-[#5A5D54] leading-relaxed">
                  No prior matched quiet-hour bill count has been entered yet. HouseHour records
                  your pass activity accurately and leaves bill-count comparisons blank rather
                  than inventing a baseline.
                </p>
              </div>
            )}

            <p className="text-[12px] text-[#73756C] leading-relaxed border-t border-[var(--border)] pt-[12px]">
              Descriptive comparisons only. Bill counts are entered manually because HouseHour
              does not claim automatic POS integration or causal proof of extra sales.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
