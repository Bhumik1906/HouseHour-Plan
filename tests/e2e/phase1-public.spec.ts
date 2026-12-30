import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const evidenceDir = path.resolve(process.cwd(), "artifacts/evidence");
fs.mkdirSync(evidenceDir, { recursive: true });

test("Public home, pricing preselection, demo walkthrough, and unauthenticated guard", async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  // Home
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Give guests a reason to return on Wednesday/i })
  ).toBeVisible();
  await expect(page.getByText("Automate").first()).toBeVisible();
  await expect(page.getByText("₹1,499").first()).toBeVisible();
  await expect(page.getByText("₹2,500").first()).toBeVisible();
  await expect(page.getByText("₹3,999").first()).toBeVisible();

  await page.screenshot({
    path: path.join(evidenceDir, "home-desktop-1440.png"),
    fullPage: true,
  });

  // Verify HouseHour uploaded logo actually loaded (naturalWidth > 0)
  const logoLoaded = await page
    .locator('img[alt="HouseHour"]')
    .first()
    .evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
  expect(logoLoaded, "HouseHour logo failed to load").toBe(true);

  // Pricing preselection → /pilot
  await page.getByRole("link", { name: "Enquire about Campaign Partner" }).click();
  await expect(page).toHaveURL(/\/pilot\?plan=campaign_partner/);
  await expect(page.getByRole("radio", { name: /Campaign Partner/ })).toBeChecked();

  // Client validation rejects invalid input cleanly
  await page.getByRole("button", { name: "Send pilot request" }).click();
  await expect(page.getByText(/Enter your café name/)).toBeVisible();

  // Wednesday demo: 2 cafés, 5 steps, simulated time, expired/used, restart
  await page.goto("/demo");
  await expect(page.getByText("Demo • fictional café")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Alkapuri Roast House" })).toBeVisible();

  // Switch café
  await page.getByRole("button", { name: "Racecourse Cup & Crumb" }).click();
  await expect(page.getByRole("heading", { name: "Racecourse Cup & Crumb" })).toBeVisible();

  // Walk through steps 1 → 5
  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("DEMO-RACE-WED")).toBeVisible();
  await expect(page.getByText(/Watching the Reel never earns/)).toBeVisible();

  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText(/Wednesday 6 January 2027/)).toBeVisible();
  await expect(page.getByText(/NO LIVE QR/)).toBeVisible();

  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("Mini brownie redeemed (simulated)")).toBeVisible();
  await page.getByRole("button", { name: "Sample: already used" }).click();
  await expect(page.getByText("Pass already used (simulated)")).toBeVisible();
  await page.getByRole("button", { name: "Sample: expired (5:10 pm)" }).click();
  await expect(page.getByText("Pass expired (simulated)")).toBeVisible();

  await page.getByRole("button", { name: "Next" }).click();
  await expect(page.getByText("₹1,200").first()).toBeVisible();
  await expect(page.getByText("₹1,180").first()).toBeVisible();
  await page.getByRole("button", { name: /After simulated claim/ }).click();
  await expect(page.getByText("₹20").first()).toBeVisible();

  await page.screenshot({
    path: path.join(evidenceDir, "demo-step5-desktop-1440.png"),
    fullPage: true,
  });

  // Restart returns to Step 1
  await page.getByRole("button", { name: "Restart demo" }).click();
  await expect(page.getByText(/Step 1 of 5/)).toBeVisible();

  // Protected /app redirects unauthenticated visitor to /sign-in
  await page.goto("/app");
  await expect(page).toHaveURL(/\/sign-in/);

  expect(consoleErrors).toEqual([]);
});

test("Responsive widths (360, 390, 768, 1440) have no horizontal overflow", async ({ page }) => {
  const widths = [
    { width: 360, height: 800, snap: "home-mobile-360.png" },
    { width: 390, height: 844, snap: "home-mobile-390.png" },
    { width: 768, height: 1024, snap: "home-tablet-768.png" },
    { width: 1440, height: 900, snap: null },
  ];

  for (const vp of widths) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth
    );
    expect(overflow, `Horizontal overflow at ${vp.width}px`).toBeLessThanOrEqual(1);
    if (vp.snap) {
      await page.screenshot({
        path: path.join(evidenceDir, vp.snap),
        fullPage: false,
      });
    }
  }

  // Mobile demo and pilot screenshots at 390px
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/demo");
  const demoOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(demoOverflow, "Demo horizontal overflow at 390px").toBeLessThanOrEqual(1);
  await page.screenshot({
    path: path.join(evidenceDir, "demo-mobile-390.png"),
    fullPage: true,
  });

  await page.goto("/pilot?plan=automate");
  await expect(page.getByRole("radio", { name: /^Automate/ })).toBeChecked();
  const pilotOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(pilotOverflow, "Pilot horizontal overflow at 390px").toBeLessThanOrEqual(1);
  await page.screenshot({
    path: path.join(evidenceDir, "pilot-mobile-390.png"),
    fullPage: true,
  });
});

test("Keyboard focus, reduced motion, and 200% zoom layout hold up", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 720, height: 450 }); // equivalent to 200% zoom on 1440x900
  await page.goto("/");

  // First Tab reaches skip link
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Skip to main content" });
  await expect(skipLink).toBeFocused();

  const zoomOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(zoomOverflow, "200% zoom horizontal overflow").toBeLessThanOrEqual(1);
});
