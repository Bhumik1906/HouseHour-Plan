"use client";

import { useState } from "react";
import { Pause, Play } from "lucide-react";

const ITEMS = [
  "Quiet-hour return passes",
  "90-second single-use invites",
  "Hard owner-approved caps",
  "Integer-paise budget ledger",
  "No app or phone number",
  "QR & backup-code scanning",
  "Automatic IST expiry",
  "Matched-window reports",
  "Optional Studio editing",
] as const;

/**
 * Minimal GPU-only horizontal marquee strip with hover-pause, accessible
 * pause/play toggle, and automatic prefers-reduced-motion freeze.
 */
export function MarqueeStrip({ tone = "light" }: { tone?: "light" | "dark" }) {
  const [paused, setPaused] = useState(false);

  const isDark = tone === "dark";

  return (
    <div
      className={`hh-marquee-root relative w-full overflow-hidden border-y ${
        isDark
          ? "bg-[#252722] border-[rgba(244,241,234,0.12)] text-[#F4F1EA]"
          : "bg-[#EDE9E0]/85 border-[var(--border)] text-[#252722]"
      }`}
      aria-label="HouseHour key capabilities"
    >
      <div className="flex items-center">
        <div className="flex-1 overflow-hidden py-[14px]">
          <div className="hh-marquee-track" data-paused={paused ? "true" : "false"}>
            {[0, 1].map((dup) => (
              <div
                key={dup}
                aria-hidden={dup === 1 ? "true" : undefined}
                className="flex items-center gap-[32px] pr-[32px] shrink-0"
              >
                {ITEMS.map((item) => (
                  <span
                    key={`${dup}-${item}`}
                    className={`inline-flex items-center gap-[12px] text-[12.5px] font-medium tracking-[0.04em] whitespace-nowrap ${
                      isDark ? "text-[#F4F1EA]/78" : "text-[#5A5D54]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`h-[4px] w-[4px] rounded-full shrink-0 ${
                        isDark ? "bg-[#C78968]" : "bg-[#A87153]"
                      }`}
                    />
                    {item}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPaused((v) => !v)}
          aria-pressed={paused}
          aria-label={paused ? "Resume marquee" : "Pause marquee"}
          className={`shrink-0 inline-flex items-center justify-center h-[34px] w-[34px] mr-[14px] rounded-full border transition-colors ${
            isDark
              ? "border-[rgba(244,241,234,0.2)] text-[#F4F1EA]/80 hover:border-[#F4F1EA]"
              : "border-[var(--border-strong)] bg-[#FBFAF7]/80 text-[#5A5D54] hover:border-[#252722] hover:text-[#252722]"
          }`}
        >
          {paused ? (
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}
