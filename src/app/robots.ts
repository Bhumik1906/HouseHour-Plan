import type { MetadataRoute } from "next";
import { brandConfig } from "@/lib/brand";

export default function robots(): MetadataRoute.Robots {
  if (brandConfig.isPreview) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/pilot"],
      disallow: [
        "/app",
        "/api",
        "/auth",
        "/claim",
        "/pass",
        "/demo",
        "/sign-in",
        "/forgot-password",
        "/update-password",
      ],
    },
    sitemap: "https://househour.vercel.app/sitemap.xml",
  };
}
