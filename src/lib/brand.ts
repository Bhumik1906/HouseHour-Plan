export const brandConfig = {
  name: (process.env.NEXT_PUBLIC_BRAND_NAME?.trim() || "HouseHour") as string,
  tagline: "Give guests a reason to come back on Wednesday.",
  city: "Vadodara",
  timezone: "Asia/Kolkata",
  environment: (process.env.NEXT_PUBLIC_APP_ENV?.trim() || "local") as
    | "local"
    | "test"
    | "preview"
    | "production",
  isPreview:
    process.env.NEXT_PUBLIC_APP_ENV === "preview" ||
    process.env.VERCEL_ENV === "preview",
  releaseVersion: "v0.1.0",
} as const;
