import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const evidenceDir = path.resolve(process.cwd(), "artifacts/wednesday-return");
fs.mkdirSync(evidenceDir, { recursive: true });

test("Wednesday Return hero, fallback controls, demo isolation, real story motion & pilot receipt", async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  // 1363x936 desktop viewport per review brief
  await page.setViewportSize({ width: 1363, height: 936 });
  await page.goto("/");

  // Exact hero copy & handoff ticket peek
  await expect(
    page.getByRole("heading", { name: /Turn quiet hours\s*into\s*return visits\./i })
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Try a Wednesday" }).first()).toBeVisible();
  await expect(page.getByText("Wed 6 Jan · 2–5 pm IST").first()).toBeVisible();
  await expect(page.getByText("A mini brownie with two cold coffees")).toBeVisible();

  // Logo loaded cleanly
  const logoLoaded = await page
    .locator('img[alt="HouseHour"]')
    .first()
    .evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
  expect(logoLoaded, "HouseHour logo failed to load").toBe(true);

  // Reset hidden before interaction
  await expect(page.getByRole("button", { name: "Reset cup angle" })).toHaveCount(0);

  await page.screenshot({
    path: path.join(evidenceDir, "hero-1363x936.png"),
    fullPage: false,
  });

  // Pause motion icon toggles data-motion="paused"
  await page.getByRole("button", { name: "Pause motion" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "paused");
  await page.getByRole("button", { name: "Resume motion" }).click();
  await expect(page.locator("html")).not.toHaveAttribute("data-motion", "paused");

  // Toggle Particle view ↔ Porcelain view (works via WebGL OR Canvas 2D fallback — button NEVER disappears!)
  await page.getByRole("button", { name: "Particle view" }).click();
  await expect(page.getByRole("button", { name: "Porcelain view" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Reset cup angle" })).toBeVisible();
  await page.getByRole("button", { name: "Porcelain view" }).click();
  await expect(page.getByRole("button", { name: "Particle view" })).toBeVisible();

  // Inline demo opens directly on populated Owner view
  const demo = page.locator("#interactive-demo");
  await demo.scrollIntoViewIfNeeded();
  await expect(demo.getByRole("heading", { name: "Wednesday, 2:40 pm" })).toBeVisible();
  await expect(demo.getByText("40 passes redeemed")).toBeVisible();
  await expect(demo.getByText("₹800 spent")).toBeVisible();
  await expect(demo.getByText("₹300 reserved")).toBeVisible();
  await expect(demo.getByText("₹100 available")).toBeVisible();
  await expect(demo.getByText(/5 more passes fit/)).toBeVisible();

  await page.screenshot({
    path: path.join(evidenceDir, "demo-owner-1363x936.png"),
    fullPage: false,
  });

  // Staff view: ZERO owner ledger narration / cap
  await demo.getByRole("tab", { name: "Staff" }).click();
  await expect(demo.getByText("₹1,200 cap")).toHaveCount(0);
  await expect(demo.getByText(/₹20 moved from reserved to spent/)).toHaveCount(0);
  await demo.getByRole("button", { name: "Scan return pass" }).click();
  await expect(demo.getByRole("heading", { name: "Two cold coffees on this bill?" })).toBeVisible();
  await demo.getByRole("button", { name: /Confirm & serve brownie/i }).click();
  await expect(demo.getByRole("heading", { name: "Serve one mini brownie." })).toBeVisible();

  // Guest view when redeemed: sample code MUST be replaced completely by Used receipt
  await demo.getByRole("tab", { name: "Guest" }).click();
  await expect(demo.getByText("Used receipt")).toBeVisible();
  await expect(demo.getByText("SAMPLE-ALKA")).toHaveCount(0);
  await expect(demo.getByText("₹1,200 cap")).toHaveCount(0);
  await expect(demo.getByText(/₹20 moved from reserved to spent/)).toHaveCount(0);

  await page.screenshot({
    path: path.join(evidenceDir, "demo-guest-used-1363x936.png"),
    fullPage: false,
  });

  // Back to Owner: shows changed callout and 41 redeemed
  await demo.getByRole("button", { name: "See what changed (demo)" }).click();
  await expect(demo.getByText("41 passes redeemed")).toBeVisible();
  await expect(demo.getByText("₹820 spent")).toBeVisible();
  await expect(demo.getByText("₹280 reserved")).toBeVisible();
  await expect(demo.getByText("₹100 available")).toBeVisible();

  // Test expiry via Try another outcome disclosure
  await demo.getByRole("button", { name: "Try another outcome" }).click();
  await demo.getByRole("button", { name: "Reset scenario" }).click();
  await demo.getByRole("tab", { name: "Staff" }).click();
  await demo.getByRole("button", { name: "Scan return pass" }).click();
  await demo.getByRole("button", { name: "Expire sample pass instead" }).click();
  await demo.getByRole("tab", { name: "Guest" }).click();
  await expect(demo.getByText("Window closed")).toBeVisible();
  await expect(demo.getByText("SAMPLE-ALKA")).toHaveCount(0);
  await demo.getByRole("button", { name: "See what changed (demo)" }).click();
  await expect(demo.getByText("40 passes redeemed")).toBeVisible();
  await expect(demo.getByText("₹280 reserved")).toBeVisible();
  await expect(demo.getByText("₹120 available")).toBeVisible();

  // REAL scene movement in #how-it-works at 1363x936
  const story = page.locator("#how-it-works");
  await story.scrollIntoViewIfNeeded();
  const track = story.locator("[data-story-track]");
  const t0 = await track.evaluate((el) => el.getAttribute("style"));
  await story.getByRole("button", { name: "Next scene" }).click();
  await expect(story.getByText("02 / 03")).toBeVisible();
  const t1 = await track.evaluate((el) => el.getAttribute("style"));
  await story.getByRole("button", { name: "Next scene" }).click();
  await expect(story.getByText("03 / 03")).toBeVisible();
  const t2 = await track.evaluate((el) => el.getAttribute("style"));
  expect(t0).not.toBe(t1);
  expect(t1).not.toBe(t2);
  await story.getByRole("button", { name: "Previous scene" }).click();
  await story.getByRole("button", { name: "Previous scene" }).click();
  await expect(story.getByText("01 / 03")).toBeVisible();
  expect(await track.getAttribute("data-scene-index")).toBe("0");
  expect(await track.evaluate((el) => (el as HTMLElement).style.transform)).toMatch(/translateX\(-?0%\)/);

  await page.screenshot({
    path: path.join(evidenceDir, "story-1363x936.png"),
    fullPage: false,
  });

  // Offer receipt check + optional editing disclosure closed by default
  const pricing = page.locator("#pricing");
  await pricing.scrollIntoViewIfNeeded();
  await expect(pricing.getByRole("heading", { name: "One quiet afternoon a week." })).toBeVisible();
  await expect(pricing.getByText("₹2,299")).toBeVisible();
  await expect(pricing.getByText("No payment is taken when you enquire.")).toBeVisible();
  await expect(pricing.getByRole("link", { name: "Enquire about Studio →" })).toBeHidden();

  await pricing.getByRole("link", { name: "Request a pilot" }).click();
  await expect(page).toHaveURL(/\/pilot\?plan=automate/);
  const radios = page.locator('input[type="radio"][name="plan"]');
  await expect(radios.first()).toHaveValue("automate");
  await expect(radios.first()).toBeChecked();
  await expect(page.getByText("Which afternoon is usually quiet?")).toBeVisible();

  // Client validation rejects invalid input cleanly
  await page.getByRole("button", { name: "Send pilot request" }).click();
  await expect(page.getByText(/Enter your café name/)).toBeVisible();

  // Standalone /demo works without sign-in
  await page.goto("/demo");
  await expect(page.getByRole("heading", { name: "Wednesday, 2:40 pm" })).toBeVisible();

  // Protected /app redirects unauthenticated visitor to /sign-in
  await page.goto("/app");
  await expect(page).toHaveURL(/\/sign-in/);

  expect(consoleErrors).toEqual([]);
});

test("Responsive mobile capture (390x844) and zero horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.screenshot({
    path: path.join(evidenceDir, "hero-390x844.png"),
    fullPage: false,
  });
  await page.screenshot({
    path: path.join(evidenceDir, "home-390x844-full.png"),
    fullPage: true,
  });

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(overflow).toBeLessThanOrEqual(1);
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
