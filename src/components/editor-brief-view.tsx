"use client";

import { useState } from "react";
import { Check, Copy, Printer } from "lucide-react";
import type { EditorBriefOutput } from "@/lib/editor-brief";

export function EditorBriefView({ brief }: { brief: EditorBriefOutput }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(brief.markdownText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      <div
        role="status"
        className={`p-4 rounded-sm border text-sm font-semibold ${
          brief.isDraft
            ? "bg-[var(--danger-bg)] border-[var(--danger-border)] text-[var(--danger-ink)]"
            : brief.requiresReview
              ? "bg-[var(--warn-bg)] border-[var(--warn-border)] text-[var(--warn-ink)]"
              : "bg-[var(--accent-tint)] border-[var(--accent)] text-[var(--accent)]"
        }`}
      >
        <p>{brief.headlineBanner}</p>
        <p className="text-xs font-normal mt-1">{brief.issuanceNotice}</p>
      </div>

      <div className="flex flex-wrap gap-2 print:hidden">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 min-h-[42px] px-4 bg-[var(--accent)] text-[#FAF9F6] text-xs sm:text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)]"
        >
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          {copied ? "Copied brief" : "Copy brief text"}
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 min-h-[42px] px-4 border border-[var(--ink)] text-xs sm:text-sm font-medium text-[var(--ink)] rounded-sm hover:bg-[var(--surface)]"
        >
          <Printer className="h-4 w-4" />
          Print brief
        </button>
      </div>

      <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed border border-[var(--border)] bg-[var(--surface-raised)] p-5 sm:p-7 rounded-sm text-[var(--ink)]">
        {brief.markdownText}
      </pre>
    </div>
  );
}
