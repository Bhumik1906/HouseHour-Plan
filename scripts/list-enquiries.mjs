#!/usr/bin/env node
/**
 * Private admin-only CLI script for Bhumik to retrieve pilot enquiries.
 * Never exposed via a public web route. Requires SUPABASE_SERVICE_ROLE_KEY in env.
 *
 * Usage:
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/list-enquiries.mjs
 *   Optional filter: --env preview | local | test | production
 */

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!url || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment."
  );
  process.exit(1);
}

const envFlagIdx = process.argv.indexOf("--env");
const envFilter = envFlagIdx !== -1 ? process.argv[envFlagIdx + 1] : null;
const limitFlagIdx = process.argv.indexOf("--limit");
const limit =
  limitFlagIdx !== -1 ? Math.min(200, Math.max(1, Number(process.argv[limitFlagIdx + 1]) || 50)) : 50;

const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

let query = supabase
  .from("pilot_enquiries")
  .select("id, created_at, cafe_name, contact_method, plan, quiet_period, environment, is_synthetic, status")
  .order("created_at", { ascending: false })
  .limit(limit);

if (envFilter) {
  query = query.eq("environment", envFilter);
}

const { data, error } = await query;

if (error) {
  console.error("Failed to fetch pilot enquiries:", error.message);
  process.exit(1);
}

if (!data || data.length === 0) {
  console.log("No enquiries found.");
  process.exit(0);
}

console.table(
  data.map((row) => ({
    ref: row.id.slice(0, 8).toUpperCase(),
    created_at: row.created_at,
    cafe_name: row.cafe_name,
    contact: row.contact_method,
    plan: row.plan,
    quiet_period: row.quiet_period ?? "-",
    env: row.environment,
    synthetic: row.is_synthetic,
    status: row.status,
  }))
);
