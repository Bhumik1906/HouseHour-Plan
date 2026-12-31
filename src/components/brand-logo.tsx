import { brandConfig } from "@/lib/brand";

/**
 * Displays Bhumik's single-line HouseHour clock wordmark tinted cleanly
 * to the See You Wednesday palette:
 * - "light": warm paper (#F6F1E7) for photography / espresso surfaces
 * - "dark": deep espresso ink (#211B17) for warm paper surfaces
 */
export function BrandLogo({
  className = "h-[20px] sm:h-[22px] w-auto",
  tone = "dark",
  decorative = false,
}: {
  className?: string;
  tone?: "dark" | "light";
  decorative?: boolean;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/househour-logo.png"
      alt={decorative ? "" : brandConfig.name}
      aria-hidden={decorative || undefined}
      width={1421}
      height={204}
      className={`${className} block shrink-0 object-contain select-none`}
      style={
        tone === "light"
          ? { filter: "brightness(0) invert(0.95) sepia(0.08) saturate(0.45)" }
          : { filter: "brightness(0) saturate(0%) brightness(0.15) sepia(0.15)" }
      }
    />
  );
}
