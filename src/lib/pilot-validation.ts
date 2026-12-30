import { z } from "zod";
import type { PilotPlanChoice } from "./pricing";

export const PILOT_PLANS: readonly PilotPlanChoice[] = [
  "automate",
  "studio",
  "campaign_partner",
  "help_me_choose",
];

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const phoneAllowedRegex = /^[+\d\s()-]{8,20}$/;

export function normalizeContact(raw: string): {
  display: string;
  normalized: string;
  kind: "email" | "phone" | "invalid";
} {
  const trimmed = raw.trim().replace(/\s+/g, " ");
  if (emailRegex.test(trimmed)) {
    return {
      display: trimmed.toLowerCase(),
      normalized: trimmed.toLowerCase(),
      kind: "email",
    };
  }
  if (phoneAllowedRegex.test(trimmed)) {
    const digits = trimmed.replace(/\D/g, "");
    if (digits.length >= 10 && digits.length <= 13) {
      const normalized =
        digits.length === 10
          ? `+91${digits}`
          : digits.startsWith("91") && digits.length === 12
            ? `+${digits}`
            : `+${digits}`;
      return {
        display: trimmed,
        normalized,
        kind: "phone",
      };
    }
  }
  return { display: trimmed, normalized: "", kind: "invalid" };
}

export const pilotEnquirySchema = z.object({
  cafeName: z
    .string()
    .trim()
    .min(2, "Enter your café name (at least 2 characters).")
    .max(120, "Keep the café name under 120 characters."),
  contactMethod: z
    .string()
    .trim()
    .min(5, "Enter an email address or 10-digit phone/WhatsApp number.")
    .max(160, "Keep your contact details under 160 characters.")
    .superRefine((val, ctx) => {
      const result = normalizeContact(val);
      if (result.kind === "invalid") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            "Enter a valid email address or phone/WhatsApp number (10–13 digits).",
        });
      }
    }),
  plan: z.enum(["automate", "studio", "campaign_partner", "help_me_choose"]),
  quietPeriod: z
    .string()
    .trim()
    .max(200, "Keep the quiet period note under 200 characters.")
    .optional()
    .default(""),
  idempotencyKey: z
    .string()
    .trim()
    .min(8, "Missing submission key. Please retry.")
    .max(128),
  website: z.string().max(200).optional().default(""), // honeypot field
});

export type PilotEnquiryInput = z.infer<typeof pilotEnquirySchema>;

export interface NormalizedPilotEnquiry {
  idempotencyKey: string;
  cafeName: string;
  contactMethod: string;
  contactNormalized: string;
  plan: PilotPlanChoice;
  quietPeriod: string | null;
}

export function normalizePilotEnquiry(
  input: PilotEnquiryInput
): NormalizedPilotEnquiry {
  const contact = normalizeContact(input.contactMethod);
  const quiet = input.quietPeriod?.trim() || "";
  return {
    idempotencyKey: input.idempotencyKey.trim(),
    cafeName: input.cafeName.trim().replace(/\s+/g, " "),
    contactMethod: contact.display,
    contactNormalized: contact.normalized,
    plan: input.plan,
    quietPeriod: quiet.length > 0 ? quiet : null,
  };
}
