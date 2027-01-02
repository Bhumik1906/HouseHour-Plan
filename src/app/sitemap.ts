import type { MetadataRoute } from "next";
import { CANONICAL_PRODUCTION_URL } from "@/lib/brand";

/**
 * Only public indexable marketing & pilot enquiry pages are listed.
 * Private, demo-only, authentication and capability routes are excluded intentionally.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: `${CANONICAL_PRODUCTION_URL}/`,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${CANONICAL_PRODUCTION_URL}/pilot`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${CANONICAL_PRODUCTION_URL}/privacy`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${CANONICAL_PRODUCTION_URL}/terms`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];
}
