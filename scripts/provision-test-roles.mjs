#!/usr/bin/env node
/**
 * Controlled provisioning script for isolated test/preview accounts and memberships.
 * Reads credentials strictly from environment variables — NEVER hard-coded in source.
 *
 * Provisions two isolated fictional cafés:
 *   Café A: Owner A (owner) + Staff A (staff)
 *   Café B: Owner B (owner) + Staff B (staff)
 *
 * Required env vars:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *   PROVISION_OWNER_A_EMAIL, PROVISION_OWNER_A_PASSWORD
 *   PROVISION_STAFF_A_EMAIL, PROVISION_STAFF_A_PASSWORD
 *   PROVISION_OWNER_B_EMAIL, PROVISION_OWNER_B_PASSWORD
 *   PROVISION_STAFF_B_EMAIL, PROVISION_STAFF_B_PASSWORD
 */

import { createClient } from "@supabase/supabase-js";

const required = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "SUPABASE_SERVICE_ROLE_KEY",
  "PROVISION_OWNER_A_EMAIL",
  "PROVISION_OWNER_A_PASSWORD",
  "PROVISION_STAFF_A_EMAIL",
  "PROVISION_STAFF_A_PASSWORD",
  "PROVISION_OWNER_B_EMAIL",
  "PROVISION_OWNER_B_PASSWORD",
  "PROVISION_STAFF_B_EMAIL",
  "PROVISION_STAFF_B_PASSWORD",
];

const missing = required.filter((k) => !process.env[k]?.trim());
if (missing.length > 0) {
  console.error("Missing required environment variables:", missing.join(", "));
  process.exit(1);
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL.trim(),
  process.env.SUPABASE_SERVICE_ROLE_KEY.trim(),
  { auth: { persistSession: false, autoRefreshToken: false } }
);

async function ensureUser(email, password) {
  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });
  if (listErr) throw listErr;
  const existing = listData.users.find(
    (u) => u.email?.toLowerCase() === email.toLowerCase()
  );
  if (existing) return existing;

  const { data: created, error: createErr } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (createErr) throw createErr;
  return created.user;
}

async function ensureOutlet({ name, location, quietPeriod, creationKey, ownerId }) {
  const { data: existing, error: getErr } = await supabase
    .from("outlets")
    .select("*")
    .eq("creation_key", creationKey)
    .maybeSingle();
  if (getErr) throw getErr;
  if (existing) return existing;

  const { data: created, error: insErr } = await supabase
    .from("outlets")
    .insert({
      name,
      location,
      timezone: "Asia/Kolkata",
      quiet_period: quietPeriod,
      creation_key: creationKey,
      created_by: ownerId,
    })
    .select("*")
    .single();
  if (insErr) throw insErr;
  return created;
}

async function ensureMembership(outletId, userId, role) {
  const { error } = await supabase.from("outlet_members").upsert(
    { outlet_id: outletId, user_id: userId, role },
    { onConflict: "outlet_id,user_id" }
  );
  if (error) throw error;
}

const ownerA = await ensureUser(
  process.env.PROVISION_OWNER_A_EMAIL.trim(),
  process.env.PROVISION_OWNER_A_PASSWORD
);
const staffA = await ensureUser(
  process.env.PROVISION_STAFF_A_EMAIL.trim(),
  process.env.PROVISION_STAFF_A_PASSWORD
);
const ownerB = await ensureUser(
  process.env.PROVISION_OWNER_B_EMAIL.trim(),
  process.env.PROVISION_OWNER_B_PASSWORD
);
const staffB = await ensureUser(
  process.env.PROVISION_STAFF_B_EMAIL.trim(),
  process.env.PROVISION_STAFF_B_PASSWORD
);

const cafeA = await ensureOutlet({
  name: "Test Café A — Alkapuri Roast (Isolated)",
  location: "Alkapuri, Vadodara",
  quietPeriod: "Wednesday 2–5 pm",
  creationKey: "phase1-fixture-cafe-a",
  ownerId: ownerA.id,
});
await ensureMembership(cafeA.id, ownerA.id, "owner");
await ensureMembership(cafeA.id, staffA.id, "staff");

const cafeB = await ensureOutlet({
  name: "Test Café B — Racecourse Cup (Isolated)",
  location: "Racecourse Circle, Vadodara",
  quietPeriod: "Wednesday 3–6 pm",
  creationKey: "phase1-fixture-cafe-b",
  ownerId: ownerB.id,
});
await ensureMembership(cafeB.id, ownerB.id, "owner");
await ensureMembership(cafeB.id, staffB.id, "staff");

console.log("Provisioned isolated Phase 1 test cafés (no secrets logged):");
console.log({ cafeA: cafeA.id, cafeB: cafeB.id });
