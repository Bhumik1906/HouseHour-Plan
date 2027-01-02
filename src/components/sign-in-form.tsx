"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2 } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

interface SignInFormProps {
  configured: boolean;
  nextPath: string;
  initialError?: string | null;
}

export function SignInForm({ configured, nextPath, initialError }: SignInFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(
    initialError === "callback_failed"
      ? "The sign-in link could not be verified. Please sign in again."
      : null
  );

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!configured) {
      setError(
        "Authentication is not configured in this environment yet. Set the Supabase environment variables to sign in."
      );
      return;
    }

    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }

    setPending(true);
    try {
      const supabase = createBrowserSupabaseClient();
      if (!supabase) {
        setError("Authentication client is unavailable in this environment.");
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (signInError) {
        setError("Sign-in failed. Check your email and password and try again.");
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch {
      setError("Could not reach the authentication service. Please retry.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="border border-[var(--border-strong)]/70 bg-[#FBFAF7] p-6 sm:p-8 rounded-[20px] space-y-5 shadow-[0_18px_40px_-30px_rgba(37,39,34,0.2)]"
    >
      {!configured && (
        <div
          role="note"
          className="border border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn-ink)] p-3.5 text-xs rounded-xl leading-relaxed"
        >
          <strong>Environment pending:</strong> Managed authentication is not connected in this
          environment yet. Owner and staff sign-in activates once Supabase credentials are
          configured.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-ink)] p-3.5 text-sm rounded-sm flex items-start gap-2.5"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="signin-email"
          className="block text-sm font-semibold text-[var(--ink)] mb-1.5"
        >
          Email address
        </label>
        <input
          id="signin-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full min-h-[46px] px-3.5 border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] text-sm rounded-xl focus:border-[var(--accent)] focus:bg-[#FBFAF7] transition-colors"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label
            htmlFor="signin-password"
            className="block text-sm font-semibold text-[var(--ink)]"
          >
            Password
          </label>
          <Link
            href="/forgot-password"
            className="text-xs font-semibold text-[var(--accent)] hover:underline underline-offset-4"
          >
            Forgot password?
          </Link>
        </div>
        <input
          id="signin-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full min-h-[46px] px-3.5 border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] text-sm rounded-xl focus:border-[var(--accent)] focus:bg-[#FBFAF7] transition-colors"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="hh-press inline-flex w-full items-center justify-center gap-2 min-h-[50px] px-6 bg-[var(--accent)] text-[var(--bg)] text-sm font-semibold rounded-full hover:bg-[var(--accent-hover)] disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {pending ? "Signing in…" : "Sign in"}
      </button>

      <p className="text-xs text-[var(--ink-muted)] leading-relaxed pt-2 border-t border-[var(--border)]">
        Pilot accounts are provisioned separately by HouseHour. No passwords are stored in the
        application code or shown publicly.
      </p>
    </form>
  );
}
