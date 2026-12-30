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
      allow: "/",
      disallow: ["/app", "/api", "/auth"],
    },
  };
}
