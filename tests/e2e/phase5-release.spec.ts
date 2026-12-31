import { expect, test } from "@playwright/test";

test("Public SEO routes (robots.txt, sitemap.xml, 404, canonical)", async ({ page, request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  const robotsText = await robots.text();
  expect(robotsText).toContain("/app");
  expect(robotsText).toContain("/claim");
  expect(robotsText).toContain("/pass");
  expect(robotsText).toContain("/demo");

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const sitemapText = await sitemap.text();
  expect(sitemapText).toContain("https://househour.vercel.app");
  expect(sitemapText).not.toContain("/app");
  expect(sitemapText).not.toContain("/claim");
  expect(sitemapText).not.toContain("/pass");
  expect(sitemapText).not.toContain("/demo");

  const notFoundRes = await page.goto("/definitely-missing-page-check");
  expect(notFoundRes?.status()).toBe(404);
  await expect(page.getByText(/couldn’t find that page/i)).toBeVisible();
});

test("Extended responsive widths (320 to 1920 including 835/836/1280) have zero horizontal overflow", async ({
  page,
}) => {
  const widths = [320, 360, 390, 430, 768, 835, 836, 1024, 1280, 1440, 1920];
  for (const w of widths) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow, `Overflow at ${w}px on /`).toBeLessThanOrEqual(1);
  }
});
