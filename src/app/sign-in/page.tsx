import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { SignInForm } from "@/components/sign-in-form";
import { getSupabasePublicConfig } from "@/lib/supabase/env";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Owner & Staff Sign-in",
  description: "Sign in to manage your café outlet setup or view the counter walkthrough.",
};

function safeNext(raw: string | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) {
    return "/app";
  }
  return raw;
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const nextPath = safeNext(params.next);
  const configured = !!getSupabasePublicConfig();

  if (configured) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        redirect(nextPath);
      }
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 sm:px-6 py-12 sm:py-16">
      <div className="mb-8">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#4F5544] mb-2">
          Authenticated workspace
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-normal tracking-tight text-[#252722]">
          Owner &amp; staff sign-in
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-[#5A5D54] leading-relaxed">
          Sign in to manage your café’s quiet-hour offer, reward budget, or counter desk.
        </p>
      </div>

      <SignInForm
        configured={configured}
        nextPath={nextPath}
        initialError={params.error}
      />

      <p className="mt-6 text-center text-xs text-[var(--ink-muted)]">
        Just exploring?{" "}
        <Link
          href="/demo"
          className="font-semibold text-[var(--accent)] hover:underline underline-offset-4"
        >
          Open the Wednesday demo
        </Link>{" "}
        (no sign-in required).
      </p>
    </div>
  );
}
