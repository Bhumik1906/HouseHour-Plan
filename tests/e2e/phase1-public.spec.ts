import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const evidenceDir = path.resolve(process.cwd(), "artifacts/see-you-wednesday");
fs.mkdirSync(evidenceDir, { recursive: true });

test("See You Wednesday hero, opening intro, five defect regressions, story & pricing", async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  // 1. Fresh cold-session desktop load at 1440x900 — verify intro plays & settles
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/", { waitUntil: "domcontentloaded" });

  // Intro must appear automatically on fresh visit
  const intro = page.getByTestId("opening-intro");
  await expect(intro).toBeVisible({ timeout: 2500 });
  // Wait for intro to settle cleanly (< 1.6s)
  await expect(intro).toHaveCount(0, { timeout: 2000 });
  await expect(page.locator("html")).toHaveAttribute("data-hh-intro", "done");

  // Reload MUST NOT replay intro automatically
  await page.reload({ waitUntil: "networkidle" });
  await expect(page.locator("html")).toHaveAttribute("data-hh-intro", "skipped");
  await expect(page.getByTestId("opening-intro")).toHaveCount(0);

  // Hero visual & copy acceptance
  await expect(
    page.getByRole("heading", { name: /See you\s*Wednesday\./i })
  ).toBeVisible();
  await expect(
    page.getByText(/Give today’s guests a reason to come back when your café is quiet/i)
  ).toBeVisible();

  const heroPass = page.getByTestId("hero-pass-card").last();
  await expect(heroPass.getByText("Wednesday · 2–5 pm IST")).toBeVisible();
  await expect(heroPass.getByText(/Two cold coffees\./i)).toBeVisible();
  await expect(heroPass.getByText("Sample", { exact: true })).toBeVisible();

  // Logo loaded cleanly
  const logoLoaded = await page
    .locator('img[alt="HouseHour"]')
    .first()
    .evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
  expect(logoLoaded, "HouseHour logo failed to load").toBe(true);

  // Hero photo loaded cleanly
  const heroImgLoaded = await page
    .locator('picture img')
    .first()
    .evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0);
  expect(heroImgLoaded, "Hero photograph failed to load").toBe(true);

  // No old renderer controls
  await expect(page.getByRole("button", { name: /Particle view/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Porcelain view/i })).toHaveCount(0);

  await page.screenshot({
    path: path.join(evidenceDir, "hero-1440x900.png"),
    fullPage: false,
  });

  // Also capture 1363x936 & 1280x720 hero legibility checks
  await page.setViewportSize({ width: 1363, height: 936 });
  await page.waitForTimeout(150);
  await page.screenshot({
    path: path.join(evidenceDir, "hero-1363x936.png"),
    fullPage: false,
  });

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.waitForTimeout(150);
  await expect(
    page
      .getByRole("region", { name: /See you Wednesday/i })
      .getByRole("link", { name: "Try a Wednesday" })
  ).toBeInViewport();
  await page.screenshot({
    path: path.join(evidenceDir, "hero-1280x720.png"),
    fullPage: false,
  });

  // Pass "View terms" flips independently from "See pass"
  await page.setViewportSize({ width: 1440, height: 900 });
  await heroPass.getByRole("button", { name: "View terms" }).click();
  await expect(heroPass.getByText(/Return conditions/i)).toBeVisible();
  await heroPass.getByRole("button", { name: "Back to pass" }).click();
  await expect(heroPass.getByText(/Two cold coffees\./i)).toBeVisible();

  // DEFECT A: "See pass" MUST open Guest view (NOT Owner!)
  await heroPass.getByRole("link", { name: "See pass" }).click();
  const demo = page.locator("#interactive-demo");
  await expect(demo.getByRole("tab", { name: "Guest" })).toHaveAttribute("aria-selected", "true");
  await expect(demo.getByText("SAMPLE-ALKA")).toBeVisible();
  await expect(page).toHaveURL(/view=guest#interactive-demo/);

  // DEFECT D: Header primary CTA is Request a pilot; Hero & closing "Try a Wednesday" links use canonical /#interactive-demo
  const headerPilot = page.locator("header").getByRole("link", { name: "Request a pilot" });
  await expect(headerPilot).toHaveAttribute("href", "/pilot?plan=automate");
  const heroTry = page
    .getByRole("region", { name: /See you Wednesday/i })
    .getByRole("link", { name: "Try a Wednesday" });
  await expect(heroTry).toHaveAttribute("href", "/#interactive-demo");

  await demo.getByRole("tab", { name: "Owner" }).click();
  await expect(demo.getByRole("tab", { name: "Owner" })).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveURL(/view=owner/);

  // DEFECT C: Single home for ₹800, ₹300, ₹100 (NO duplicate totals!)
  await expect(demo.getByTestId("owner-spent")).toHaveText("₹800");
  await expect(demo.getByTestId("owner-reserved")).toHaveText("₹300");
  await expect(demo.getByTestId("owner-available")).toHaveText("₹100");
  await expect(demo.getByText("₹800 spent · ₹300 reserved · ₹100 available")).toHaveCount(0);
  await expect(demo.getByText("40 passes redeemed")).toBeVisible();
  await expect(demo.getByText(/5 more passes fit/)).toBeVisible();
  await expect(demo.getByTestId("demo-clock-heading")).toHaveText("Wednesday, 2:40 pm");

  await page.screenshot({
    path: path.join(evidenceDir, "demo-owner-1440x900.png"),
    fullPage: false,
  });

  // DEFECT E: Zero engineering commentary anywhere on page
  const bodyText = await page.locator("body").innerText();
  expect(bodyText).not.toMatch(/A separate walkthrough/i);
  expect(bodyText).not.toMatch(/Zero double deduction/i);

  // DEFECT B: Clock heading advances accurately across Monday -> Wednesday -> Confirmed -> Expired
  await demo.getByRole("button", { name: "Try another outcome" }).click();
  await demo.getByRole("button", { name: "Start from Monday" }).click();
  await expect(demo.getByTestId("demo-clock-heading")).toHaveText("Monday, 4:15 pm");
  await expect(demo.getByTestId("owner-spent")).toHaveText("₹500");
  await expect(demo.getByTestId("owner-reserved")).toHaveText("₹580");
  await expect(demo.getByTestId("owner-available")).toHaveText("₹120");

  await demo.getByRole("tab", { name: "Guest" }).click();
  await demo.getByRole("button", { name: "Save my pass" }).click();
  await expect(demo.getByTestId("demo-clock-heading")).toHaveText("Monday, 4:16 pm");

  await demo.getByRole("tab", { name: "Owner" }).click();
  await expect(demo.getByTestId("owner-reserved")).toHaveText("₹600");
  await expect(demo.getByTestId("owner-available")).toHaveText("₹100");

  // Skip to Wednesday -> scan -> confirm redemption
  await demo.getByRole("tab", { name: "Staff" }).click();
  await demo.getByRole("button", { name: "Skip to Wednesday" }).click();
  await expect(demo.getByTestId("demo-clock-heading")).toHaveText("Wednesday, 2:40 pm");
  await demo.getByRole("button", { name: "Scan return pass" }).click();
  await demo.getByRole("button", { name: /Confirm & serve brownie/i }).click();
  await expect(demo.getByRole("heading", { name: "Serve one mini brownie." })).toBeVisible();
  await expect(demo.getByTestId("demo-clock-heading")).toHaveText("Wednesday, 2:41 pm");

  // Guest pass when redeemed: code MUST be gone, replaced by Used receipt
  await demo.getByRole("tab", { name: "Guest" }).click();
  await expect(demo.getByText("Used receipt")).toBeVisible();
  await expect(demo.getByText("SAMPLE-ALKA")).toHaveCount(0);

  await page.screenshot({
    path: path.join(evidenceDir, "demo-guest-used-1440x900.png"),
    fullPage: false,
  });

  // Revisiting via "See pass" while redeemed MUST preserve Used state (not reset!)
  await heroPass.scrollIntoViewIfNeeded();
  await heroPass.getByRole("link", { name: "See pass" }).click();
  await expect(demo.getByText("Used receipt")).toBeVisible();
  await expect(demo.getByText("SAMPLE-ALKA")).toHaveCount(0);

  // Refresh restores selected role & scenario
  await page.reload({ waitUntil: "networkidle" });
  await expect(demo.getByRole("tab", { name: "Guest" })).toHaveAttribute("aria-selected", "true");
  await expect(demo.getByText("Used receipt")).toBeVisible();

  // Owner shows 41 redeemed, ₹820 / ₹280 / ₹100
  await demo.getByRole("tab", { name: "Owner" }).click();
  await expect(demo.getByText("41 passes redeemed")).toBeVisible();
  await expect(demo.getByTestId("owner-spent")).toHaveText("₹820");
  await expect(demo.getByTestId("owner-reserved")).toHaveText("₹280");
  await expect(demo.getByTestId("owner-available")).toHaveText("₹100");

  // Reset -> test expiry advances heading to 5:00 pm and frees ₹20
  await demo.getByRole("button", { name: "Reset" }).click();
  await demo.getByRole("tab", { name: "Staff" }).click();
  await demo.getByRole("button", { name: "Expire sample pass instead" }).click();
  await expect(demo.getByTestId("demo-clock-heading")).toHaveText("Wednesday, 5:00 pm");
  await demo.getByRole("tab", { name: "Guest" }).click();
  await expect(demo.getByText("Window closed")).toBeVisible();
  await expect(demo.getByText("SAMPLE-ALKA")).toHaveCount(0);
  await demo.getByRole("tab", { name: "Owner" }).click();
  await expect(demo.getByTestId("owner-reserved")).toHaveText("₹280");
  await expect(demo.getByTestId("owner-available")).toHaveText("₹120");
  await expect(demo.getByText("40 passes redeemed")).toBeVisible();

  // Story section checks at 1440x900 — verify SINGLE heading in DOM (duplicate resolved!) & tab jump
  const storyHeadingCount = await page.getByRole("heading", { name: "One pass, start to finish." }).count();
  expect(storyHeadingCount, "Story heading must appear only ONCE in the DOM").toBe(1);
  const story = page.locator("#how-it-works");
  await story.scrollIntoViewIfNeeded();
  await expect(story.getByRole("heading", { name: "One pass, start to finish." })).toBeVisible();
  await story.getByRole("tab", { name: "Monday, 4:15 pm" }).click();
  await page.waitForTimeout(550);
  await expect(story.getByText(/01 \/ 04/)).toBeVisible();
  await page.screenshot({
    path: path.join(evidenceDir, "story-scene1-1440x900.png"),
    fullPage: false,
  });
  await story.getByRole("tab", { name: "At the counter" }).click();
  await page.waitForTimeout(550);
  await expect(story.getByText(/03 \/ 04/)).toBeVisible();
  await page.screenshot({
    path: path.join(evidenceDir, "story-scene3-1440x900.png"),
    fullPage: false,
  });

  // Product benefits section
  const product = page.locator("#product");
  await product.scrollIntoViewIfNeeded();
  await expect(product.getByText("Owner-approved reward limits")).toBeVisible();
  await expect(product.getByText("Weekly matched-window reports")).toBeVisible();

  // Interactive ROI calculator updates immediately
  const calc = page.locator("#calculator");
  await calc.scrollIntoViewIfNeeded();
  await expect(calc.getByTestId("calc-total-cost")).toHaveText("₹2,549");
  await expect(calc.getByTestId("calc-breakeven")).toHaveText("24 extra orders");
  await calc.getByRole("button", { name: "Campaign Partner (₹3,999)" }).click();
  await expect(calc.getByTestId("calc-total-cost")).toHaveText("₹5,049");
  await page.screenshot({
    path: path.join(evidenceDir, "calculator-1440x900.png"),
    fullPage: false,
  });

  // Solutions section (Studio / Campaign Partner integrated cleanly)
  const solutions = page.locator("#solutions");
  await solutions.scrollIntoViewIfNeeded();
  await expect(solutions.getByRole("heading", { name: /Studio editing, when you want it/i })).toBeVisible();

  // Pricing receipt check + all 3 transparent plans visible
  const pricing = page.locator("#pricing");
  await pricing.scrollIntoViewIfNeeded();
  await expect(pricing.getByText("₹2,299")).toBeVisible();
  await expect(pricing.getByText("₹2,549")).toBeVisible();
  await expect(pricing.getByText(/24 extra orders/)).toBeVisible();
  await expect(pricing.getByText("Automate").first()).toBeVisible();
  await expect(pricing.getByText("Studio").first()).toBeVisible();
  await expect(pricing.getByText("Campaign Partner").first()).toBeVisible();

  await page.screenshot({
    path: path.join(evidenceDir, "pricing-1440x900.png"),
    fullPage: false,
  });

  // Pilot plan preselection & chosen plan appears FIRST
  await pricing.getByRole("link", { name: "Request Automate" }).click();
  await expect(page).toHaveURL(/\/pilot\?plan=automate/);
  const firstRadio = page.locator('input[type="radio"][name="plan"]').first();
  await expect(firstRadio).toHaveValue("automate");
  await expect(firstRadio).toBeChecked();

  await page.goto("/pilot?plan=studio");
  const studioFirst = page.locator('input[type="radio"][name="plan"]').first();
  await expect(studioFirst).toHaveValue("studio");
  await expect(studioFirst).toBeChecked();

  // Forgot password & update password routes + protected owner pages redirect cleanly
  await page.goto("/forgot-password");
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await page.goto("/update-password");
  await expect(page.getByRole("heading", { name: "Set a new password" })).toBeVisible();
  await page.goto("/app/passes");
  await expect(page).toHaveURL(/\/sign-in/);
  await page.goto("/app/staff");
  await expect(page).toHaveURL(/\/sign-in/);

  // Direct /demo & protected /app redirect
  await page.goto("/demo");
  await expect(page.getByTestId("demo-clock-heading")).toBeVisible();
  await page.goto("/app");
  await expect(page).toHaveURL(/\/sign-in/);

  expect(consoleErrors).toEqual([]);
});

