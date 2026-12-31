#!/usr/bin/env node
/**
 * Deterministic local / operator CLI runner for weekly HouseHour owner reports.
 * Requires server-only SUPABASE_SERVICE_ROLE_KEY in environment — never browser-exposed.
 *
 * Usage:
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/run-weekly-reports.mjs
 *   Optional catch-up week (Monday YYYY-MM-DD): --week 2027-01-11
 */

const baseUrl = process.env.REPORT_API_BASE_URL?.trim();
const secret = process.env.REPORTS_JOB_SECRET?.trim();
const weekIdx = process.argv.indexOf("--week");
const week = weekIdx !== -1 ? process.argv[weekIdx + 1] : null;

if (baseUrl && secret) {
  const res = await fetch(`${baseUrl.replace(/\/$/, "")}/api/internal/run-reports`, {
    method: "POST",
    headers: {
      "x-reports-job-secret": secret,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(week ? { week } : {}),
  });
  const text = await res.text();
  console.log(`Status ${res.status}: ${text}`);
  process.exit(res.ok ? 0 : 1);
} else {
  console.log(
    "Set REPORT_API_BASE_URL and REPORTS_JOB_SECRET to trigger /api/internal/run-reports safely. " +
      "No secret values are stored in this repository."
  );
  process.exit(1);
}
