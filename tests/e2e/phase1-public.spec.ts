import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const evidenceDir = path.resolve(process.cwd(), "artifacts/v2-evidence");
fs.mkdirSync(evidenceDir, { recursive: true });

test("Premium V2 home, role-isolated inline demo, Reels removed, pricing preselection & auth guard", async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");

  // Exact V2 Hero copy
  await expect(page.getByText("For independent cafés", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Turn quiet hours\s*into\s*return visits\./i })
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Explore the demo" })).toBeVisible();
  await expect(page.getByRole("link", { name: "How it works" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Try HouseHour" })).toBeVisible();

  // Verify HouseHour uploaded logo loaded cleanly
  const logoLoaded = await page
    .locator('img[alt="HouseHour"]')
    .first()
    .evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
  expect(logoLoaded, "HouseHour logo failed to load").toBe(true);

  // Public Reels showcase must be removed
  await expect(page.getByText("Reel 1 · Editor A")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Studio storyboard" })).toHaveCount(0);

  // Capture desktop hero screenshot (default angle, SVG poster immediate)
  await page.screenshot({
    path: path.join(evidenceDir, "v2-hero-1440.png"),
    fullPage: false,
  });

  // Pause motion toggle sets html[data-motion="paused"]
  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "paused");
  await page.getByRole("button", { name: "Resume motion" }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-motion", "paused");

  // Inline Unified Demo opens directly on populated Owner view
  const demoSection = page.locator("#interactive-demo");
  await demoSection.scrollIntoViewIfNeeded();
  await expect(demoSection.getByText("Fictional example")).toBeVisible();
  await expect(demoSection.getByRole("heading", { name: "One pass. Three views." })).toBeVisible();
  await expect(demoSection.getByText("40 passes redeemed")).toBeVisible();
  await expect(demoSection.getByText("₹1,200")).toBeVisible();
  await expect(demoSection.getByText("₹800")).toBeVisible();
  await expect(demoSection.getByText("₹300")).toBeVisible();
  await expect(demoSection.getByText("₹100")).toBeVisible();
  await expect(demoSection.getByText(/Room for 5 more passes/)).toBeVisible();

  await page.screenshot({
    path: path.join(evidenceDir, "v2-demo-owner-1440.png"),
    fullPage: false,
  });

  // Switch to Guest → must NOT show Owner finances
  await demoSection.getByRole("tab", { name: "Guest" }).click();
  await expect(demoSection.getByText("SAMPLE-ALKA")).toBeVisible();
  await expect(demoSection.getByText("Reward budget cap")).toHaveCount(0);
  await page.screenshot({
    path: path.join(evidenceDir, "v2-demo-guest-1440.png"),
    fullPage: false,
  });

  // Switch to Staff → must NOT show Owner finances; scan → expire → Owner updates
  await demoSection.getByRole("tab", { name: "Staff" }).click();
  await expect(demoSection.getByText("Reward budget cap")).toHaveCount(0);
  await demoSection.getByRole("button", { name: "Scan return pass" }).click();
  await demoSection.getByRole("button", { name: "Expire sample pass instead" }).click();
  await expect(demoSection.getByRole("heading", { name: /Pass expired/i })).toBeVisible();

  // Duplicate scan rejected
  await demoSection.getByRole("button", { name: "Try scanning again" }).click();
  await expect(demoSection.getByText(/Expired pass rejected/i)).toBeVisible();

  // Switch back to Owner → reflects exact expired ledger (₹800 spent, ₹280 reserved, ₹120 available)
  await demoSection.getByRole("tab", { name: "Owner" }).click();
  await expect(demoSection.getByText("40 passes redeemed")).toBeVisible();
  await expect(demoSection.getByText("₹280")).toBeVisible();
  await expect(demoSection.getByText("₹120")).toBeVisible();

  // Reset & redeem path (41 redeemed, ₹820 spent, ₹280 reserved, ₹100 available)
  await demoSection.getByRole("button", { name: "Reset scenario" }).click();
  await demoSection.getByRole("tab", { name: "Staff" }).click();
  await demoSection.getByRole("button", { name: "Scan return pass" }).click();
  await demoSection.getByRole("button", { name: "Confirm redemption" }).click();
  await expect(demoSection.getByText(/Redeemed · Serve one mini brownie/i)).toBeVisible();
  await demoSection.getByRole("tab", { name: "Owner" }).click();
  await expect(demoSection.getByText("41 passes redeemed")).toBeVisible();
  await expect(demoSection.getByText("₹820")).toBeVisible();

  // Scenario settings café switch
  await demoSection.getByRole("button", { name: "Scenario settings" }).click();
  await demoSection.getByRole("button", { name: "Racecourse Cup & Crumb" }).click();
  await expect(demoSection.getByText(/Racecourse Cup & Crumb/).first()).toBeVisible();

  // Three-scene story navigation
  const story = page.locator("#how-it-works");
  await story.scrollIntoViewIfNeeded();
  await expect(story.getByRole("heading", { name: "Give them a reason to return." })).toBeVisible();
  await expect(story.getByText("Pick a quiet hour.")).toBeVisible();
  await expect(story.getByText("Offer a pass.")).toBeVisible();
  await expect(story.getByText("Welcome them back.")).toBeVisible();

  // Pricing Automate-first + preserved Studio / Campaign Partner links
  const pricing = page.locator("#pricing");
  await pricing.scrollIntoViewIfNeeded();
  await expect(pricing.getByText("₹1,499")).toBeVisible();
  await expect(pricing.getByText("₹2,500")).toBeVisible();
  await expect(pricing.getByText("₹3,999")).toBeVisible();

  await pricing.getByRole("link", { name: /Campaign Partner/ }).click();
  await expect(page).toHaveURL(/\/pilot\?plan=campaign_partner/);
  await expect(page.getByRole("radio", { name: /Campaign Partner/ })).toBeChecked();

  // Client validation rejects invalid input cleanly
  await page.getByRole("button", { name: "Send pilot request" }).click();
  await expect(page.getByText(/Enter your café name/)).toBeVisible();

  // Standalone /demo works without sign-in
  await page.goto("/demo");
  await expect(page.getByRole("heading", { name: "One pass. Three views." })).toBeVisible();

  // Protected /app redirects unauthenticated visitor to /sign-in
  await page.goto("/app");
  await expect(page).toHaveURL(/\/sign-in/);

  expect(consoleErrors).toEqual([]);
});

test("Responsive mobile captures (390x844) and zero horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.screenshot({
    path: path.join(evidenceDir, "v2-hero-390.png"),
    fullPage: false,
  });
  await page.screenshot({
    path: path.join(evidenceDir, "v2-home-390-full.png"),
    fullPage: true,
  });

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(overflow).toBeLessThanOrEqual(1);

  await page.goto("/demo");
  const demoOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(demoOverflow).toBeLessThanOrEqual(1);
});

test("Keyboard focus, reduced motion, and 200% zoom layout hold up", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 720, height: 450 });
  await page.goto("/");

  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Skip to main content" });
  await expect(skipLink).toBeFocused();

  const zoomOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(zoomOverflow, "200% zoom horizontal overflow").toBeLessThanOrEqual(1);
});
