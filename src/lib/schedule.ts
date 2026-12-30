/**
 * Asia/Kolkata business calendar & return-window scheduler.
 *
 * CRITICAL INVARIANTS:
 * - Never derive café dates from the browser's local time zone.
 * - A funded period is exactly 30 local calendar days inclusive (startDate .. startDate + 29),
 *   ending just before midnight begins day 31 in Asia/Kolkata (+05:30, no DST).
 * - Start time is INCLUSIVE; end time is EXCLUSIVE (14:00:00 open, 16:59:59 open, 17:00:00 closed).
 * - A pass earned today points to a strictly later active date (never same-day, even Wednesday morning).
 */

export const BUSINESS_TIMEZONE = "Asia/Kolkata" as const;
const IST_OFFSET_MS = 330 * 60 * 1000; // UTC+05:30 fixed (India does not observe DST)
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01][0-9]|2[0-3]):([0-5][0-9])$/;

export const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export interface ScheduleInput {
  periodStartDate: string; // YYYY-MM-DD (inclusive day 1)
  periodEndDate: string; // YYYY-MM-DD (inclusive day 30)
  weekday: number; // 0 = Sun .. 6 = Sat (default 3 = Wednesday)
  startTimeLocal: string; // HH:MM inclusive (default "14:00")
  endTimeLocal: string; // HH:MM exclusive (default "17:00")
  activeDates: string[]; // YYYY-MM-DD[]
  comparisonDates: string[]; // YYYY-MM-DD[]
}

export interface ScheduleValidationResult {
  ok: boolean;
  errors: string[];
  hasFutureActiveDate: boolean;
  nextEligibleDate: string | null;
  periodEndExclusiveIst: string | null;
}

/** Validate calendar date YYYY-MM-DD strictly (rejects 2027-02-30 etc.). */
export function isValidIsoDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number) as [number, number, number];
  const utc = new Date(Date.UTC(y, m - 1, d));
  return (
    utc.getUTCFullYear() === y &&
    utc.getUTCMonth() === m - 1 &&
    utc.getUTCDate() === d
  );
}

/** Convert YYYY-MM-DD to epoch days (timezone-independent UTC midnight integer). */
function dateToEpochDay(isoDate: string): number {
  const [y, m, d] = isoDate.split("-").map(Number) as [number, number, number];
  return Math.floor(Date.UTC(y, m - 1, d) / MS_PER_DAY);
}

function epochDayToDate(day: number): string {
  const d = new Date(day * MS_PER_DAY);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${dd}`;
}

export function addCalendarDays(isoDate: string, days: number): string {
  if (!isValidIsoDate(isoDate)) {
    throw new Error(`Invalid ISO date: ${isoDate}`);
  }
  return epochDayToDate(dateToEpochDay(isoDate) + days);
}

export function getDayOfWeek(isoDate: string): number {
  const [y, m, d] = isoDate.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Compute day 30 inclusive end date from day 1 start date. */
export function compute30DayEndDate(startDate: string): string {
  return addCalendarDays(startDate, 29);
}

/** Compute day 31 00:00:00 IST exclusive boundary timestamp. */
export function periodEndExclusiveIso(startDate: string): string {
  const day31 = addCalendarDays(startDate, 30);
  return `${day31}T00:00:00+05:30`;
}

/** Get the Asia/Kolkata YYYY-MM-DD date and HH:MM:SS clock for any UTC Date instant. */
export function getIstParts(instant: Date): {
  isoDate: string;
  hours: number;
  minutes: number;
  seconds: number;
  secondsOfDay: number;
} {
  const shifted = new Date(instant.getTime() + IST_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, "0");
  const d = String(shifted.getUTCDate()).padStart(2, "0");
  const hours = shifted.getUTCHours();
  const minutes = shifted.getUTCMinutes();
  const seconds = shifted.getUTCSeconds();
  return {
    isoDate: `${y}-${m}-${d}`,
    hours,
    minutes,
    seconds,
    secondsOfDay: hours * 3600 + minutes * 60 + seconds,
  };
}

export function timeToSeconds(hhmm: string): number | null {
  const m = TIME_RE.exec(hhmm);
  if (!m) return null;
  return Number(m[1]) * 3600 + Number(m[2]) * 60;
}

/** List all matching weekday dates inside the 30-day inclusive period. */
export function listCandidateDatesInPeriod(
  startDate: string,
  weekday: number
): string[] {
  if (!isValidIsoDate(startDate) || weekday < 0 || weekday > 6) return [];
  const startDay = dateToEpochDay(startDate);
  const results: string[] = [];
  for (let i = 0; i < 30; i++) {
    const candidate = epochDayToDate(startDay + i);
    if (getDayOfWeek(candidate) === weekday) {
      results.push(candidate);
    }
  }
  return results;
}

/** Format an ISO date cleanly for Vadodara café owners (independent of browser TZ). */
export function formatIstDate(isoDate: string): string {
  if (!isValidIsoDate(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split("-").map(Number) as [number, number, number];
  const utc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: BUSINESS_TIMEZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(utc);
}

/** Format HH:MM into 12-hour IST label (e.g. "14:00" -> "2:00 pm"). */
export function formatTime12h(hhmm: string): string {
  const m = TIME_RE.exec(hhmm);
  if (!m) return hhmm;
  const h = Number(m[1]);
  const min = m[2]!;
  const suffix = h >= 12 ? "pm" : "am";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${min} ${suffix}`;
}

