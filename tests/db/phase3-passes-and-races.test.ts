import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const OWNER_A = "11111111-1111-4111-8111-111111111111";
const STAFF_A = "22222222-2222-4222-8222-222222222222";
const OWNER_B = "33333333-3333-4333-8333-333333333333";
const STAFF_B = "44444444-4444-4444-8444-444444444444";

let db: PGlite;
let cafeAId: string;
let cafeBId: string;
let periodAId: string;
let versionAId: string;

const MON_JAN_4 = "2027-01-04T06:00:00Z"; // Mon 4 Jan 2027 11:30 IST
const WED_JAN_6_EARLY = "2027-01-06T08:29:59Z"; // 13:59:59 IST
const WED_JAN_6_OPEN = "2027-01-06T08:30:00Z"; // 14:00:00 IST
const WED_JAN_6_LAST = "2027-01-06T11:29:59Z"; // 16:59:59 IST
const WED_JAN_6_EXPIRED = "2027-01-06T11:30:00Z"; // 17:00:00 IST

function h(label: string): string {
  // Deterministic 64-char hex mock SHA-256 for SQL test harness
  return Buffer.from(label).toString("hex").padEnd(64, "0").slice(0, 64);
}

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

describe("Phase 3 PostgreSQL return-pass transactions, races & exact reconciliation", () => {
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
        ('${OWNER_B}', 'owner-b@example.com'),
        ('${STAFF_B}', 'staff-b@example.com');
    `);

    for (const file of [
      "supabase/migrations/202612300001_phase1_foundation.sql",
      "supabase/migrations/202612300002_phase2_budget.sql",
      "supabase/migrations/202612300003_phase3_passes.sql",
    ]) {
      await db.exec(fs.readFileSync(path.resolve(process.cwd(), file), "utf8"));
    }

    const a = await asRole("authenticated", OWNER_A, () =>
      db.query<{ id: string }>(
        `SELECT (public.create_outlet_for_owner('Cafe A', 'Alkapuri', 'Asia/Kolkata', 'Wed 2-5', 'p3-cafe-a')).id AS id;`
      )
    );
    cafeAId = a.rows[0]!.id;

    const b = await asRole("authenticated", OWNER_B, () =>
      db.query<{ id: string }>(
        `SELECT (public.create_outlet_for_owner('Cafe B', 'Racecourse', 'Asia/Kolkata', 'Wed 2-5', 'p3-cafe-b')).id AS id;`
      )
    );
    cafeBId = b.rows[0]!.id;

    await asRole("service_role", null, () =>
      db.exec(`
        INSERT INTO public.outlet_members (outlet_id, user_id, role) VALUES
          ('${cafeAId}', '${STAFF_A}', 'staff'),
          ('${cafeBId}', '${STAFF_B}', 'staff');
        UPDATE public.outlets SET entitled_plan = 'automate' WHERE id = '${cafeAId}';
      `)
    );

    const draftJson = JSON.stringify({
      name: "Wednesday Offer",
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

    await asRole("authenticated", OWNER_A, () =>
      db.query(`SELECT public.save_campaign_draft('${cafeAId}', NULL, '${draftJson}'::jsonb);`)
    );
    const app = await asRole("authenticated", OWNER_A, () =>
      db.query<{ id: string; funding_period_id: string }>(
        `SELECT id, funding_period_id FROM public.approve_campaign_draft('${cafeAId}', 1, 'p3-appr-a', '2027-01-04');`
      )
    );
    versionAId = app.rows[0]!.id;
    periodAId = app.rows[0]!.funding_period_id;
  });

  afterAll(async () => {
    await db.close();
  });

  it("issues invitation with zero balance effect, claims once, blocks duplicate claim & retries safely", async () => {
    const inv = await asRole("authenticated", STAFF_A, () =>
      db.query<{ id: string; return_date: string }>(
        `SELECT id, return_date::text FROM public.issue_pass_invitation('${cafeAId}', '${h("inv1")}', '${h("man1")}', 'issue-1', 90, '${MON_JAN_4}');`
      )
    );
    expect(inv.rows[0]!.return_date).toBe("2027-01-06");

    // Invitation alone NEVER reserves funds
    const bal0 = await db.query<{ reserved_paise: string }>(
      `SELECT reserved_paise::text FROM public.funding_periods WHERE id = '${periodAId}';`
    );
    expect(bal0.rows[0]!.reserved_paise).toBe("0");

    // Claim once
    const p1 = await asRole("service_role", null, () =>
      db.query<{ id: string }>(
        `SELECT id FROM public.claim_pass_invitation('${h("inv1")}', '${versionAId}', '2027-01-06', '${h("g1")}', '${h("r1")}', '${h("mr1")}', 'claim-key-1', '${MON_JAN_4}');`
      )
    );

    // Same idempotency key retry recovers original pass
    const p1Retry = await asRole("service_role", null, () =>
      db.query<{ id: string }>(
        `SELECT id FROM public.claim_pass_invitation('${h("inv1")}', '${versionAId}', '2027-01-06', '${h("g1x")}', '${h("r1x")}', '${h("mr1x")}', 'claim-key-1', '${MON_JAN_4}');`
      )
    );
    expect(p1Retry.rows[0]!.id).toBe(p1.rows[0]!.id);

    // Different claimant trying to consume same invitation is rejected
    await expect(
      asRole("service_role", null, () =>
        db.query(
          `SELECT * FROM public.claim_pass_invitation('${h("inv1")}', '${versionAId}', '2027-01-06', '${h("g2")}', '${h("r2")}', '${h("mr2")}', 'claim-key-other', '${MON_JAN_4}');`
        )
      )
    ).rejects.toThrow(/invitation_already_claimed/);

    // Verify ₹20 reserved
    const bal1 = await db.query<{ reserved_paise: string }>(
      `SELECT reserved_paise::text FROM public.funding_periods WHERE id = '${periodAId}';`
    );
    expect(bal1.rows[0]!.reserved_paise).toBe("2000");

    // Wrong outlet staff cannot redeem
    await expect(
      asRole("authenticated", STAFF_B, () =>
        db.query(
          `SELECT * FROM public.redeem_return_pass('${cafeBId}', '${h("r1")}', 'red-b', '${WED_JAN_6_OPEN}');`
        )
      )
    ).rejects.toThrow(/wrong_outlet/);

    // Too early at 13:59:59 IST
    await expect(
      asRole("authenticated", STAFF_A, () =>
        db.query(
          `SELECT * FROM public.redeem_return_pass('${cafeAId}', '${h("r1")}', 'red-early', '${WED_JAN_6_EARLY}');`
        )
      )
    ).rejects.toThrow(/too_early/);

    // Valid redemption at 16:59:59 IST -> converts reserved -> spent
    await asRole("authenticated", STAFF_A, () =>
      db.query(
        `SELECT * FROM public.redeem_return_pass('${cafeAId}', '${h("r1")}', 'red-ok-1', '${WED_JAN_6_LAST}');`
      )
    );

    // Screenshot reused / duplicate redemption rejected
    await expect(
      asRole("authenticated", STAFF_A, () =>
        db.query(
          `SELECT * FROM public.redeem_return_pass('${cafeAId}', '${h("r1")}', 'red-ok-2', '${WED_JAN_6_LAST}');`
        )
      )
    ).rejects.toThrow(/already_used/);

    const bal2 = await db.query<{ spent_paise: string; reserved_paise: string }>(
      `SELECT spent_paise::text, reserved_paise::text FROM public.funding_periods WHERE id = '${periodAId}';`
    );
    expect(bal2.rows[0]).toEqual({ spent_paise: "2000", reserved_paise: "0" });
  });

  it("enforces exact ₹1,200 / ₹800 / ₹300 -> 5 fit, 6th fails, redeem 1 -> ₹820/₹380/₹0, expire 1 twice -> ₹820/₹360/₹20", async () => {
    // Seed exact starting balance: ₹800 spent, ₹300 reserved, ₹1,200 cap => ₹100 available
    await asRole("service_role", null, () =>
      db.exec(`
        UPDATE public.funding_periods
        SET budget_cap_paise = 120000, spent_paise = 80000, reserved_paise = 30000
        WHERE id = '${periodAId}';
      `)
    );

    // Issue & claim 5 further ₹20 passes -> all 5 succeed
    for (let i = 1; i <= 5; i++) {
      await asRole("authenticated", STAFF_A, () =>
        db.query(
          `SELECT * FROM public.issue_pass_invitation('${cafeAId}', '${h(`slot-i-${i}`)}', '${h(`slot-m-${i}`)}', 'slot-iss-${i}', 90, '${MON_JAN_4}');`
        )
      );
      await asRole("service_role", null, () =>
        db.query(
          `SELECT * FROM public.claim_pass_invitation('${h(`slot-i-${i}`)}', '${versionAId}', '2027-01-06', '${h(`slot-g-${i}`)}', '${h(`slot-r-${i}`)}', '${h(`slot-mr-${i}`)}', 'slot-clm-${i}', '${MON_JAN_4}');`
        )
      );
    }

    // 6th fails with insufficient_available_budget
    await expect(
      asRole("authenticated", STAFF_A, () =>
        db.query(
          `SELECT * FROM public.issue_pass_invitation('${cafeAId}', '${h("slot-i-6")}', '${h("slot-m-6")}', 'slot-iss-6', 90, '${MON_JAN_4}');`
        )
      )
    ).rejects.toThrow(/insufficient_available_budget/);

    // Redeem #1 even while available budget is ₹0 (already funded!)
    await asRole("authenticated", STAFF_A, () =>
      db.query(
        `SELECT * FROM public.redeem_return_pass('${cafeAId}', '${h("slot-r-1")}', 'slot-red-1', '${WED_JAN_6_OPEN}');`
      )
    );

    const afterRedeem = await db.query<{ spent_paise: string; reserved_paise: string }>(
      `SELECT spent_paise::text, reserved_paise::text FROM public.funding_periods WHERE id = '${periodAId}';`
    );
    expect(afterRedeem.rows[0]).toEqual({ spent_paise: "82000", reserved_paise: "38000" });

    // Expire remaining 4 passes via reconcile TWICE (releases each ONCE!)
    // First remove #3,#4,#5 from expiration scope temporarily by moving return_date to 2027-01-13
    await asRole("service_role", null, () =>
      db.exec(`
        UPDATE public.return_passes
        SET return_date = '2027-01-13'
        WHERE redeem_token_hash IN ('${h("slot-r-3")}', '${h("slot-r-4")}', '${h("slot-r-5")}');
      `)
    );

    const exp1 = await asRole("service_role", null, () =>
      db.query<{ c: number }>(`SELECT public.reconcile_expired_passes('${WED_JAN_6_EXPIRED}') AS c;`)
    );
    expect(exp1.rows[0]!.c).toBe(1);

    const exp2 = await asRole("service_role", null, () =>
      db.query<{ c: number }>(`SELECT public.reconcile_expired_passes('${WED_JAN_6_EXPIRED}') AS c;`)
    );
    expect(exp2.rows[0]!.c).toBe(0);

    const afterExpire = await db.query<{ spent_paise: string; reserved_paise: string }>(
      `SELECT spent_paise::text, reserved_paise::text FROM public.funding_periods WHERE id = '${periodAId}';`
    );
    expect(afterExpire.rows[0]).toEqual({ spent_paise: "82000", reserved_paise: "36000" });
  });

  it("blocks pause claims, rejects staff corrections, and allows owner correction with reason", async () => {
    const passRow = await asRole("service_role", null, () =>
      db.query<{ id: string }>(
        `SELECT id FROM public.return_passes WHERE redeem_token_hash = '${h("slot-r-3")}';`
      )
    );
    const passId = passRow.rows[0]!.id;

    // Staff cannot record correction
    await expect(
      asRole("authenticated", STAFF_A, () =>
        db.query(
          `SELECT * FROM public.record_owner_correction('${cafeAId}', '${passId}', 'Staff attempt', false);`
        )
      )
    ).rejects.toThrow(/owner_permission_required/);

    // Owner correction requires reason >= 5 chars
    await expect(
      asRole("authenticated", OWNER_A, () =>
        db.query(
          `SELECT * FROM public.record_owner_correction('${cafeAId}', '${passId}', 'No', false);`
        )
      )
    ).rejects.toThrow(/correction_reason_required/);

    // Owner records note-only correction (no funds returned)
    const corr = await asRole("authenticated", OWNER_A, () =>
      db.query<{ accounting_effect: string }>(
        `SELECT accounting_effect FROM public.record_owner_correction('${cafeAId}', '${passId}', 'Verified note correction only', false);`
      )
    );
    expect(corr.rows[0]!.accounting_effect).toBe("record_note_only_no_budget_change");

    // Pause blocks new claims
    await asRole("authenticated", OWNER_A, () =>
      db.query(`SELECT public.pause_campaign('${cafeAId}');`)
    );
    await expect(
      asRole("authenticated", STAFF_A, () =>
        db.query(
          `SELECT * FROM public.issue_pass_invitation('${cafeAId}', '${h("paused-inv")}', '${h("paused-man")}', 'paused-iss', 90, '${MON_JAN_4}');`
        )
      )
    ).rejects.toThrow(/campaign_not_active/);
  });
});
