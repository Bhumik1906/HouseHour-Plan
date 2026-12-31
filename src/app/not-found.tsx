import Link from "next/link";
import { brandConfig } from "@/lib/brand";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 sm:px-6 py-24 text-center space-y-5">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
        {brandConfig.name} · 404
      </p>
      <h1 className="font-display text-4xl sm:text-5xl font-normal text-[var(--ink)]">
        We couldn’t find that page.
      </h1>
      <p className="text-sm sm:text-base text-[var(--ink-muted)] leading-relaxed">
        If you opened a private outlet link, make sure you are signed in to an account with
        access to that café.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <Link
          href="/"
          className="hh-press inline-flex items-center justify-center min-h-[46px] px-6 bg-[var(--accent)] text-[var(--bg)] text-sm font-semibold rounded-full hover:bg-[var(--accent-hover)]"
        >
          Back to home
        </Link>
        <Link
          href="/demo"
          className="hh-press inline-flex items-center justify-center min-h-[46px] px-6 border border-[var(--ink)] text-[var(--ink)] text-sm font-medium rounded-full hover:bg-[var(--surface)]"
        >
          Try the demo
        </Link>
      </div>
    </div>
  );
}
