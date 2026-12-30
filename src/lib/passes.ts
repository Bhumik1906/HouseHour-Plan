import crypto from "node:crypto";

/**
 * Cryptographic token generation, hashing, and safe manual fallback codes.
 * Raw tokens/codes are ONLY sent to the authorised browser/QR; the database
 * stores SHA-256 hashes exclusively.
 */

const MANUAL_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // avoids 0/O/1/I ambiguity

export function hashSecret(raw: string): string {
  return crypto.createHash("sha256").update(raw.trim().toUpperCase(), "utf8").digest("hex");
}

export function hashToken(raw: string): string {
  return crypto.createHash("sha256").update(raw.trim(), "utf8").digest("hex");
}

export function generateOpaqueToken(bytes = 24): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

/** Generate a readable 6-character manual code (e.g. "K7M-4PX"). */
export function generateManualCode(prefix = ""): string {
  const buf = crypto.randomBytes(6);
  let raw = "";
  for (let i = 0; i < 6; i++) {
    raw += MANUAL_ALPHABET[buf[i]! % MANUAL_ALPHABET.length];
  }
  const formatted = `${raw.slice(0, 3)}-${raw.slice(3, 6)}`;
  return prefix ? `${prefix}-${formatted}` : formatted;
}

export function normalizeManualCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, "");
}

/** Derive plain human status for a saved guest pass using server IST time. */
export function computeGuestPassStatus(
  pass: {
    status: "active" | "used" | "expired" | "corrected";
    return_date: string;
    start_time_local: string;
    end_time_local: string;
  },
  serverNow: Date
): {
  code: "opens_later" | "valid_now" | "used" | "expired" | "corrected";
  label: string;
} {
  if (pass.status === "used") return { code: "used", label: "Used" };
  if (pass.status === "corrected") return { code: "corrected", label: "Closed (corrected)" };
  if (pass.status === "expired") return { code: "expired", label: "Expired" };

  const startMs = new Date(`${pass.return_date}T${pass.start_time_local}:00+05:30`).getTime();
  const endMs = new Date(`${pass.return_date}T${pass.end_time_local}:00+05:30`).getTime();
  const nowMs = serverNow.getTime();

  if (nowMs >= endMs) return { code: "expired", label: "Expired" };
  if (nowMs >= startMs && nowMs < endMs) return { code: "valid_now", label: "Valid now" };

  const [y, m, d] = pass.return_date.split("-").map(Number) as [number, number, number];
  const weekday = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
  }).format(new Date(Date.UTC(y, m - 1, d, 12, 0, 0)));

  return { code: "opens_later", label: `Opens ${weekday}` };
}