export function formatWindowRangeIst(startTime: string, endTime: string): string {
  return `${formatTime12h(startTime)} inclusive to ${formatTime12h(endTime)} exclusive IST`;
}

/**
 * Compute the next strictly future active return date for a pass earned at `serverNow`.
 * Even on Wednesday morning at 9:00 am IST, a newly earned pass MUST point to a later active date.
 */
export function getNextEligibleReturnDate(
  activeDates: readonly string[],
  serverNow: Date,
  periodStartDate: string,
  periodEndDate: string
): string | null {
  const todayIst = getIstParts(serverNow).isoDate;
  const validFuture = [...new Set(activeDates)]
    .filter(
      (d) =>
        isValidIsoDate(d) &&
        d > todayIst &&
        d >= periodStartDate &&
        d <= periodEndDate
    )
    .sort();
  return validFuture[0] ?? null;
}

/**
 * Check whether an EXISTING previously promised window is open right now at `serverNow`.
 * Start is inclusive (14:00:00 open); end is exclusive (16:59:59 open, 17:00:00 closed).
 * Never suggests using a currently open window for a same-day new pass.
 */
export function isExistingWindowOpenNow(
  schedule: {
    activeDates: readonly string[];
    comparisonDates: readonly string[];
    startTimeLocal: string;
    endTimeLocal: string;
  },
  serverNow: Date
): { open: boolean; dateIst: string; windowIst: string } {
  const nowIst = getIstParts(serverNow);
  const startSec = timeToSeconds(schedule.startTimeLocal);
  const endSec = timeToSeconds(schedule.endTimeLocal);
  const windowIst = formatWindowRangeIst(schedule.startTimeLocal, schedule.endTimeLocal);

  if (startSec === null || endSec === null || startSec >= endSec) {
    return { open: false, dateIst: nowIst.isoDate, windowIst };
  }

  const isComparison = schedule.comparisonDates.includes(nowIst.isoDate);
  const isActive = schedule.activeDates.includes(nowIst.isoDate);
  const open =
    isActive &&
    !isComparison &&
    nowIst.secondsOfDay >= startSec &&
    nowIst.secondsOfDay < endSec;

  return { open, dateIst: nowIst.isoDate, windowIst };
}

/**
 * Validate a complete offer schedule against the trusted server clock.
 * Set `existingActiveDates` to preserve past historical dates without flagging them as newly chosen.
 */