test("Replay intro, mid-animation skip, reduced motion & blocked JS fail-open", async ({
  browser,
}) => {
  // 1. Mid-animation click skips intro immediately without blocking
  const ctxSkip = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pageSkip = await ctxSkip.newPage();
  await pageSkip.goto("/", { waitUntil: "domcontentloaded" });
  await pageSkip.waitForTimeout(100);
  await pageSkip.mouse.click(400, 400);
  await expect(pageSkip.getByTestId("opening-intro")).toHaveCount(0);
  await ctxSkip.close();

  // 2. Replay intro from footer
  const ctxReplay = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pageReplay = await ctxReplay.newPage();
  await pageReplay.goto("/", { waitUntil: "networkidle" });
  await expect(pageReplay.getByTestId("opening-intro")).toHaveCount(0, { timeout: 2200 });
  // Also fix Replay scroll check: give scroll settle & replay check plenty of window
  const replayBtn = pageReplay.getByRole("button", { name: "Replay intro" });
  await replayBtn.scrollIntoViewIfNeeded();
  await replayBtn.click();
  await expect(pageReplay.getByTestId("opening-intro")).toBeVisible({ timeout: 2500 });
  await expect(pageReplay.getByTestId("opening-intro")).toHaveCount(0, { timeout: 2500 });
  await ctxReplay.close();

  // 3. Reduced motion skips intro and explains preference
  const ctxRM = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const pageRM = await ctxRM.newPage();
  await pageRM.goto("/", { waitUntil: "networkidle" });
  await expect(pageRM.getByTestId("opening-intro")).toHaveCount(0);
  await expect(pageRM.getByRole("button", { name: "Replay intro" })).toHaveCount(0);
  await expect(pageRM.getByText(/Opening animation skipped/i)).toBeVisible();
  await ctxRM.close();

  // 4. JS disabled renders complete usable hero immediately
  const ctxNoJs = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    javaScriptEnabled: false,
  });
  const pageNoJs = await ctxNoJs.newPage();
  await pageNoJs.goto("/", { waitUntil: "load" });
  await expect(pageNoJs.getByRole("heading", { name: /See you\s*Wednesday\./i })).toBeVisible();
  await expect(pageNoJs.getByTestId("opening-intro")).toHaveCount(0);
  await ctxNoJs.close();
});

