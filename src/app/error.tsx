"use client";

import Link from "next/link";
import { useEffect } from "react";
import { brandConfig } from "@/lib/brand";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log minimal non-sensitive digest only.
    if (error.digest) {
      console.error("HouseHour UI error digest:", error.digest);
    }
  }, [error.digest]);

  return (
    <div className="mx-auto max-w-lg px-5 py-24 text-center space-y-5">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
        {brandConfig.name}
      </p>
      <h1 className="font-display text-3xl sm:text-5xl font-normal text-[var(--ink)]">
        Something went wrong.
      </h1>
      <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
        No recorded passes or budget balances were modified by this display error. You can
        safely retry or return home.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={reset}
          className="hh-press inline-flex items-center justify-center min-h-[46px] px-6 bg-[var(--accent)] text-[var(--bg)] text-sm font-semibold rounded-full hover:bg-[var(--accent-hover)]"
        >
          Try again
        </button>
        <Link
          href="/"
          className="hh-press inline-flex items-center justify-center min-h-[46px] px-6 border border-[var(--ink)] text-[var(--ink)] text-sm font-medium rounded-full hover:bg-[var(--surface)]"
        >
          Back to home
        </Link>
      </div>
    </div>
  );
}
