import { z } from "zod";

export const COMMON_TIMEZONES = [
  "Asia/Kolkata",
  "Asia/Dubai",
  "Asia/Singapore",
  "Europe/London",
  "UTC",
] as const;

export const outletSetupSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter your café name (at least 2 characters).")
    .max(120, "Keep the café name under 120 characters."),
  location: z
    .string()
    .trim()
    .min(2, "Enter your neighbourhood or city.")
    .max(160, "Keep the neighbourhood or city under 160 characters."),
  timezone: z
    .string()
    .trim()
    .min(3, "Choose a valid IANA time zone.")
    .max(80)
    .default("Asia/Kolkata"),
  quietPeriod: z
    .string()
    .trim()
    .max(200, "Keep the quiet period note under 200 characters.")
    .optional()
    .default(""),
  creationKey: z
    .string()
    .trim()
    .min(8, "Missing idempotency key. Refresh and try again.")
    .max(128)
    .optional(),
});

export const outletUpdateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Enter your café name (at least 2 characters).")
    .max(120, "Keep the café name under 120 characters."),
  location: z
    .string()
    .trim()
    .min(2, "Enter your neighbourhood or city.")
    .max(160, "Keep the neighbourhood or city under 160 characters."),
  timezone: z
    .string()
    .trim()
    .min(3, "Choose a valid IANA time zone.")
    .max(80),
  quietPeriod: z
    .string()
    .trim()
    .max(200, "Keep the quiet period note under 200 characters.")
    .optional()
    .default(""),
});

export type OutletRecord = {
  id: string;
  name: string;
  location: string;
  timezone: string;
  quiet_period: string | null;
  created_at: string;
  updated_at: string;
};

export type OutletRole = "owner" | "staff";
