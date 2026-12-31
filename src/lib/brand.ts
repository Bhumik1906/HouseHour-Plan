export const CANONICAL_PRODUCTION_URL = "https://househour.vercel.app";

export const brandConfig = {
  name: (process.env.NEXT_PUBLIC_BRAND_NAME?.trim() || "HouseHour") as string,
  tagline: "Give guests a reason to return on Wednesday.",
  city: "Vadodara",
  timezone: "Asia/Kolkata",
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL?.trim() || CANONICAL_PRODUCTION_URL) as string,
  environment: (process.env.NEXT_PUBLIC_APP_ENV?.trim() || "local") as
    | "local"
    | "test"
    | "preview"
    | "production",
  isPreview:
    process.env.NEXT_PUBLIC_APP_ENV === "preview" ||
    process.env.VERCEL_ENV === "preview",
  releaseVersion: "v1.0.0",
} as const;
