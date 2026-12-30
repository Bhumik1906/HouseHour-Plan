/**
 * Generates an RFC 5545 .ics calendar reminder for a saved guest return pass.
 *
 * SECURITY: NEVER include tokens, claim URLs, redemption codes, or personal data
 * in calendar events. Uses UTC converted cleanly from Asia/Kolkata (+05:30).
 */

function toIcsUtc(dateIso: string, hhmm: string): string {
  const dt = new Date(`${dateIso}T${hhmm}:00+05:30`);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  const h = String(dt.getUTCHours()).padStart(2, "0");
  const min = String(dt.getUTCMinutes()).padStart(2, "0");
  const s = String(dt.getUTCSeconds()).padStart(2, "0");
  return `${y}${m}${d}T${h}${min}${s}Z`;
}

function escapeIcsText(raw: string): string {
  return raw
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

export function buildReturnPassIcs(input: {
  cafeName: string;
  qualifyingPurchase: string;
  rewardItem: string;
  returnDate: string;
  startTimeLocal: string;
  endTimeLocal: string;
}): string {
  const dtStart = toIcsUtc(input.returnDate, input.startTimeLocal);
  const dtEnd = toIcsUtc(input.returnDate, input.endTimeLocal);
  const dtStamp = toIcsUtc("2027-01-01", "00:00");
  const summary = escapeIcsText(
    `${input.cafeName}: ${input.rewardItem} return window`
  );
  const description = escapeIcsText(
    `Return offer at ${input.cafeName}. Qualifying purchase: ${input.qualifyingPurchase}. Reward: ${input.rewardItem}. Window: ${input.startTimeLocal} inclusive to ${input.endTimeLocal} exclusive IST (Asia/Kolkata). Open your saved pass in the browser where you claimed it.`
  );

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//HouseHour//Return Pass Reminder//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:househour-${input.returnDate}-${dtStart}@househour.local`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${summary}`,
    `DESCRIPTION:${description}`,
    `LOCATION:${escapeIcsText(input.cafeName)}`,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
