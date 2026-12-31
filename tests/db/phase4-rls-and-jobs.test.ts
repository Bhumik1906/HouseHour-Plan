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

describe("Phase 4 PostgreSQL RLS, idempotent reports & aggregate bill counts", () => {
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

    for (const file of [
      "supabase/migrations/202612300001_phase1_foundation.sql",
      "supabase/migrations/202612300002_phase2_budget.sql",
      "supabase/migrations/202612300003_phase3_passes.sql",
      "supabase/migrations/202612310004_phase4_reports.sql",
    ]) {
      await db.exec(fs.readFileSync(path.resolve(process.cwd(), file), "utf8"));
    }

    const a = await asRole("authenticated", OWNER_A, () =>
      db.query<{ id: string }>(
        `SELECT (public.create_outlet_for_owner('Cafe A', 'Alkapuri', 'Asia/Kolkata', 'Wed 2-5', 'p4-cafe-a')).id AS id;`
      )
    );
    cafeAId = a.rows[0]!.id;

    const b = await asRole("authenticated", OWNER_B, () =>
      db.query<{ id: string }>(
        `SELECT (public.create_outlet_for_owner('Cafe B', 'Racecourse', 'Asia/Kolkata', 'Wed 2-5', 'p4-cafe-b')).id AS id;`
      )
    );
    cafeBId = b.rows[0]!.id;

    await asRole("service_role", null, () =>
      db.exec(`INSERT INTO public.outlet_members (outlet_id, user_id, role) VALUES ('${cafeAId}', '${STAFF_A}', 'staff');`)
    );
  });

  afterAll(async () => {
    await db.close();
  });

  it("writes one logical report idempotently and records revisions on change", async () => {
    const basePayload = {
      outletId: cafeAId,
      weekStartDate: "2027-01-11",
      weekEndDate: "2027-01-17",
      cutoffAt: "2027-01-18T00:00:00+05:30",
      status: "generated",
      openingOutstanding: 10,
      issuedCount: 15,
      redeemedCount: 6,
      expiredCount: 4,
      correctionNetOutstanding: 0,
      closingOutstanding: 15,
      weeklyRewardSpendPaise: 12000,
      comparisonSummary: {},
      periodSummaries: [],
      revisionReason: "Initial run",
    };

    const r1 = await asRole("service_role", null, () =>
      db.query<{ id: string; revision: number }>(
        `SELECT id, revision FROM public.upsert_weekly_report_atomic('${JSON.stringify(basePayload)}'::jsonb);`
      )
    );
    // Duplicate run with identical figures keeps revision = 1 and single row
    const r2 = await asRole("service_role", null, () =>
      db.query<{ id: string; revision: number }>(
        `SELECT id, revision FROM public.upsert_weekly_report_atomic('${JSON.stringify(basePayload)}'::jsonb);`
      )
    );
    expect(r2.rows[0]!.id).toBe(r1.rows[0]!.id);
    expect(r2.rows[0]!.revision).toBe(1);

    // Late correction bumps revision to 2
    const revised = { ...basePayload, redeemedCount: 5, closingOutstanding: 16, weeklyRewardSpendPaise: 10000, revisionReason: "Late correction" };
    const r3 = await asRole("service_role", null, () =>
      db.query<{ id: string; revision: number }>(
        `SELECT id, revision FROM public.upsert_weekly_report_atomic('${JSON.stringify(revised)}'::jsonb);`
      )
    );
    expect(r3.rows[0]!.id).toBe(r1.rows[0]!.id);
    expect(r3.rows[0]!.revision).toBe(2);

    const revCount = await db.query<{ c: string }>(
      `SELECT count(*)::text AS c FROM public.weekly_report_revisions WHERE report_id = '${r1.rows[0]!.id}';`
    );
    expect(revCount.rows[0]!.c).toBe("2");
  });

  it("enforces owner-only bill count validation, unknown vs 0, and history", async () => {
    // Reject whole_day_bills < window_bills
    await expect(
      asRole("authenticated", OWNER_A, () =>
        db.query(
          `SELECT * FROM public.upsert_window_bill_count('${cafeAId}', '2027-01-13', 'offer', '14:00', '17:00', 180, 34, 20, NULL, '', 'Bad total', NULL);`
        )
      )
    ).rejects.toThrow(/day_total_below_window/);

    // Confirmed 0 is valid
    const z = await asRole("authenticated", OWNER_A, () =>
      db.query<{ window_bills: number; revision: number }>(
        `SELECT window_bills, revision FROM public.upsert_window_bill_count('${cafeAId}', '2027-01-13', 'offer', '14:00', '17:00', 180, 0, 40, NULL, '', 'Confirmed quiet day', NULL);`
      )
    );
    expect(z.rows[0]).toEqual({ window_bills: 0, revision: 1 });

    // Identical re-save is idempotent (stays rev 1)
    const z2 = await asRole("authenticated", OWNER_A, () =>
      db.query<{ revision: number }>(
        `SELECT revision FROM public.upsert_window_bill_count('${cafeAId}', '2027-01-13', 'offer', '14:00', '17:00', 180, 0, 40, NULL, '', 'Confirmed quiet day', NULL);`
      )
    );
    expect(z2.rows[0]!.revision).toBe(1);

    // Owner correction updates to rev 2
    const z3 = await asRole("authenticated", OWNER_A, () =>
      db.query<{ window_bills: number; revision: number }>(
        `SELECT window_bills, revision FROM public.upsert_window_bill_count('${cafeAId}', '2027-01-13', 'offer', '14:00', '17:00', 180, 38, 98, NULL, '', 'Corrected tally', NULL);`
      )
    );
    expect(z3.rows[0]).toEqual({ window_bills: 38, revision: 2 });
  });

  it("blocks anon, staff, and cross-outlet owner from reading/writing reports or bill counts", async () => {
    // Anon blocked
    await expect(
      asRole("anon", null, () => db.query(`SELECT * FROM public.weekly_reports;`))
    ).rejects.toThrow(/permission denied/);

    // Staff sees 0 rows in weekly_reports and window_bill_counts
    const staffReports = await asRole("authenticated", STAFF_A, () =>
      db.query(`SELECT * FROM public.weekly_reports;`)
    );
    expect(staffReports.rows).toHaveLength(0);

    const staffBills = await asRole("authenticated", STAFF_A, () =>
      db.query(`SELECT * FROM public.window_bill_counts;`)
    );
    expect(staffBills.rows).toHaveLength(0);

    // Staff cannot enter bill counts
    await expect(
      asRole("authenticated", STAFF_A, () =>
        db.query(
          `SELECT * FROM public.upsert_window_bill_count('${cafeAId}', '2027-01-20', 'offer', '14:00', '17:00', 180, 10, 20, NULL, '', 'Staff attempt', NULL);`
        )
      )
    ).rejects.toThrow(/owner_permission_required/);

    // Owner B can enter bill counts for Café B, NOT Café A
    const okB = await asRole("authenticated", OWNER_B, () =>
      db.query<{ window_bills: number }>(
        `SELECT window_bills FROM public.upsert_window_bill_count('${cafeBId}', '2027-01-13', 'offer', '14:00', '17:00', 180, 12, 30, NULL, '', 'Owner B entry', NULL);`
      )
    );
    expect(okB.rows[0]!.window_bills).toBe(12);

    // Owner B cannot read Owner A's reports or bill counts
    const ownerBReports = await asRole("authenticated", OWNER_B, () =>
      db.query(`SELECT * FROM public.weekly_reports WHERE outlet_id = '${cafeAId}';`)
    );
    expect(ownerBReports.rows).toHaveLength(0);

    const ownerBBills = await asRole("authenticated", OWNER_B, () =>
      db.query(`SELECT * FROM public.window_bill_counts WHERE outlet_id = '${cafeAId}';`)
    );
    expect(ownerBBills.rows).toHaveLength(0);

    // Unauthorised authenticated user cannot invoke service-only report writer
    await expect(
      asRole("authenticated", OWNER_A, () =>
        db.query(`SELECT * FROM public.upsert_weekly_report_atomic('{}'::jsonb);`)
      )
    ).rejects.toThrow(/permission denied/);
  });
});
