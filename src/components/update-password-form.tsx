"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

export function UpdatePasswordForm({ configured }: { configured: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!configured) {
      setError("Authentication is not configured in this environment yet.");
      return;
    }
    if (password.length < 10) {
      setError("Use a strong password of at least 10 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Both password fields must match.");
      return;
    }

    setPending(true);
    try {
      const supabase = createBrowserSupabaseClient();
      if (!supabase) {
        setError("Authentication client is unavailable in this environment.");
        return;
      }

      const { error: updateErr } = await supabase.auth.updateUser({ password });
      if (updateErr) {
        setError("Could not update password. Your recovery link may have expired — request a new one.");
        return;
      }

      setDone(true);
      setTimeout(() => {
        router.push("/app");
        router.refresh();
      }, 1000);
    } catch {
      setError("Could not reach the authentication service. Please retry.");
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <div
        role="status"
        className="border border-[var(--jade)]/40 bg-[var(--ok-bg)] text-[var(--ok-ink)] p-6 rounded-xl flex items-center gap-3 text-sm font-semibold"
      >
        <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
        Password updated — opening your workspace…
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="border border-[var(--border)] bg-[var(--surface-raised)] p-5 sm:p-8 rounded-xl space-y-5"
    >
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
          htmlFor="new-password"
          className="block text-sm font-semibold text-[var(--ink)] mb-1.5"
        >
          New password
        </label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          required
          minLength={10}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full min-h-[46px] px-3.5 border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] text-sm rounded-lg focus:border-[var(--accent)]"
        />
        <p className="mt-1 text-xs text-[var(--ink-muted)]">Minimum 10 characters.</p>
      </div>

      <div>
        <label
          htmlFor="confirm-password"
          className="block text-sm font-semibold text-[var(--ink)] mb-1.5"
        >
          Confirm new password
        </label>
        <input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          className="w-full min-h-[46px] px-3.5 border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] text-sm rounded-lg focus:border-[var(--accent)]"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="hh-press inline-flex w-full items-center justify-center gap-2 min-h-[50px] px-6 bg-[var(--accent)] text-[var(--bg)] text-sm font-semibold rounded-full hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {pending ? "Updating password…" : "Save new password"}
      </button>
    </form>
  );
}
