/**
 * Generates a copyable/printable editorial brief from one campaign version.
 *
 * SECURITY & PRIVACY GUARANTEES:
 * - Strictly EXCLUDES private financial assumptions, unit costs, caps, margins,
 *   contribution numbers, customer details, and credentials.
 * - Stamps drafts unmistakably with "Draft — do not publish".
 * - Flags unpublished assets for review whenever a campaign is paused or replaced.
 */

import { formatIstDate, formatWindowRangeIst } from "./schedule";

export interface EditorBriefInput {
  outletName: string;
  campaignName: string;
  campaignStatus: "draft" | "approved" | "paused" | "exhausted" | "closed";
  versionNumber: number;
  versionState: "draft" | "approved" | "superseded";
  approvedAt: string | null;
  qualifyingPurchase: string;
  rewardItem: string;
  guestTerms: string;
  periodStartDate: string;
  periodEndDate: string;
  startTimeLocal: string;
  endTimeLocal: string;
  activeDates: string[];
  comparisonDates: string[];
  replacedByNewerVersion?: boolean;
}

export interface EditorBriefOutput {
  headlineBanner: string;
  isDraft: boolean;
  requiresReview: boolean;
  issuanceNotice: string;
  markdownText: string;
}

export function generateEditorBrief(input: EditorBriefInput): EditorBriefOutput {
  const isDraft = input.versionState === "draft";
  const isPaused = input.campaignStatus === "paused";
  const isSuperseded = input.versionState === "superseded" || !!input.replacedByNewerVersion;
  const requiresReview = isPaused || isSuperseded;

  const headlineBanner = isDraft
    ? "DRAFT — DO NOT PUBLISH"
    : isPaused
      ? "PAUSED — FLAG UNPUBLISHED ASSETS FOR REVIEW"
      : isSuperseded
        ? "SUPERSEDED VERSION — REFERENCE ONLY (REVIEW UNPUBLISHED ASSETS)"
        : "APPROVED TERMS — READY FOR EDITING HANDOFF";

  const issuanceNotice =
    "Guest issuance is not live in Phase 2. Approval authorises these terms for future issuance only — do not promise live pass claims until Bhumik activates issuance.";

  const windowRange = formatWindowRangeIst(input.startTimeLocal, input.endTimeLocal);
  const activeLines =
    input.activeDates.length > 0
      ? input.activeDates.map((d) => `- ${formatIstDate(d)} (${d}) — ${windowRange}`).join("\n")
      : "- None selected yet";
  const comparisonLines =
    input.comparisonDates.length > 0
      ? input.comparisonDates
          .map((d) => `- ${formatIstDate(d)} (${d}) — NO OFFER VALID (comparison week)`)
          .join("\n")
      : "- None scheduled";

  const approvedStamp =
    input.approvedAt && !isDraft
      ? `${new Date(input.approvedAt).toISOString()} (server timestamp)`
      : "Not approved yet";

  const markdownText = [
    `# HouseHour Four-Reel Editor Brief`,
    ``,
    `**STATUS:** ${headlineBanner}`,
    `**Café:** ${input.outletName}`,
    `**Offer:** ${input.campaignName} (Version v${input.versionNumber})`,
    `**Approval timestamp:** ${approvedStamp}`,
    ``,
    `> ${issuanceNotice}`,
    ``,
    `## Exact On-Screen Terms (must match word for word)`,
    `- **Qualifying return purchase:** ${input.qualifyingPurchase}`,
    `- **Reward:** ${input.rewardItem}`,
    `- **Valid local hours:** ${windowRange}`,
    `- **Funded period:** ${input.periodStartDate} to ${input.periodEndDate} (Asia/Kolkata, 30 days inclusive)`,
    `- **Expiry rule:** Each pass expires at the end time above (exclusive) on the exact approved return date.`,
    `- **Earn today vs return later:** Guests earn a return pass only after paying on an earlier visit. Watching a Reel never earns an immediate free item.`,
    input.guestTerms.trim() ? `- **Additional guest terms:** ${input.guestTerms.trim()}` : null,
    ``,
    `## Eligible Active Dates`,
    activeLines,
    ``,
    `## Comparison Dates (do NOT promote offer on these dates)`,
    comparisonLines,
    ``,
    `## Reel Assignments & Workflow`,
    `- **Editor A — Reel 1:** Introduce the qualifying drinks and quiet-day invitation.`,
    `- **Editor B — Reel 2:** Show how a paying guest saves the pass (no account or phone number needed).`,
    `- **Editor A — Reel 3:** Show the reward item paired strictly WITH the qualifying return purchase.`,
    `- **Editor B — Reel 4:** Remind pass holders of the exact approved return date and 2–5 pm IST window.`,
    `- **Revisions:** Up to two consolidated revision rounds per Reel.`,
    `- **Review & publishing:** Bhumik reviews every cut against these terms. The café supplies usable footage and approves and publishes each Reel from its own account.`,
    ``,
    `## Change Control`,
    `If any term, date, time window or reward changes, pause export immediately and request reapproval from Bhumik and the café owner.`,
    ``,
    `_Private financial assumptions, unit costs, budgets, margins, customer data and credentials are intentionally excluded from this brief._`,
  ]
    .filter((line) => line !== null)
    .join("\n");

  return {
    headlineBanner,
    isDraft,
    requiresReview,
    issuanceNotice,
    markdownText,
  };
}
