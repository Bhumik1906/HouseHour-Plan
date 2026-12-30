import Link from "next/link";
import { brandConfig } from "@/lib/brand";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 sm:px-6 py-20 text-center space-y-5">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
        {brandConfig.name} · 404
      </p>
      <h1 className="font-display text-4xl font-normal text-[var(--ink)]">
        We couldn’t find that page.
      </h1>
      <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
        If you opened a private outlet link, make sure you are signed in to an account with
        access to that café.
      </p>
      <div className="flex items-center justify-center gap-3 pt-2">
        <Link
          href="/"
          className="inline-flex items-center justify-center min-h-[44px] px-5 bg-[var(--accent)] text-[#FAF9F6] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)]"
        >
          Back to home
        </Link>
        <Link
          href="/demo"
          className="inline-flex items-center justify-center min-h-[44px] px-5 border border-[var(--ink)] text-[var(--ink)] text-sm font-medium rounded-sm hover:bg-[var(--surface)]"
        >
          Try the demo
        </Link>
      </div>
    </div>
  );
}
