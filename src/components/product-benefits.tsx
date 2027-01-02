import { CheckCircle2 } from "lucide-react";

const DIFFERENTIATORS = [
  {
    num: "01",
    eyebrow: "Spending limits & budget control",
    title: "Hard caps enforced in integer paise.",
    copy: "Set one owner-approved rupee limit before launching. Reservations happen inside an atomic server check, so two simultaneous claims against the final ₹20 can never overspend.",
    artifact: (
      <div className="rounded-[14px] border border-[var(--border)] bg-[#FBFAF7] p-[18px] space-y-[10px]">
        <div className="flex justify-between text-[12px] font-semibold tabular-nums">
          <span className="text-[#5A5D54]">Server-enforced limit</span>
          <span className="text-[#252722]">₹1,200</span>
        </div>
        <div className="h-[7px] rounded-full bg-[#E5E0D7] overflow-hidden flex">
          <div className="h-full bg-[#252722]" style={{ width: "66%" }} />
          <div className="h-full bg-[#AA765B]" style={{ width: "25%" }} />
          <div className="h-full bg-[#777D69]" style={{ width: "9%" }} />
        </div>
        <p className="font-mono text-[11px] text-[#5A5D54] tabular-nums">
          No floating-point currency math anywhere
        </p>
      </div>
    ),
  },
  {
    num: "02",
    eyebrow: "Single-use passes & secure redemption",
    title: "90-second invites. One-time confirmation.",
    copy: "Invitations expire after 90 seconds if unclaimed and cannot be claimed twice. Return passes lock their original terms and reject duplicate scans or wrong-outlet attempts.",
    artifact: (
      <div className="rounded-[14px] border border-[var(--border)] bg-[#FBFAF7] p-[18px] flex items-center justify-between gap-[12px]">
        <div className="space-y-[2px]">
          <p className="text-[13px] font-semibold text-[#252722]">Second scan blocked</p>
          <p className="text-[12px] text-[#5A5D54]">Unique redemption constraint enforced</p>
        </div>
        <span className="inline-flex items-center gap-[5px] px-[10px] py-[4px] rounded-full bg-[#E6E8E0] text-[#4F5544] text-[11px] font-semibold whitespace-nowrap">
          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          Already used
        </span>
      </div>
    ),
  },
  {
    num: "03",
    eyebrow: "Guest privacy & counter simplicity",
    title: "No app, no account, no phone number.",
    copy: "Guests open the pass with an opaque token and save it straight in their mobile browser. Counter staff confirm paid orders in seconds with QR scanning or a backup code.",
    artifact: (
      <div className="rounded-[14px] border border-[var(--border)] bg-[#FBFAF7] p-[18px] space-y-[10px]">
        <div className="flex flex-wrap gap-[6px] text-[11px] font-semibold">
          <span className="px-[10px] py-[4px] rounded-full bg-[#EDE9E0] text-[#252722]">No app install</span>
          <span className="px-[10px] py-[4px] rounded-full bg-[#EDE9E0] text-[#252722]">No OTP / login</span>
          <span className="px-[10px] py-[4px] rounded-full bg-[#E6E8E0] text-[#4F5544]">Backup code ready</span>
        </div>
        <p className="text-[12px] text-[#5A5D54]">
          Note: clearing browser storage or changing devices removes local access.
        </p>
      </div>
    ),
  },
  {
    num: "04",
    eyebrow: "IST expiry & no POS dependency",
    title: "Built for real counters, reported honestly.",
    copy: "Schedules run strictly in Asia/Kolkata (IST) with start-inclusive, end-exclusive boundaries. No automatic POS integration is required or claimed — staff confirm paid orders manually.",
    artifact: (
      <div className="rounded-[14px] border border-[var(--border)] bg-[#FBFAF7] p-[18px] space-y-[8px] font-mono text-[11.5px] tabular-nums">
        <div className="flex justify-between text-[#5A5D54]">
          <span>Timezone</span>
          <span className="text-[#252722] font-semibold">Asia/Kolkata (IST)</span>
        </div>
        <div className="flex justify-between text-[#5A5D54]">
          <span>POS sync</span>
          <span className="text-[#85543C] font-semibold">Manual confirmation</span>
        </div>
        <div className="flex justify-between text-[#5A5D54]">
          <span>Expired pass</span>
          <span className="text-[#4F5544] font-semibold">Released once</span>
        </div>
      </div>
    ),
  },
] as const;

export function ProductBenefits() {
  return (
    <section
      id="why"
      aria-label="Product benefits"
      className="w-full py-[80px] sm:py-[112px] bg-[#F3F0E9] border-b border-[var(--border)] scroll-anchor"
    >
      <div className="hh-container space-y-[44px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[24px] items-end">
          <div className="lg:col-span-7 space-y-[10px]">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--olive-deep)]">
              Why HouseHour
            </p>
            <h2 className="font-display type-section text-[#252722]">
              Practical controls, <em className="italic text-[#85543C]">zero theatre.</em>
            </h2>
          </div>
          <p className="lg:col-span-5 text-[15px] sm:text-[16px] text-[#5A5D54] leading-relaxed">
            Built around the realities of running an independent café counter — clear limits,
            minimal staff training, and honest operational reporting.
          </p>
        </div>

        <div className="divide-y divide-[var(--border)] border-t border-b border-[var(--border)]">
          {DIFFERENTIATORS.map((d) => (
            <div
              key={d.num}
              className="py-[28px] sm:py-[34px] grid grid-cols-1 lg:grid-cols-12 gap-[20px] lg:gap-[32px] items-center"
            >
              <div className="lg:col-span-1 font-mono text-[12px] font-semibold text-[#85543C] tabular-nums">
                {d.num}
              </div>
              <div className="lg:col-span-6 space-y-[8px]">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#73756C]">
                  {d.eyebrow}
                </p>
                <h3 className="font-display text-[28px] sm:text-[34px] font-normal leading-[1.08] text-[#252722]">
                  {d.title}
                </h3>
                <p className="text-[15px] text-[#5A5D54] leading-relaxed max-w-[54ch]">
                  {d.copy}
                </p>
              </div>
              <div className="lg:col-span-5">{d.artifact}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
