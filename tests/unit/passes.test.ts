import { describe, expect, it } from "vitest";
import QRCode from "qrcode";
import jsQR from "jsqr";
import {
  computeGuestPassStatus,
  generateManualCode,
  generateOpaqueToken,
  hashSecret,
  hashToken,
  normalizeManualCode,
} from "@/lib/passes";
import { buildReturnPassIcs } from "@/lib/ics";

describe("Pass token hashing & manual codes", () => {
  it("produces deterministic SHA-256 hashes and non-ambiguous manual codes", () => {
    const t = generateOpaqueToken(24);
    expect(t.length).toBeGreaterThanOrEqual(30);
    expect(hashToken(t)).toHaveLength(64);
    expect(hashToken(t)).toBe(hashToken(`  ${t}  `));

    const code = generateManualCode("HH");
    expect(code).toMatch(/^HH-[A-HJ-NP-Z2-9]{3}-[A-HJ-NP-Z2-9]{3}$/);
    expect(hashSecret(code)).toBe(hashSecret(normalizeManualCode(` ${code.toLowerCase()} `)));
  });

  it("derives exact guest pass status against server IST clock", () => {
    const pass = {
      status: "active" as const,
      return_date: "2027-01-06",
      start_time_local: "14:00",
      end_time_local: "17:00",
    };

    expect(computeGuestPassStatus(pass, new Date("2027-01-06T08:29:59Z")).code).toBe("opens_later"); // 13:59:59 IST
    expect(computeGuestPassStatus(pass, new Date("2027-01-06T08:30:00Z")).code).toBe("valid_now");   // 14:00:00 IST
    expect(computeGuestPassStatus(pass, new Date("2027-01-06T11:29:59Z")).code).toBe("valid_now");   // 16:59:59 IST
    expect(computeGuestPassStatus(pass, new Date("2027-01-06T11:30:00Z")).code).toBe("expired");     // 17:00:00 IST
    expect(computeGuestPassStatus({ ...pass, status: "used" }, new Date("2027-01-06T09:00:00Z")).label).toBe("Used");
  });
});

describe("Calendar reminder (.ics) privacy & IST->UTC accuracy", () => {
  it("converts Wed 6 Jan 2027 14:00-17:00 IST to 08:30-11:30 UTC with zero tokens", () => {
    const ics = buildReturnPassIcs({
      cafeName: "Alkapuri Roast House",
      qualifyingPurchase: "Buy 2 cold coffees",
      rewardItem: "1 mini brownie",
      returnDate: "2027-01-06",
      startTimeLocal: "14:00",
      endTimeLocal: "17:00",
    });

    expect(ics).toContain("DTSTART:20270106T083000Z");
    expect(ics).toContain("DTEND:20270106T113000Z");
    expect(ics).toContain("Asia/Kolkata");
    expect(ics).not.toMatch(/HH-R:|\/claim\/|guestAccessToken|redeem/i);
  });
});

describe("QR generation round-trip", () => {
  it("encodes and decodes a real return-pass QR payload via qrcode + jsqr", async () => {
    const payload = `HH-R:${generateOpaqueToken(18)}`;
    const qr = QRCode.create(payload, { errorCorrectionLevel: "M" });
    const modules = qr.modules;
    const size = modules.size;
    const scale = 6;
    const margin = 4;
    const imgSize = (size + margin * 2) * scale;
    const rgba = new Uint8ClampedArray(imgSize * imgSize * 4);
    rgba.fill(255); // white quiet zone

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (modules.get(r, c)) {
          for (let dy = 0; dy < scale; dy++) {
            for (let dx = 0; dx < scale; dx++) {
              const px = (c + margin) * scale + dx;
              const py = (r + margin) * scale + dy;
              const idx = (py * imgSize + px) * 4;
              rgba[idx] = 22;
              rgba[idx + 1] = 55;
              rgba[idx + 2] = 43;
              rgba[idx + 3] = 255;
            }
          }
        }
      }
    }

    const decoded = jsQR(rgba, imgSize, imgSize);
    expect(decoded?.data).toBe(payload);
  });
});
