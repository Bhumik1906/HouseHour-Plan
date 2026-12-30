import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const docsDir = path.resolve(process.cwd(), "docs/phase-1");

describe("Phase 1 business templates", () => {
  it("contains all five required template files", () => {
    const expected = [
      "owner-interview.md",
      "prospects.csv",
      "four-reel-brief.md",
      "footage-request.md",
      "edit-tracker.csv",
      "release-notes.md",
    ];
    for (const file of expected) {
      expect(fs.existsSync(path.join(docsDir, file))).toBe(true);
    }
  });

  it("has exactly 30 numbered empty prospect rows in prospects.csv", () => {
    const raw = fs.readFileSync(path.join(docsDir, "prospects.csv"), "utf8").trim();
    const lines = raw.split(/\r?\n/);
    expect(lines.length).toBe(31); // 1 header + 30 data rows
    const header = lines[0];
    expect(header).toContain("cafe");
    expect(header).toContain("area");
    expect(header).toContain("pilot_status");

    for (let i = 1; i <= 30; i++) {
      const cols = lines[i]!.split(",");
      expect(cols[0]).toBe(String(i));
      expect(cols[1]).toBe(""); // blank café name (no fabricated data)
      expect(cols[3]).toBe(""); // blank contact reference
    }
  });

  it("has 4 template rows in edit-tracker.csv with Editor A/B assignments", () => {
    const raw = fs.readFileSync(path.join(docsDir, "edit-tracker.csv"), "utf8").trim();
    const lines = raw.split(/\r?\n/);
    expect(lines.length).toBe(5); // 1 header + 4 Reel rows
    expect(lines[1]).toContain("Editor A");
    expect(lines[2]).toContain("Editor B");
    expect(lines[3]).toContain("Editor A");
    expect(lines[4]).toContain("Editor B");
  });

  it("assigns Editor A to Reels 1 & 3 and Editor B to Reels 2 & 4 in four-reel-brief.md", () => {
    const content = fs.readFileSync(path.join(docsDir, "four-reel-brief.md"), "utf8");
    expect(content).toMatch(/Reel 1.*Editor A/s);
    expect(content).toMatch(/Reel 2.*Editor B/s);
    expect(content).toMatch(/Reel 3.*Editor A/s);
    expect(content).toMatch(/Reel 4.*Editor B/s);
    expect(content).toMatch(/reapproval/i);
  });
});
