import { brandConfig } from "@/lib/brand";

/**
 * Displays Bhumik's uploaded single-line HouseHour wordmark with both clock letters.
 * Never splits across lines. Supports "dark" (forest green on ivory) and "light" (ivory on deep forest).
 */
export function BrandLogo({
  className = "h-[20px] sm:h-[24px] w-auto",
  tone = "dark",
}: {
  className?: string;
  tone?: "dark" | "light";
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/househour-logo.png"
      alt={brandConfig.name}
      width={1421}
      height={204}
      className={`${className} block shrink-0 object-contain select-none ${
        tone === "light" ? "brightness-0 invert opacity-95" : ""
      }`}
    />
  );
}
