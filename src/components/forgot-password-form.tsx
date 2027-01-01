"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export function ForgotPasswordForm({ configured }: { configured: boolean }) {
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!configured) {
      setError(
        "Managed authentication is not configured in this environment yet. Set Supabase environment variables to enable password recovery emails."
      );
      return;
    }

    const trimmed = email.trim().toLowerCase();
    if (!trimmed || !trimmed.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }

    setPending(true);
    try {
      const supabase = createBrowserSupabaseClient();
      if (!supabase) {
        setError("Authentication client is unavailable in this environment.");
        return;
      }

      const redirectTo = `${window.location.origin}/auth/callback?type=recovery`;
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(trimmed, {
        redirectTo,
      });

      if (resetError) {
        setError("Could not send recovery instructions right now. Please try again shortly.");
        return;
      }

      // Generic confirmation prevents account enumeration
      setSent(true);
    } catch {
      setError("Could not reach the authentication service. Please retry.");
    } finally {
      setPending(false);
    }
  }

  if (sent) {
    return (
      <div
        role="status"
        className="border border-[var(--jade)]/40 bg-[var(--ok-bg)] text-[var(--ok-ink)] p-6 rounded-xl space-y-3"
      >
        <div className="flex items-start gap-2.5">
          <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-normal">Check your inbox</h2>
            <p className="text-sm leading-relaxed">
              If an active account matches that email, a password reset link has been sent.
              Follow the link to choose a new password.
            </p>
          </div>
        </div>
        <Link
          href="/sign-in"
          className="inline-flex items-center min-h-[40px] text-sm font-semibold underline underline-offset-4"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="border border-[var(--border)] bg-[var(--surface-raised)] p-5 sm:p-8 rounded-xl space-y-5"
    >
      {!configured && (
        <div
          role="note"
          className="border border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn-ink)] p-3.5 text-xs rounded-lg leading-relaxed"
        >
          <strong>Environment pending:</strong> Managed authentication is not connected to this
          build yet. Recovery links activate once isolated Supabase credentials are configured.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-ink)] p-3.5 text-sm rounded-lg flex items-start gap-2.5"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="reset-email"
          className="block text-sm font-semibold text-[var(--ink)] mb-1.5"
        >
          Account email address
        </label>
        <input
          id="reset-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full min-h-[46px] px-3.5 border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] text-sm rounded-lg focus:border-[var(--accent)]"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="hh-press inline-flex w-full items-center justify-center gap-2 min-h-[50px] px-6 bg-[var(--accent)] text-[var(--bg)] text-sm font-semibold rounded-full hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {pending ? "Sending link…" : "Send reset link"}
      </button>

      <p className="text-center text-xs text-[var(--ink-muted)] pt-2 border-t border-[var(--border)]">
        <Link href="/sign-in" className="font-semibold text-[var(--accent)] hover:underline underline-offset-4">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
