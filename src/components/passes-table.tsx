"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { formatPaiseToINR } from "@/lib/pricing";
import { formatIstDate, formatWindowRangeIst } from "@/lib/schedule";

export interface PassRecordRow {
  id: string;
  cafe_name_snapshot: string;
  qualifying_purchase: string;
  reward_item: string;
  return_date: string;
  start_time_local: string;
  end_time_local: string;
  reward_cost_paise: number;
  status: "active" | "used" | "expired" | "corrected";
  claimed_at: string;
  redeemed_at: string | null;
  expired_at: string | null;
}

const STATUS_FILTERS = [
  { id: "all", label: "All" },
  { id: "active", label: "Active / Reserved" },
  { id: "used", label: "Redeemed" },
  { id: "expired", label: "Expired" },
  { id: "corrected", label: "Corrected" },
] as const;

const STATUS_BADGE: Record<PassRecordRow["status"], { label: string; className: string }> = {
  active: { label: "Reserved", className: "bg-[var(--accent-tint)] text-[var(--accent)]" },
  used: { label: "Redeemed", className: "bg-[var(--ok-bg)] text-[var(--ok-ink)]" },
  expired: { label: "Expired", className: "bg-[var(--surface)] text-[var(--ink-muted)]" },
  corrected: { label: "Corrected", className: "bg-[var(--warn-bg)] text-[var(--warn-ink)]" },
};

export function PassesTable({ passes }: { passes: PassRecordRow[] }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTERS)[number]["id"]>("all");

  const counts = useMemo(() => {
    const out = { all: passes.length, active: 0, used: 0, expired: 0, corrected: 0 };
    for (const p of passes) {
      out[p.status] += 1;
    }
    return out;
  }, [passes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return passes.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.id.toLowerCase().includes(q) ||
        p.reward_item.toLowerCase().includes(q) ||
        p.qualifying_purchase.toLowerCase().includes(q) ||
        p.return_date.includes(q) ||
        p.status.includes(q)
      );
    });
  }, [passes, query, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Search + filter pills */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter passes by status">
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(f.id)}
                className={`hh-press min-h-[38px] px-3.5 rounded-full text-xs sm:text-sm font-semibold border transition-colors tabular-nums ${
                  active
                    ? "bg-[var(--ink)] text-[var(--bg)] border-[var(--ink)]"
                    : "bg-[var(--bg)] text-[var(--ink-muted)] border-[var(--border-strong)] hover:text-[var(--ink)]"
                }`}
              >
                {f.label} ({counts[f.id]})
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:max-w-xs">
          <Search
            className="h-4 w-4 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search reward, date, or ID…"
            aria-label="Search pass records"
            className="w-full min-h-[42px] pl-9 pr-3 border border-[var(--border-strong)] bg-[var(--surface-raised)] text-sm rounded-full focus:border-[var(--accent)]"
          />
        </div>
      </div>

      {/* Honest empty state */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--surface-soft)] p-8 text-center space-y-2">
          <p className="font-display text-2xl font-normal text-[var(--ink)]">
            {passes.length === 0 ? "No passes saved yet" : "No matching passes"}
          </p>
          <p className="text-sm text-[var(--ink-muted)] max-w-md mx-auto">
            {passes.length === 0
              ? "Pass records appear here automatically once guests save invitations issued from your Counter Desk."
              : "Try clearing your search or switching status filters."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--surface-raised)]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border)] bg-[var(--surface-soft)] text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              <tr>
                <th className="px-4 py-3">Return window</th>
                <th className="px-4 py-3">Offer terms</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Reward cost</th>
                <th className="px-4 py-3">Activity (IST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filtered.map((p) => {
                const badge = STATUS_BADGE[p.status];
                return (
                  <tr key={p.id} className="hover:bg-[var(--bg)]/60">
                    <td className="px-4 py-3.5 whitespace-nowrap tabular-nums">
                      <p className="font-semibold text-[var(--ink)]">
                        {formatIstDate(p.return_date)}
                      </p>
                      <p className="text-xs text-[var(--ink-muted)]">
                        {formatWindowRangeIst(p.start_time_local, p.end_time_local)}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-medium text-[var(--ink)]">{p.reward_item}</p>
                      <p className="text-xs text-[var(--ink-muted)]">
                        with {p.qualifying_purchase}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold tabular-nums whitespace-nowrap text-[var(--ink)]">
                      {formatPaiseToINR(Number(p.reward_cost_paise))}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--ink-muted)] tabular-nums whitespace-nowrap">
                      {p.redeemed_at
                        ? `Redeemed ${new Date(p.redeemed_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`
                        : p.expired_at
                          ? `Expired ${new Date(p.expired_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`
                          : `Saved ${new Date(p.claimed_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
