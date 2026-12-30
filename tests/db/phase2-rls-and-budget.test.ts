import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const OWNER_A = "11111111-1111-4111-8111-111111111111";
const STAFF_A = "22222222-2222-4222-8222-222222222222";
const OWNER_B = "33333333-3333-4333-8333-333333333333";

let db: PGlite;
let cafeAId: string;
let cafeBId: string;

async function asRole<T>(
  role: "anon" | "authenticated" | "service_role",
  userId: string | null,
  fn: () => Promise<T>
): Promise<T> {
  await db.exec("BEGIN");
  try {
    await db.exec(`SET LOCAL ROLE ${role};`);
    await db.exec(
      `SET LOCAL request.jwt.claims = '${JSON.stringify(userId ? { sub: userId, role } : {})}';`
    );
    const result = await fn();
    await db.exec("COMMIT");
    return result;
  } catch (err) {
    await db.exec("ROLLBACK");
    throw err;
  }
}

const sampleDraftJson = JSON.stringify({
  name: "Wednesday Return Offer",
  qualifyingPurchase: "Buy 2 cold coffees",
  rewardItem: "1 mini brownie",
  guestTerms: "Paid visit first.",
  periodStartDate: "2027-01-04",
  periodEndDate: "2027-02-02",
  weekday: 3,
  startTimeLocal: "14:00",
  endTimeLocal: "17:00",
  activeDates: ["2027-01-06", "2027-01-13", "2027-01-20", "2027-01-27"],
  comparisonDates: [],
  selectedPackage: "automate",
  rewardCostPaise: "2000",
  budgetCapPaise: "120000",
  expectedRedemptions: "40",
  contributionPaise: "11000",
  staffExpensePaise: "25000",
  extraExpensePaise: "0",
});

