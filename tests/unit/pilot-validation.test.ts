import { beforeEach, describe, expect, it } from "vitest";
import { handlePilotSubmission } from "@/lib/pilot-handler";
import {
  resetPilotRateLimitForTests,
  type PilotStoreAdapter,
} from "@/lib/pilot-store";
import { normalizeContact, normalizePilotEnquiry, pilotEnquirySchema } from "@/lib/pilot-validation";

function createMemoryStore(shouldFail = false) {
  const rows = new Map<string, { id: string; contactNormalized: string; plan: string; isSynthetic: boolean }>();
  let seq = 1;
  let fail = shouldFail;

  const adapter: PilotStoreAdapter = {
    async save(enquiry, meta) {
      if (fail) {
        return { ok: false, code: "storage_error" };
      }
      const existing = rows.get(enquiry.idempotencyKey);
      if (existing) {
        return { ok: true, id: existing.id, duplicate: true };
      }
      const duplicateByContact = [...rows.values()].find(
        (r) =>
          r.contactNormalized === enquiry.contactNormalized &&
          r.plan === enquiry.plan
      );
      if (duplicateByContact) {
        return { ok: true, id: duplicateByContact.id, duplicate: true };
      }
      const id = `00000000-0000-4000-8000-00000000000${seq++}`;
      rows.set(enquiry.idempotencyKey, {
        id,
        contactNormalized: enquiry.contactNormalized,
        plan: enquiry.plan,
        isSynthetic: meta.isSynthetic,
      });
      return { ok: true, id, duplicate: false };
    },
  };

  return {
    adapter,
    rows,
    setFail(next: boolean) {
      fail = next;
    },
  };
}

describe("Pilot enquiry validation & server handler", () => {
  beforeEach(() => {
    resetPilotRateLimitForTests();
  });

  it("normalises email and Indian phone numbers", () => {
    expect(normalizeContact("  Owner@Cafe.IN ")).toEqual({
      display: "owner@cafe.in",
      normalized: "owner@cafe.in",
      kind: "email",
    });
    expect(normalizeContact("98250 12345")).toEqual({
      display: "98250 12345",
      normalized: "+919825012345",
      kind: "phone",
    });
    expect(normalizeContact("not-a-contact").kind).toBe("invalid");
  });

  it("rejects invalid inputs with field errors and never writes", async () => {
    const store = createMemoryStore();
    const res = await handlePilotSubmission(
      {
        cafeName: "A",
        contactMethod: "bad",
        plan: "automate",
        idempotencyKey: "short",
      },
      { store: store.adapter, rateLimitKey: "k1", environment: "test" }
    );
    expect(res.status).toBe(400);
    expect(res.body.fieldErrors).toBeDefined();
    expect(store.rows.size).toBe(0);
  });

  it("blocks honeypot submissions silently without saving", async () => {
    const store = createMemoryStore();
    const res = await handlePilotSubmission(
      {
        cafeName: "Bot Café",
        contactMethod: "bot@example.com",
        plan: "studio",
        idempotencyKey: "idem-key-12345",
        website: "https://spam.invalid",
      },
      { store: store.adapter, rateLimitKey: "k2", environment: "test" }
    );
    expect(res.status).toBe(400);
    expect(store.rows.size).toBe(0);
  });

  it("saves valid enquiry once and deduplicates double-clicks", async () => {
    const store = createMemoryStore();
    const payload = {
      cafeName: "  Alkapuri Roast  ",
      contactMethod: "owner@example.com",
      plan: "campaign_partner",
      quietPeriod: "Wed 2–5 pm",
      idempotencyKey: "idem-double-click-1",
    };

    const first = await handlePilotSubmission(payload, {
      store: store.adapter,
      rateLimitKey: "k3",
      environment: "preview",
    });
    const second = await handlePilotSubmission(payload, {
      store: store.adapter,
      rateLimitKey: "k3",
      environment: "preview",
    });

    expect(first.status).toBe(201);
    expect(first.body.message).toBe("Request received.");
    expect(first.body.deliveryNote).toMatch(/No automated email/i);
    expect(second.status).toBe(200);
    expect(second.body.duplicate).toBe(true);
    expect(store.rows.size).toBe(1);
    expect([...store.rows.values()][0]?.isSynthetic).toBe(true);
  });

  it("returns 503 on storage failure and succeeds cleanly on retry", async () => {
    const store = createMemoryStore(true);
    const payload = {
      cafeName: "Retry Café",
      contactMethod: "+91 98250 11111",
      plan: "help_me_choose",
      idempotencyKey: "idem-retry-flow-1",
    };

    const failed = await handlePilotSubmission(payload, {
      store: store.adapter,
      rateLimitKey: "k4",
      environment: "test",
    });
    expect(failed.status).toBe(503);
    expect(failed.body.ok).toBeUndefined();
    expect(store.rows.size).toBe(0);

    store.setFail(false);
    const retried = await handlePilotSubmission(payload, {
      store: store.adapter,
      rateLimitKey: "k4",
      environment: "test",
    });
    expect(retried.status).toBe(201);
    expect(retried.body.ok).toBe(true);
    expect(store.rows.size).toBe(1);
  });

  it("rate-limits abusive bursts from the same connection key", async () => {
    const store = createMemoryStore();
    for (let i = 0; i < 6; i++) {
      await handlePilotSubmission(
        {
          cafeName: `Cafe ${i}`,
          contactMethod: `owner${i}@example.com`,
          plan: "automate",
          idempotencyKey: `idem-burst-key-${i}`,
        },
        { store: store.adapter, rateLimitKey: "burst-ip", environment: "test", now: 1000 }
      );
    }
    const blocked = await handlePilotSubmission(
      {
        cafeName: "Cafe 7",
        contactMethod: "owner7@example.com",
        plan: "automate",
        idempotencyKey: "idem-burst-key-7",
      },
      { store: store.adapter, rateLimitKey: "burst-ip", environment: "test", now: 1000 }
    );
    expect(blocked.status).toBe(429);
  });

  it("normalises parsed enquiry fields safely", () => {
    const parsed = pilotEnquirySchema.parse({
      cafeName: "  Sample   Brew  ",
      contactMethod: "TEST@EXAMPLE.COM",
      plan: "automate",
      quietPeriod: "   ",
      idempotencyKey: "idem-norm-1234",
    });
    expect(normalizePilotEnquiry(parsed)).toEqual({
      idempotencyKey: "idem-norm-1234",
      cafeName: "Sample Brew",
      contactMethod: "test@example.com",
      contactNormalized: "test@example.com",
      plan: "automate",
      quietPeriod: null,
    });
  });
});
