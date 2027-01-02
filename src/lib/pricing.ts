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
      "A standalone, optional video-editing service. Your café supplies raw vertical clips; HouseHour edits them to an agreed creative brief.",
    includes: [
      "Editing from raw vertical clips your café supplies",
      "Work follows a creative brief agreed before editing begins",
      "Your café retains ownership of all original footage",
      "Exact deliverables and turnaround confirmed during enquiry",
    ],
    note: "Editing only — optional, standalone, and no software required.",
    ctaLabel: "Enquire about Studio",
  },
  {
    slug: "campaign_partner",
    name: "Campaign Partner",
    pricePaise: CAMPAIGN_PARTNER_PRICE_PAISE,
    billingCycle: "per outlet / 30 days",
    summary:
      "Combines Automate (₹1,499) and Studio (₹2,500) under one brief. Both services can be renewed independently after 30 days.",
    badge: "Combined option",
    breakdown: [
      { label: "Automate (software & offer setup)", pricePaise: AUTOMATE_PRICE_PAISE },
      { label: "Studio (optional video-editing service)", pricePaise: STUDIO_PRICE_PAISE },
    ],
    includes: [
      "Everything in Automate (₹1,499) plus Studio editing (₹2,500)",
      "Shared brief so edited clips match your approved offer terms",
      "Your café retains full ownership of its original footage",
      "Renew Automate and Studio independently after the initial period",
    ],
    note: "Exact deliverables and turnaround confirmed during enquiry. Café funds rewards separately.",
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
    a: "Owner and staff sign-in, password recovery, role-based access control, and database row-level security are built into the application and verified against PostgreSQL migrations in automated tests. Hosted live sign-in activates once an environment is connected to isolated Supabase credentials — check /sign-in for the current connection status.",
  },
  {
    q: "Does HouseHour integrate automatically with our POS?",
    a: "No. HouseHour does not claim automatic POS sync or guaranteed incremental sales. Staff confirm paid orders at the counter, and owners may enter aggregate bill counts for weekly comparisons.",
  },
  {
    q: "How do weekly reports distinguish recorded data from bill counts?",
    a: "Invitations issued, passes claimed, redemptions, expiries, and reward spending are recorded directly by HouseHour. Aggregate paid-bill counts may be entered manually by the owner for comparable windows. Reports never claim to prove causation or guaranteed incremental sales, and show an insufficient-data notice when comparison windows are missing.",
  },
  {
    q: "What is included in Studio editing?",
    a: "Studio (₹2,500 / outlet / 30 days) is an optional standalone video-editing service. Your café supplies raw vertical clips and retains full ownership of original footage. Exact deliverables and turnaround are confirmed during your enquiry against an agreed creative brief.",
  },
  {
    q: "What happens if we pause or cancel an offer?",
    a: "Pausing immediately blocks new invitations and unused claims while preserving already-saved passes for their original windows. Unredeemed reservations release automatically once those windows expire.",
  },
] as const;