export function validateOfferSchedule(
  input: ScheduleInput,
  serverNow: Date,
  options?: { existingActiveDates?: readonly string[]; requireFutureDate?: boolean }
): ScheduleValidationResult {
  const errors: string[] = [];
  const todayIst = getIstParts(serverNow).isoDate;
  const requireFuture = options?.requireFutureDate ?? true;
  const existingSet = new Set(options?.existingActiveDates ?? []);

  if (!isValidIsoDate(input.periodStartDate)) {
    errors.push("Enter a valid funding period start date.");
  }
  if (!isValidIsoDate(input.periodEndDate)) {
    errors.push("Enter a valid funding period end date.");
  }

  if (isValidIsoDate(input.periodStartDate) && isValidIsoDate(input.periodEndDate)) {
    const expectedEnd = compute30DayEndDate(input.periodStartDate);
    if (input.periodEndDate !== expectedEnd) {
      errors.push(
        `The funding period must be exactly 30 local calendar days (${input.periodStartDate} to ${expectedEnd}).`
      );
    }
  }

  const startSec = timeToSeconds(input.startTimeLocal);
  const endSec = timeToSeconds(input.endTimeLocal);
  if (startSec === null || endSec === null) {
    errors.push("Enter valid 24-hour local times (HH:MM).");
  } else if (startSec === endSec) {
    errors.push("Window start and end times cannot be identical (zero-length window).");
  } else if (startSec > endSec) {
    errors.push("Overnight or reversed windows are not supported. End time must be after start time.");
  }

  // Check duplicate active dates
  const activeSeen = new Set<string>();
  const activeDupes = new Set<string>();
  for (const d of input.activeDates) {
    if (!isValidIsoDate(d)) {
      errors.push(`Invalid active date: ${d}.`);
      continue;
    }
    if (activeSeen.has(d)) activeDupes.add(d);
    activeSeen.add(d);
  }
  if (activeDupes.size > 0) {
    errors.push(`Duplicate active date(s) selected: ${[...activeDupes].join(", ")}.`);
  }

  // Check duplicate comparison dates
  const compSeen = new Set<string>();
  const compDupes = new Set<string>();
  for (const d of input.comparisonDates) {
    if (!isValidIsoDate(d)) {
      errors.push(`Invalid comparison date: ${d}.`);
      continue;
    }
    if (compSeen.has(d)) compDupes.add(d);
    compSeen.add(d);
  }
  if (compDupes.size > 0) {
    errors.push(`Duplicate comparison date(s) selected: ${[...compDupes].join(", ")}.`);
  }

  // Check conflicts (same date marked both active and comparison)
  for (const d of activeSeen) {
    if (compSeen.has(d)) {
      errors.push(`Date ${d} cannot be both an active offer day and a comparison day.`);
    }
  }

  // Check period bounds & newly chosen past dates
  if (isValidIsoDate(input.periodStartDate) && isValidIsoDate(input.periodEndDate)) {
    for (const d of [...activeSeen, ...compSeen]) {
      if (d < input.periodStartDate || d > input.periodEndDate) {
        errors.push(`Date ${d} is outside the funded period (${input.periodStartDate} to ${input.periodEndDate}).`);
      }
    }
  }

  for (const d of activeSeen) {
    if (d < todayIst && !existingSet.has(d)) {
      errors.push(`Past date ${d} cannot be newly chosen for approval.`);
    }
    if (getDayOfWeek(d) !== input.weekday) {
      errors.push(
        `Date ${d} is a ${WEEKDAY_NAMES[getDayOfWeek(d)]}, not a ${WEEKDAY_NAMES[input.weekday]}.`
      );
    }
  }

  const nextEligibleDate =
    isValidIsoDate(input.periodStartDate) && isValidIsoDate(input.periodEndDate)
      ? getNextEligibleReturnDate(
          [...activeSeen].filter((d) => !compSeen.has(d)),
          serverNow,
          input.periodStartDate,
          input.periodEndDate
        )
      : null;

  const hasFutureActiveDate = nextEligibleDate !== null;
  if (requireFuture && !hasFutureActiveDate) {
    errors.push(
      "No future return date remains in this funded period. Add an eligible future date or choose a new period."
    );
  }

  return {
    ok: errors.length === 0,
    errors,
    hasFutureActiveDate,
    nextEligibleDate,
    periodEndExclusiveIst: isValidIsoDate(input.periodStartDate)
      ? periodEndExclusiveIso(input.periodStartDate)
      : null,
  };
}