test("Deterministic intro keyframes (0, 300, 650, 1100 ms) & cold-session mobile capture", async ({
  browser,
}) => {
  const frames: Array<{ phase: string; label: string }> = [
    { phase: "ring", label: "intro-frame-000ms-ring.png" },
    { phase: "sweep", label: "intro-frame-300ms-sweep.png" },
    { phase: "handoff", label: "intro-frame-650ms-handoff.png" },
    { phase: "settle", label: "intro-frame-1100ms-settle.png" },
  ];

  for (const frame of frames) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript((p) => {
      (window as Window & { __HH_INTRO_FROZEN_PHASE__?: string }).__HH_INTRO_FROZEN_PHASE__ = p;
    }, frame.phase);
    const pg = await ctx.newPage();
    await pg.goto("/", { waitUntil: "networkidle" });
    await pg.waitForTimeout(220);
    await pg.screenshot({
      path: path.join(evidenceDir, frame.label),
      fullPage: false,
    });
    await ctx.close();
  }

  // Mobile 390x844 clean first screen + full page
  const ctxMob = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const pgMob = await ctxMob.newPage();
  await pgMob.goto("/", { waitUntil: "networkidle" });
  await expect(pgMob.getByTestId("opening-intro")).toHaveCount(0, { timeout: 2200 });
  await pgMob.screenshot({
    path: path.join(evidenceDir, "hero-390x844.png"),
    fullPage: false,
  });
  await pgMob.screenshot({
    path: path.join(evidenceDir, "home-390x844-full.png"),
    fullPage: true,
  });
  const overflow = await pgMob.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(overflow).toBeLessThanOrEqual(1);
  await ctxMob.close();
});
