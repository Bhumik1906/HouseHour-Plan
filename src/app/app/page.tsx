import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, LogOut } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { OutletSettingsForm, OutletSetupForm } from "@/components/outlet-forms";
import type { OutletRecord, OutletRole } from "@/lib/outlet-validation";

export const metadata: Metadata = {
  title: "Outlet Workspace",
  description: "Authenticated HouseHour owner outlet setup and staff counter walkthrough.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface MembershipRow {
  role: OutletRole;
  outlet: OutletRecord | null;
}

export default async function AppHomePage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    redirect("/sign-in");
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    redirect("/sign-in?next=/app");
  }

  // Strictly uses ordinary authenticated user permissions (enforced by PostgreSQL RLS).
  const { data: rawMemberships } = await supabase
    .from("outlet_members")
    .select(
      "role, outlet:outlets(id, name, location, timezone, quiet_period, created_at, updated_at)"
    )
    .eq("user_id", user.id);

  const memberships = (rawMemberships ?? []) as unknown as MembershipRow[];
  const activeMembership = memberships.find((m) => m.outlet !== null) ?? null;

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-10 sm:py-14 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-[var(--border)]">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--accent)] mb-1">
            {activeMembership
              ? activeMembership.role === "owner"
                ? "Owner workspace"
                : "Staff view (read-only)"
              : "First-time setup"}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-normal text-[var(--ink)]">
            {activeMembership?.outlet ? activeMembership.outlet.name : "Your café outlet"}
          </h1>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            Signed in as <span className="font-medium text-[var(--ink)]">{user.email}</span>
          </p>
        </div>

        <form action="/auth/sign-out" method="post">
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 border border-[var(--border-strong)] text-xs sm:text-sm font-medium text-[var(--ink)] rounded-sm hover:bg-[var(--surface)]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </form>
      </div>

      {/* Case 1: Owner without an outlet yet */}
      {!activeMembership?.outlet && <OutletSetupForm />}

      {/* Case 2: Owner with saved outlet */}
      {activeMembership?.outlet && activeMembership.role === "owner" && (
        <div className="space-y-6">
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 border border-[var(--border)] bg-[var(--surface)]/60 p-5 rounded-sm text-sm">
            <div>
              <dt className="text-xs text-[var(--ink-muted)]">Neighbourhood / city</dt>
              <dd className="font-medium text-[var(--ink)] mt-0.5">
                {activeMembership.outlet.location}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--ink-muted)]">Time zone</dt>
              <dd className="font-medium text-[var(--ink)] mt-0.5 tabular-nums">
                {activeMembership.outlet.timezone}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--ink-muted)]">Quiet period</dt>
              <dd className="font-medium text-[var(--ink)] mt-0.5">
                {activeMembership.outlet.quiet_period || "Not specified yet"}
              </dd>
            </div>
          </dl>

          <OutletSettingsForm outlet={activeMembership.outlet} />

          {/* Honest empty state — zero fictional metrics */}
          <div className="border border-dashed border-[var(--border-strong)] bg-[var(--bg)] p-6 rounded-sm space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Campaign &amp; report status
            </p>
            <h2 className="font-display text-xl text-[var(--ink)]">
              No live campaigns or performance data yet
            </h2>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
              Phase 1 saves your outlet setup and validates the offer. Live campaign creation,
              pass issuance and redemption reporting are not active in this release.
            </p>
            <div className="pt-2">
              <Link
                href="/demo"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)] hover:underline underline-offset-4 min-h-[40px]"
              >
                Open the separate Wednesday demo (fictional café)
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Case 3: Staff member (read-only) */}
      {activeMembership?.outlet && activeMembership.role === "staff" && (
        <div className="space-y-6">
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 border border-[var(--border)] bg-[var(--surface)]/60 p-5 rounded-sm text-sm">
            <div>
              <dt className="text-xs text-[var(--ink-muted)]">Assigned café</dt>
              <dd className="font-medium text-[var(--ink)] mt-0.5">
                {activeMembership.outlet.name}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--ink-muted)]">Location</dt>
              <dd className="font-medium text-[var(--ink)] mt-0.5">
                {activeMembership.outlet.location}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[var(--ink-muted)]">Quiet period</dt>
              <dd className="font-medium text-[var(--ink)] mt-0.5">
                {activeMembership.outlet.quiet_period || "Ask your owner"}
              </dd>
            </div>
          </dl>

          <section className="border border-[var(--border)] bg-[var(--surface-raised)] p-6 rounded-sm space-y-4">
            <h2 className="font-display text-2xl font-normal text-[var(--ink)]">
              Counter walkthrough
            </h2>
            <p className="text-sm text-[var(--ink-muted)] leading-relaxed">
              Staff accounts can view your assigned café and this checklist. Settings, role
              assignments and pilot enquiries are restricted to owners and HouseHour admin.
            </p>
            <ol className="space-y-3 text-sm text-[var(--ink)] list-decimal list-inside">
              <li>
                <strong>After a guest pays:</strong> show the café’s return cue card so they can
                save the pass for the announced Wednesday window. Never promise a free item for
                watching a Reel alone.
              </li>
              <li>
                <strong>On the return Wednesday:</strong> check that the current time is inside
                the announced window (for example, 2:00 pm inclusive to 5:00 pm exclusive IST).
              </li>
              <li>
                <strong>Confirm the qualifying purchase:</strong> verify the required drinks are
                billed before handing over the reward. One pass covers one reward only.
              </li>
            </ol>
            <p className="text-xs text-[var(--ink-muted)] pt-3 border-t border-[var(--border)]">
              Note: live pass verification and scanning are not enabled in Phase 1.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
