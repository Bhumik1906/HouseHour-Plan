import { BarChart3, CheckCircle2, Clock, QrCode, ShieldCheck, Smartphone, Wallet } from "lucide-react";

const CAPABILITIES = [
  {
    icon: ShieldCheck,
    title: "Owner-approved reward limits",
    detail: "Set one hard rupee cap before launch. Saving a pass reserves its reward inside an atomic database check — never overspending.",
    preview: "₹1,200 cap · ₹800 spent · ₹300 reserved",
  },
  {
    icon: Wallet,
    title: "Controlled spending ledger",
    detail: "Pending reservations stay separate from actual spend until counter staff confirm a qualifying order.",
    preview: "Approved = Spent + Reserved + Available",
  },
  {
    icon: QrCode,
    title: "One-handed counter flow",
    detail: "Staff issue a 90-second single-use invitation after payment, then scan or enter the backup code when the guest returns.",
    preview: "Issue pass · Scan · Confirm once",
  },
  {
    icon: Smartphone,
    title: "No guest app or phone number",
    detail: "Guests save their return pass directly in their mobile browser using opaque tokens — no OTP, login, or marketing opt-in.",
    preview: "Browser-saved pass + .ics reminder",
  },
  {
    icon: CheckCircle2,
    title: "Duplicate-scan protection",
    detail: "Once redeemed or expired, the pass closes permanently and replaces its code with a receipt or window-closed notice.",
    preview: "Redeemed once · Already used blocked",
  },
  {
    icon: Clock,
    title: "Automatic IST expiry",
    detail: "Schedules and expiry run strictly in Asia/Kolkata (IST). Unused passes release their reservation back to available once.",
    preview: "2:00 pm – 5:00 pm IST · Reconciled",
  },
  {
    icon: BarChart3,
    title: "Weekly matched-window reports",
    detail: "Plain-language owner summaries track issued, redeemed, expired, and bill-count comparisons with honest insufficient-data notes.",
    preview: "Mon–Sun IST · Full revision history",
  },
] as const;

export function ProductBenefits() {
  return (
    <section
      id="product"
      aria-label="What HouseHour manages"
      className="w-full py-[64px] sm:py-[88px] bg-[var(--bg)] border-b border-[var(--border)] scroll-anchor"
    >
      <div className="hh-container space-y-[40px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-[20px] items-end">
          <div className="lg:col-span-7 space-y-[8px]">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
              Built for independent counters
            </p>
            <h2 className="font-display type-section font-normal text-[var(--ink)]">
              Quiet-hour control without extra friction.
            </h2>
          </div>
          <p className="lg:col-span-5 text-[15px] sm:text-[16px] text-[var(--ink-muted)] leading-relaxed">
            Every control listed here is implemented in the HouseHour application and enforced
            on the server. No automatic POS claims, no fabricated analytics.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-[var(--border)]">
          {CAPABILITIES.map((item, idx) => {
            const Icon = item.icon;
            const spanWide = idx === CAPABILITIES.length - 1;
            return (
              <div
                key={item.title}
                className={`border-r border-b border-[var(--border)] bg-[var(--surface-raised)] p-[24px] sm:p-[28px] flex flex-col justify-between gap-[20px] ${
                  spanWide ? "md:col-span-2 lg:col-span-3 lg:flex-row lg:items-center" : ""
                }`}
              >
                <div className="space-y-[10px]">
                  <div className="inline-flex h-[36px] w-[36px] items-center justify-center rounded-full bg-[var(--surface)] text-[var(--accent)]">
                    <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-[24px] font-normal text-[var(--ink)] leading-tight">
                    {item.title}
                  </h3>
                  <p className="text-[14px] sm:text-[15px] text-[var(--ink-muted)] leading-relaxed max-w-[54ch]">
                    {item.detail}
                  </p>
                </div>

                <p className="font-mono text-[12px] text-[var(--ink)] bg-[var(--surface-soft)] border border-[var(--border)] px-[12px] py-[8px] rounded-md tabular-nums shrink-0">
                  {item.preview}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
