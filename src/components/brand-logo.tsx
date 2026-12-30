import { brandConfig } from "@/lib/brand";

/**
 * Displays Bhumik's uploaded HouseHour wordmark (cropped transparent PNG,
 * deep forest green with two clocks inside the o's).
 */
export function BrandLogo({ className = "h-[24px] sm:h-[26px] w-auto" }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/househour-logo.png"
      alt={brandConfig.name}
      width={1421}
      height={204}
      className={`${className} block object-contain select-none`}
    />
  );
}
