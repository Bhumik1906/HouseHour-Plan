import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { pgcrypto } from "@electric-sql/pglite/contrib/pgcrypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

/**
 * REAL PostgreSQL integration & RLS tests executing the exact Supabase migration file.
 * Verifies ordinary-role permissions (anon, authenticated) and strict cross-outlet isolation
 * against genuine PostgreSQL Row-Level Security without Docker.
 */

const OWNER_A = "11111111-1111-4111-8111-111111111111";
const STAFF_A = "22222222-2222-4222-8222-222222222222";
const OWNER_B = "33333333-3333-4333-8333-333333333333";
const STAFF_B = "44444444-4444-4444-8444-444444444444";
const OUTSIDER = "55555555-5555-4555-8555-555555555555";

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
    if (userId) {
      await db.exec(
        `SET LOCAL request.jwt.claims = '${JSON.stringify({ sub: userId, role })}';`
      );
    } else {
      await db.exec(`SET LOCAL request.jwt.claims = '{}';`);
    }
    const result = await fn();
    await db.exec("COMMIT");
    return result;
  } catch (err) {
    await db.exec("ROLLBACK");
    throw err;
  }
}

describe("PostgreSQL migration & RLS enforcement", () => {
  beforeAll(async () => {
    db = new PGlite({ extensions: { pgcrypto } });

    // Minimal Supabase auth schema & roles shim so the real migration runs verbatim.
    await db.exec(`
      CREATE ROLE anon NOLOGIN;
      CREATE ROLE authenticated NOLOGIN;
      CREATE ROLE service_role NOLOGIN BYPASSRLS;

      CREATE SCHEMA auth;
      CREATE TABLE auth.users (
        id uuid PRIMARY KEY,
        email text UNIQUE
      );

      CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid
      LANGUAGE sql STABLE AS $$
        SELECT nullif(current_setting('request.jwt.claims', true)::jsonb->>'sub', '')::uuid;
      $$;

      GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
      GRANT EXECUTE ON FUNCTION auth.uid() TO anon, authenticated, service_role;
      GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

      INSERT INTO auth.users (id, email) VALUES
        ('${OWNER_A}', 'owner-a@example.com'),
        ('${STAFF_A}', 'staff-a@example.com'),
        ('${OWNER_B}', 'owner-b@example.com'),
        ('${STAFF_B}', 'staff-b@example.com'),
        ('${OUTSIDER}', 'outsider@example.com');
    `);

    const migrationSql = fs.readFileSync(
      path.resolve(process.cwd(), "supabase/migrations/202612300001_phase1_foundation.sql"),
      "utf8"
    );
    await db.exec(migrationSql);
  });

  afterAll(async () => {
    await db.close();
  });

  it("allows Owner A and Owner B to create outlets atomically & idempotently", async () => {
    const resA1 = await asRole("authenticated", OWNER_A, () =>
      db.query<{ id: string }>(
        `SELECT (public.create_outlet_for_owner('Cafe A', 'Alkapuri', 'Asia/Kolkata', 'Wed 2-5 pm', 'key-owner-a-001')).id AS id;`
      )
    );
    cafeAId = resA1.rows[0]!.id;

    // Duplicate retry with same creation_key returns same outlet without duplicating.
    const resA2 = await asRole("authenticated", OWNER_A, () =>
      db.query<{ id: string }>(
        `SELECT (public.create_outlet_for_owner('Cafe A Duplicate', 'Alkapuri', 'Asia/Kolkata', 'Wed 2-5 pm', 'key-owner-a-001')).id AS id;`
      )
    );
    expect(resA2.rows[0]!.id).toBe(cafeAId);

    const resB = await asRole("authenticated", OWNER_B, () =>
      db.query<{ id: string }>(
        `SELECT (public.create_outlet_for_owner('Cafe B', 'Racecourse', 'Asia/Kolkata', 'Wed 3-6 pm', 'key-owner-b-001')).id AS id;`
      )
    );
    cafeBId = resB.rows[0]!.id;
    expect(cafeBId).not.toBe(cafeAId);

    // Controlled admin provisioning adds Staff A and Staff B.
    await asRole("service_role", null, () =>
      db.exec(`
        INSERT INTO public.outlet_members (outlet_id, user_id, role) VALUES
          ('${cafeAId}', '${STAFF_A}', 'staff'),
          ('${cafeBId}', '${STAFF_B}', 'staff');
      `)
    );

    const total = await db.query<{ count: string }>(`SELECT count(*)::text AS count FROM public.outlets;`);
    expect(total.rows[0]!.count).toBe("2");
  });

  it("denies Owner B from claiming Owner A's creation_key", async () => {
    await expect(
      asRole("authenticated", OWNER_B, () =>
        db.query(
          `SELECT * FROM public.create_outlet_for_owner('Hijack', 'Nowhere', 'Asia/Kolkata', null, 'key-owner-a-001');`
        )
      )
    ).rejects.toThrow(/creation_key_conflict/);
  });

  it("locks pilot_enquiries completely against anon, owners, and staff", async () => {
    // Server service_role inserts an enquiry
    await asRole("service_role", null, () =>
      db.exec(`
        INSERT INTO public.pilot_enquiries
          (idempotency_key, cafe_name, contact_method, contact_normalized, plan, environment, is_synthetic)
        VALUES
          ('enq-key-123456', 'Private Roast', 'owner@example.com', 'owner@example.com', 'campaign_partner', 'test', true);
      `)
    );

    // Anon cannot read or insert
    await expect(
      asRole("anon", null, () => db.query(`SELECT * FROM public.pilot_enquiries;`))
    ).rejects.toThrow(/permission denied/);

    // Owner A cannot list enquiries
    await expect(
      asRole("authenticated", OWNER_A, () => db.query(`SELECT * FROM public.pilot_enquiries;`))
    ).rejects.toThrow(/permission denied/);

    // Staff A cannot list enquiries
    await expect(
      asRole("authenticated", STAFF_A, () => db.query(`SELECT * FROM public.pilot_enquiries;`))
    ).rejects.toThrow(/permission denied/);

    // Service role can retrieve privately
    const adminRead = await asRole("service_role", null, () =>
      db.query<{ cafe_name: string }>(`SELECT cafe_name FROM public.pilot_enquiries;`)
    );
    expect(adminRead.rows).toHaveLength(1);
    expect(adminRead.rows[0]!.cafe_name).toBe("Private Roast");
  });

  it("blocks anonymous access to outlets and outlet_members", async () => {
    await expect(
      asRole("anon", null, () => db.query(`SELECT * FROM public.outlets;`))
    ).rejects.toThrow(/permission denied/);

    await expect(
      asRole("anon", null, () => db.query(`SELECT * FROM public.outlet_members;`))
    ).rejects.toThrow(/permission denied/);
  });

  it("enforces bidirectional cross-outlet isolation between Café A and Café B", async () => {
    const ownerASees = await asRole("authenticated", OWNER_A, () =>
      db.query<{ id: string }>(`SELECT id FROM public.outlets;`)
    );
    expect(ownerASees.rows.map((r) => r.id)).toEqual([cafeAId]);

    const ownerBSees = await asRole("authenticated", OWNER_B, () =>
      db.query<{ id: string }>(`SELECT id FROM public.outlets;`)
    );
    expect(ownerBSees.rows.map((r) => r.id)).toEqual([cafeBId]);

    const staffASees = await asRole("authenticated", STAFF_A, () =>
      db.query<{ id: string }>(`SELECT id FROM public.outlets;`)
    );
    expect(staffASees.rows.map((r) => r.id)).toEqual([cafeAId]);

    const outsiderSees = await asRole("authenticated", OUTSIDER, () =>
      db.query<{ id: string }>(`SELECT id FROM public.outlets WHERE id = '${cafeAId}';`)
    );
    expect(outsiderSees.rows).toHaveLength(0);

    // Owner A cannot update Café B
    const crossUpdate = await asRole("authenticated", OWNER_A, () =>
      db.query(`UPDATE public.outlets SET name = 'Hacked B' WHERE id = '${cafeBId}' RETURNING id;`)
    );
    expect(crossUpdate.rows).toHaveLength(0);
  });

  it("allows Owner A to edit Café A but blocks Staff A and role escalation", async () => {
    const ownerUpdate = await asRole("authenticated", OWNER_A, () =>
      db.query<{ name: string }>(
        `UPDATE public.outlets SET name = 'Cafe A Updated' WHERE id = '${cafeAId}' RETURNING name;`
      )
    );
    expect(ownerUpdate.rows[0]!.name).toBe("Cafe A Updated");

    // Staff A UPDATE affects 0 rows under RLS
    const staffUpdate = await asRole("authenticated", STAFF_A, () =>
      db.query(
        `UPDATE public.outlets SET name = 'Staff Tamper' WHERE id = '${cafeAId}' RETURNING id;`
      )
    );
    expect(staffUpdate.rows).toHaveLength(0);

    // Staff A cannot escalate themselves to owner
    await expect(
      asRole("authenticated", STAFF_A, () =>
        db.query(
          `UPDATE public.outlet_members SET role = 'owner' WHERE user_id = '${STAFF_A}';`
        )
      )
    ).rejects.toThrow(/permission denied/);

    // Outsider cannot insert themselves into Café A
    await expect(
      asRole("authenticated", OUTSIDER, () =>
        db.query(
          `INSERT INTO public.outlet_members (outlet_id, user_id, role) VALUES ('${cafeAId}', '${OUTSIDER}', 'owner');`
        )
      )
    ).rejects.toThrow(/permission denied/);

    // Owner A cannot mutate protected columns (e.g. created_by)
    await expect(
      asRole("authenticated", OWNER_A, () =>
        db.query(
          `UPDATE public.outlets SET created_by = '${OUTSIDER}' WHERE id = '${cafeAId}';`
        )
      )
    ).rejects.toThrow(/permission denied/);
  });
});
