import { brandConfig } from "@/lib/brand";

/**
 * Refined single-line typographic HouseHour wordmark.
 * Prioritises Instrument Serif letterforms with a subtle clay full-stop accent —
 * sharp at every scale from header and guest pass to loading curtain and footer.
 */
export function BrandLogo({
  className = "text-[22px] sm:text-[24px]",
  tone = "dark",
  decorative = false,
}: {
  className?: string;
  tone?: "dark" | "light";
  decorative?: boolean;
}) {
  const textColor = tone === "light" ? "text-[#F3F0E9]" : "text-[#252722]";
  const dotColor = tone === "light" ? "bg-[#C7967A]" : "bg-[#AA765B]";

  return (
    <span
      aria-hidden={decorative || undefined}
      className={`inline-flex items-baseline font-display leading-none tracking-[-0.025em] whitespace-nowrap select-none ${textColor} ${className}`}
    >
      {!decorative && <span className="sr-only">{brandConfig.name}</span>}
      <span aria-hidden="true">House</span>
      <span aria-hidden="true" className="italic">
        Hour
      </span>
      <span
        aria-hidden="true"
        className={`inline-block w-[0.18em] h-[0.18em] rounded-full ml-[0.08em] mb-[0.08em] shrink-0 ${dotColor}`}
      />
    </span>
  );
}