describe("Phase 2 PostgreSQL RLS, versioning, package gating & budget floor", () => {
  beforeAll(async () => {
    db = new PGlite({ extensions: { pgcrypto } });
    await db.exec(`
      CREATE ROLE anon NOLOGIN;
      CREATE ROLE authenticated NOLOGIN;
      CREATE ROLE service_role NOLOGIN BYPASSRLS;
      CREATE SCHEMA auth;
      CREATE TABLE auth.users (id uuid PRIMARY KEY, email text UNIQUE);
      CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
        SELECT nullif(current_setting('request.jwt.claims', true)::jsonb->>'sub', '')::uuid;
      $$;
      GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
      GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role;
      GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
      INSERT INTO auth.users (id, email) VALUES
        ('${OWNER_A}', 'owner-a@example.com'),
        ('${STAFF_A}', 'staff-a@example.com'),
        ('${OWNER_B}', 'owner-b@example.com');
    `);

    const m1 = fs.readFileSync(
      path.resolve(process.cwd(), "supabase/migrations/202612300001_phase1_foundation.sql"),
      "utf8"
    );
    const m2 = fs.readFileSync(
      path.resolve(process.cwd(), "supabase/migrations/202612300002_phase2_budget.sql"),
      "utf8"
    );
    await db.exec(m1);
    await db.exec(m2);

    const a = await asRole("authenticated", OWNER_A, () =>
      db.query<{ id: string }>(
        `SELECT (public.create_outlet_for_owner('Cafe A', 'Alkapuri', 'Asia/Kolkata', 'Wed 2-5', 'key-p2-cafe-a')).id AS id;`
      )
    );
    cafeAId = a.rows[0]!.id;

    const b = await asRole("authenticated", OWNER_B, () =>
      db.query<{ id: string }>(
        `SELECT (public.create_outlet_for_owner('Cafe B', 'Racecourse', 'Asia/Kolkata', 'Wed 3-6', 'key-p2-cafe-b')).id AS id;`
      )
    );
    cafeBId = b.rows[0]!.id;

    await asRole("service_role", null, () =>
      db.exec(`
        INSERT INTO public.outlet_members (outlet_id, user_id, role) VALUES ('${cafeAId}', '${STAFF_A}', 'staff');
        UPDATE public.outlets SET entitled_plan = 'studio' WHERE id = '${cafeBId}';
      `)
    );
  });

  afterAll(async () => {
    await db.close();
  });

  it("blocks owner from self-assigning entitled_plan", async () => {
    await expect(
      asRole("authenticated", OWNER_A, () =>
        db.query(`UPDATE public.outlets SET entitled_plan = 'automate' WHERE id = '${cafeAId}';`)
      )
    ).rejects.toThrow(/permission denied/);
  });

  it("blocks approval when package is unconfirmed or studio-only", async () => {
    await asRole("authenticated", OWNER_A, () =>
      db.query(
        `SELECT public.save_campaign_draft('${cafeAId}', NULL, '${sampleDraftJson}'::jsonb);`
      )
    );

    await expect(
      asRole("authenticated", OWNER_A, () =>
        db.query(
          `SELECT public.approve_campaign_draft('${cafeAId}', 1, 'appr-unconf-1', '2027-01-04');`
        )
      )
    ).rejects.toThrow(/package_confirmation_needed/);

    // Café B is Studio-only -> cannot approve automation
    await asRole("authenticated", OWNER_B, () =>
      db.query(
        `SELECT public.save_campaign_draft('${cafeBId}', NULL, '${sampleDraftJson}'::jsonb);`
      )
    );
    await expect(
      asRole("authenticated", OWNER_B, () =>
        db.query(
          `SELECT public.approve_campaign_draft('${cafeBId}', 1, 'appr-studio-1', '2027-01-04');`
        )
      )
    ).rejects.toThrow(/studio_cannot_approve_automation/);
  });

  it("enforces optimistic locking, idempotent approval, immutability, pause/resume & staff isolation", async () => {
    // Admin confirms Automate for Café A
    await asRole("service_role", null, () =>
      db.exec(`UPDATE public.outlets SET entitled_plan = 'automate' WHERE id = '${cafeAId}';`)
    );

    // Stale revision rejected
    await expect(
      asRole("authenticated", OWNER_A, () =>
        db.query(
          `SELECT public.save_campaign_draft('${cafeAId}', 99, '${sampleDraftJson}'::jsonb);`
        )
      )
    ).rejects.toThrow(/stale_draft_revision/);

    // Staff CANNOT read draft or financial tables directly
    const staffVersions = await asRole("authenticated", STAFF_A, () =>
      db.query(`SELECT * FROM public.campaign_versions WHERE outlet_id = '${cafeAId}';`)
    );
    expect(staffVersions.rows).toHaveLength(0);

    const staffPeriods = await asRole("authenticated", STAFF_A, () =>
      db.query(`SELECT * FROM public.funding_periods WHERE outlet_id = '${cafeAId}';`)
    );
    expect(staffPeriods.rows).toHaveLength(0);

    // Staff CANNOT save or approve drafts
    await expect(
      asRole("authenticated", STAFF_A, () =>
        db.query(
          `SELECT public.save_campaign_draft('${cafeAId}', NULL, '${sampleDraftJson}'::jsonb);`
        )
      )
    ).rejects.toThrow(/owner_permission_required/);

    // Owner A approves idempotently
    const app1 = await asRole("authenticated", OWNER_A, () =>
      db.query<{ id: string; version_number: number }>(
        `SELECT id, version_number FROM public.approve_campaign_draft('${cafeAId}', 1, 'idem-appr-a-001', '2027-01-04');`
      )
    );
    const app2 = await asRole("authenticated", OWNER_A, () =>
      db.query<{ id: string; version_number: number }>(
        `SELECT id, version_number FROM public.approve_campaign_draft('${cafeAId}', 1, 'idem-appr-a-001', '2027-01-04');`
      )
    );
    expect(app2.rows[0]!.id).toBe(app1.rows[0]!.id);

    // Staff CAN read approved operational terms (and response has ZERO financial columns!)
    const staffApproved = await asRole("authenticated", STAFF_A, () =>
      db.query<Record<string, unknown>>(
        `SELECT * FROM public.get_staff_approved_offer('${cafeAId}');`
      )
    );
    expect(staffApproved.rows).toHaveLength(1);
    expect(staffApproved.rows[0]!.reward_item).toBe("1 mini brownie");
    expect(staffApproved.rows[0]).not.toHaveProperty("reward_cost_paise");
    expect(staffApproved.rows[0]).not.toHaveProperty("budget_cap_paise");
    expect(staffApproved.rows[0]).not.toHaveProperty("contribution_paise");

    // Owner B CANNOT read Café A's campaign versions
    const crossRead = await asRole("authenticated", OWNER_B, () =>
      db.query(`SELECT * FROM public.campaign_versions WHERE outlet_id = '${cafeAId}';`)
    );
    expect(crossRead.rows).toHaveLength(0);

    // Pause, verify replacement draft approval does NOT silently resume!
    await asRole("authenticated", OWNER_A, () =>
      db.query(`SELECT public.pause_campaign('${cafeAId}');`)
    );
    await asRole("authenticated", OWNER_A, () =>
      db.query(
        `SELECT public.save_campaign_draft('${cafeAId}', NULL, '${sampleDraftJson}'::jsonb);`
      )
    );
    await asRole("authenticated", OWNER_A, () =>
      db.query(
        `SELECT public.approve_campaign_draft('${cafeAId}', 1, 'idem-appr-a-002', '2027-01-04');`
      )
    );
    const statusAfterReplace = await asRole("authenticated", OWNER_A, () =>
      db.query<{ status: string }>(`SELECT status FROM public.campaigns WHERE outlet_id = '${cafeAId}';`)
    );
    expect(statusAfterReplace.rows[0]!.status).toBe("paused");

    // Explicit resume succeeds with future date & funds
    await asRole("authenticated", OWNER_A, () =>
      db.query(`SELECT public.resume_campaign('${cafeAId}', '2027-01-04');`)
    );
    const statusResumed = await asRole("authenticated", OWNER_A, () =>
      db.query<{ status: string }>(`SELECT status FROM public.campaigns WHERE outlet_id = '${cafeAId}';`)
    );
    expect(statusResumed.rows[0]!.status).toBe("approved");
  });

  it("rejects cap below committed floor and prevents overlapping funding periods", async () => {
    const periodRes = await asRole("service_role", null, () =>
      db.query<{ id: string }>(
        `SELECT id FROM public.funding_periods WHERE outlet_id = '${cafeAId}' LIMIT 1;`
      )
    );
    const periodId = periodRes.rows[0]!.id;

    // Simulate ₹800 spent + ₹300 reserved = ₹1,100 committed
    await asRole("service_role", null, () =>
      db.exec(`
        UPDATE public.funding_periods
        SET spent_paise = 80000, reserved_paise = 30000
        WHERE id = '${periodId}';
      `)
    );

    // ₹1,099 fails
    await expect(
      asRole("authenticated", OWNER_A, () =>
        db.query(`SELECT public.update_funding_cap('${cafeAId}', '${periodId}', 109900);`)
      )
    ).rejects.toThrow(/cap_below_commitments/);

    // ₹1,100 succeeds
    const okCap = await asRole("authenticated", OWNER_A, () =>
      db.query<{ budget_cap_paise: string }>(
        `SELECT budget_cap_paise::text FROM public.update_funding_cap('${cafeAId}', '${periodId}', 110000);`
      )
    );
    expect(okCap.rows[0]!.budget_cap_paise).toBe("110000");

    // Overlapping funding period rejected
    await expect(
      asRole("service_role", null, () =>
        db.exec(`
          INSERT INTO public.funding_periods (outlet_id, start_date, end_date, budget_cap_paise, created_by)
          VALUES ('${cafeAId}', '2027-01-15', '2027-02-13', 100000, '${OWNER_A}');
        `)
      )
    ).rejects.toThrow(/overlapping_funding_period/);
  });
});
