import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/forgot-password-form";
import { getSupabasePublicConfig } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Reset Password",
  description: "Request a password reset link for your HouseHour owner or staff account.",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  const configured = !!getSupabasePublicConfig();

  return (
    <div className="mx-auto max-w-md px-4 sm:px-6 py-12 sm:py-16">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)] mb-2">
          Account recovery
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-normal tracking-tight text-[var(--ink)]">
          Reset your password
        </h1>
        <p className="mt-2 text-sm text-[var(--ink-muted)] leading-relaxed">
          Enter the email linked to your café account and we’ll send recovery instructions.
        </p>
      </div>
      <ForgotPasswordForm configured={configured} />
    </div>
  );
}
