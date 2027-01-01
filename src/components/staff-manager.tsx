"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, Trash2, UserPlus } from "lucide-react";

export interface StaffMemberRow {
  user_id: string;
  role: "owner" | "staff";
  created_at: string;
}

export function StaffManager({
  members,
  currentUserId,
}: {
  members: StaffMemberRow[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"staff" | "owner">("staff");
  const [pending, setPending] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function assignMember(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setPending(true);

    try {
      const res = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), role }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not assign staff access.");
        return;
      }
      setNotice("Access assigned successfully.");
      setEmail("");
      router.refresh();
    } catch {
      setError("Network error. Please retry.");
    } finally {
      setPending(false);
    }
  }

  async function removeMember(userId: string) {
    setError(null);
    setNotice(null);
    setRemovingId(userId);
    try {
      const res = await fetch("/api/staff", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Could not disable access.");
        return;
      }
      setNotice("Outlet access removed.");
      router.refresh();
    } catch {
      setError("Network error. Please retry.");
    } finally {
      setRemovingId(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* Add staff form */}
      <form
        onSubmit={assignMember}
        className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <UserPlus className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
          <h2 className="font-display text-2xl font-normal text-[var(--ink)]">
            Assign team member
          </h2>
        </div>

        {error && (
          <div
            role="alert"
            className="border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-ink)] p-3 text-sm rounded-lg flex items-start gap-2"
          >
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div
            role="status"
            className="border border-[var(--jade)]/35 bg-[var(--ok-bg)] text-[var(--ok-ink)] p-3 text-sm rounded-lg flex items-center gap-2"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
          <div className="sm:col-span-6">
            <label
              htmlFor="staff-email"
              className="block text-xs font-semibold text-[var(--ink)] mb-1.5"
            >
              Provisioned account email
            </label>
            <input
              id="staff-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="counter@yourcafe.in"
              className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-lg"
            />
          </div>

          <div className="sm:col-span-3">
            <label
              htmlFor="staff-role"
              className="block text-xs font-semibold text-[var(--ink)] mb-1.5"
            >
              Role
            </label>
            <select
              id="staff-role"
              value={role}
              onChange={(e) => setRole(e.target.value as "staff" | "owner")}
              className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-lg"
            >
              <option value="staff">Staff (Counter only)</option>
              <option value="owner">Owner (Full access)</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={pending}
              className="hh-press w-full inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 bg-[var(--accent)] text-[var(--bg)] text-sm font-semibold rounded-full hover:bg-[var(--accent-hover)] disabled:opacity-60"
            >
              {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Assign
            </button>
          </div>
        </div>
      </form>

      {/* Current members */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-raised)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--border)] bg-[var(--surface-soft)]">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Active outlet members ({members.length})
          </h3>
        </div>
        <ul className="divide-y divide-[var(--border)]">
          {members.map((m) => (
            <li
              key={m.user_id}
              className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 text-sm"
            >
              <div className="space-y-0.5">
                <p className="font-mono text-xs sm:text-sm text-[var(--ink)]">
                  {m.user_id}
                  {m.user_id === currentUserId ? " (you)" : ""}
                </p>
                <p className="text-xs text-[var(--ink-muted)] capitalize">
                  {m.role} · Added{" "}
                  {new Date(m.created_at).toLocaleDateString("en-IN", {
                    timeZone: "Asia/Kolkata",
                  })}
                </p>
              </div>
              <button
                type="button"
                disabled={removingId === m.user_id}
                onClick={() => removeMember(m.user_id)}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-full border border-[var(--danger-border)] text-xs font-semibold text-[var(--danger-ink)] hover:bg-[var(--danger-bg)] disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
