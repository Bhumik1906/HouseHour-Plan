import type { Metadata } from "next";
import { UpdatePasswordForm } from "@/components/update-password-form";
import { getSupabasePublicConfig } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Choose New Password",
  robots: { index: false, follow: false },
};

export default function UpdatePasswordPage() {
  return (
    <div className="mx-auto max-w-md px-4 sm:px-6 py-12 sm:py-16">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)] mb-2">
          Account recovery
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-normal tracking-tight text-[var(--ink)]">
          Set a new password
        </h1>
        <p className="mt-2 text-sm text-[var(--ink-muted)] leading-relaxed">
          Choose a strong password for your HouseHour workspace account.
        </p>
      </div>
      <UpdatePasswordForm configured={!!getSupabasePublicConfig()} />
    </div>
  );
}
