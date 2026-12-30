/**
 * Single source of truth for HouseHour proposed Phase 1 pricing.
 * All monetary amounts are stored as integer paise (INR * 100).
 * Proposed per outlet per 30 days.
 */

export type PlanSlug = "automate" | "studio" | "campaign_partner";
export type PilotPlanChoice = PlanSlug | "help_me_choose";

export interface PlanDefinition {
  slug: PlanSlug;
  name: string;
  pricePaise: number;
  billingCycle: string;
  summary: string;
  badge?: string;
  includes: readonly string[];
  note: string;
  breakdown?: readonly {
    label: string;
    pricePaise: number;
  }[];
  ctaLabel: string;
}

export const AUTOMATE_PRICE_PAISE = 149_900; // ₹1,499
export const STUDIO_PRICE_PAISE = 250_000; // ₹2,500
export const CAMPAIGN_PARTNER_PRICE_PAISE =
  AUTOMATE_PRICE_PAISE + STUDIO_PRICE_PAISE; // ₹3,999

export const PLANS: readonly PlanDefinition[] = [
  {
    slug: "automate",
    name: "Automate",
    pricePaise: AUTOMATE_PRICE_PAISE,
    billingCycle: "per outlet / 30 days",
    summary:
      "One recurring offer, staff setup, a reward budget, return passes and a weekly report. Your café provides its own promotional content.",
    includes: [
      "One recurring quiet-hour offer configured for your outlet",
      "Simple staff counter walkthrough and setup",
      "Agreed reward budget cap and expiry rules",
      "Guest return passes (free for guests to save)",
      "Weekly plain-language redemption summary",
    ],
    note: "Best if you already film and edit your own Reels.",
    ctaLabel: "Enquire about Automate",
  },
  {
    slug: "studio",
    name: "Studio",
    pricePaise: STUDIO_PRICE_PAISE,
    billingCycle: "per outlet / 30 days",
    summary:
      "Four edited vertical Reels from your raw café clips, with up to two consolidated revision rounds per Reel. Editing only.",
    includes: [
      "Four vertical Reels (9:16) edited from footage you supply",
      "Up to two consolidated revision rounds per Reel",
      "Accurate on-screen offer terms and date checks",
      "Delivered ready for you to post on your own account",
    ],
    note: "Editing only — no campaign software, filming, or auto-posting.",
    ctaLabel: "Enquire about Studio",
  },
  {
    slug: "campaign_partner",
    name: "Campaign Partner",
    pricePaise: CAMPAIGN_PARTNER_PRICE_PAISE,
    billingCycle: "per outlet / 30 days",
    summary:
      "The complete offer-and-content pilot pairing Automate and Studio. Owners may renew either service independently.",
    badge: "Flagship option",
    breakdown: [
      { label: "Automate fee (software & offer setup)", pricePaise: AUTOMATE_PRICE_PAISE },
      { label: "Studio fee (4 edited vertical Reels)", pricePaise: STUDIO_PRICE_PAISE },
    ],
    includes: [
      "Everything in Automate (₹1,499) plus everything in Studio (₹2,500)",
      "Shared brief so every Reel, pass and summary matches the same terms",
      "Bhumik reviews each edit against your approved offer before handoff",
      "Renew Automate and Studio together or independently after 30 days",
    ],
    note: "Proposed pilot fee. Rewards are funded separately by the café.",
    ctaLabel: "Enquire about Campaign Partner",
  },
] as const;

export const PILOT_PLAN_OPTIONS: readonly {
  value: PilotPlanChoice;
  label: string;
  pricePaise: number | null;
}[] = [
  {
    value: "campaign_partner",
    label: "Campaign Partner — ₹3,999 (₹1,499 Automate + ₹2,500 Studio)",
    pricePaise: CAMPAIGN_PARTNER_PRICE_PAISE,
  },
  {
    value: "automate",
    label: "Automate — ₹1,499",
    pricePaise: AUTOMATE_PRICE_PAISE,
  },
  {
    value: "studio",
    label: "Studio — ₹2,500",
    pricePaise: STUDIO_PRICE_PAISE,
  },
  {
    value: "help_me_choose",
    label: "Help me choose",
    pricePaise: null,
  },
] as const;

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrPaiseFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Formats integer paise into readable Indian Rupee formatting (e.g. 149900 -> "₹1,499"). */
export function formatPaiseToINR(paise: number): string {
  if (!Number.isInteger(paise)) {
    throw new Error(`Expected integer paise, received: ${paise}`);
  }
  const rupees = paise / 100;
  return paise % 100 === 0
    ? inrFormatter.format(rupees)
    : inrPaiseFormatter.format(rupees);
}

export function getPlanBySlug(slug: string | null | undefined): PlanDefinition | undefined {
  return PLANS.find((p) => p.slug === slug);
}

export function parsePilotPlan(value: string | null | undefined): PilotPlanChoice {
  if (
    value === "automate" ||
    value === "studio" ||
    value === "campaign_partner" ||
    value === "help_me_choose"
  ) {
    return value;
  }
  return "help_me_choose";
}

export const PRICING_FAQS = [
  {
    q: "Who films the footage?",
    a: "Your café shoots short phone clips during normal service using our simple shot list. HouseHour edits those clips into four vertical Reels — we do not send a film crew or take over your camera roll.",
  },
  {
    q: "Who posts the Reels?",
    a: "You approve the final edits and publish them from your own Instagram account. HouseHour never asks for your Instagram password and does not auto-post.",
  },
  {
    q: "How much effort does this take for counter staff?",
    a: "After a guest pays, staff show a return code so the guest can save the pass. When the guest returns in the agreed window, staff confirm the qualifying purchase before handing over the reward. No phone numbers or guest accounts are collected.",
  },
  {
    q: "Who pays for the free brownie or reward?",
    a: "The café funds rewards separately at your real unit cost, capped at the budget you set before launch. Pass use is always free for guests. Any future messaging expense would be disclosed before activation.",
  },
  {
    q: "What does the Wednesday demo actually measure?",
    a: "Nothing live. It is a clearly labelled simulation using fictional cafés and fixed January 2027 dates so you can walk through the flow before deciding. A recorded redemption in the planned software does not prove an extra sale or identify a unique customer.",
  },
] as const;
