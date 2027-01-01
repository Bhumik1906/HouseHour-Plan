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
    value: "campaign_partner",
    label: "Campaign Partner — ₹3,999 (₹1,499 Automate + ₹2,500 Studio)",
    pricePaise: CAMPAIGN_PARTNER_PRICE_PAISE,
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
    q: "Who pays for the brownie or reward budget?",
    a: "The café funds its own rewards at your actual unit cost inside the spending cap you approve before launch. Saving and redeeming a pass is always free for guests.",
  },
  {
    q: "Can a campaign overspend its approved limit?",
    a: "No. Every saved pass reserves its reward cost against your approved cap in an atomic server check using integer paise. If the remaining balance cannot cover a pass, new claims stop automatically.",
  },
  {
    q: "When is a return pass valid and how does expiry work?",
    a: "Each pass locks the approved offer terms, return date, and operating window in Asia/Kolkata (IST). Unused passes expire automatically when the window closes and return their reservation to available once.",
  },
  {
    q: "What are the redemption conditions?",
    a: "Guests must meet the qualifying purchase you set (for example, two paid cold coffees on one bill) inside the stated IST window. Staff confirm the qualifying order before serving the reward.",
  },
  {
    q: "Can a pass be scanned or redeemed twice?",
    a: "No. Confirmation moves a reservation from reserved to spent exactly once inside a concurrency-safe transaction. Repeated scans show Already used and replace the guest code with a closed receipt.",
  },
  {
    q: "Do guests need an app, login, or phone number?",
    a: "No. Passes save directly in the guest’s mobile browser using opaque tokens. Guests should be aware that clearing browser data or switching devices removes local access to that saved pass.",
  },
  {
    q: "How much work is this for counter staff?",
    a: "After payment, staff tap Issue pass and display a 90-second single-use code. When a guest returns, staff scan the QR or enter the short backup code and confirm the order once.",
  },
  {
    q: "How do owner and staff sign-in permissions work?",
    a: "Owner and staff accounts use managed authentication with role-based permissions and database row-level security. Staff can only use the counter desk; drafts, reports, pass logs, and budgets are owner-only.",
  },
  {
    q: "Does HouseHour integrate automatically with our POS?",
    a: "No. HouseHour does not claim automatic POS sync or guaranteed incremental sales. Staff confirm paid orders at the counter, and owners may enter aggregate bill counts for weekly comparisons.",
  },
  {
    q: "How do pricing, standalone Studio, and enquiries work?",
    a: "Automate is ₹1,499 per outlet for 30 days. Studio video editing is ₹2,500 standalone or paired with Automate as Campaign Partner (₹3,999). Exact creative scope is agreed during your enquiry, and no payment is taken when you enquire.",
  },
  {
    q: "What happens if we pause or cancel an offer?",
    a: "Pausing immediately blocks new invitations and unused claims while preserving already-saved passes for their original windows. Unredeemed reservations release automatically once those windows expire.",
  },
] as const;
