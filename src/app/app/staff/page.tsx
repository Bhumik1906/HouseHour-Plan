import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { StaffManager, type StaffMemberRow } from "@/components/staff-manager";

export const metadata: Metadata = {
  title: "Staff Access",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function StaffPage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) redirect("/sign-in");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in?next=/app/staff");

  const { data: membership } = await supabase
    .from("outlet_members")
    .select("role, outlet_id, outlet:outlets(name)")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership?.outlet_id || membership.role !== "owner") {
    redirect("/app");
  }

  const { data: members } = await supabase
    .from("outlet_members")
    .select("user_id, role, created_at")
    .eq("outlet_id", membership.outlet_id)
    .order("created_at", { ascending: true });

  const outletName = (membership.outlet as unknown as { name: string })?.name ?? "Your Café";

  return (
    <div className="mx-auto max-w-3xl px-5 sm:px-6 py-10 sm:py-12 space-y-8">
      <div className="pb-4 border-b border-[var(--border)]">
        <Link
          href="/app"
          className="text-xs font-semibold text-[var(--accent)] hover:underline underline-offset-4"
        >
          ← Back to outlet overview
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl font-normal text-[var(--ink)] mt-2">
          Staff &amp; permissions
        </h1>
        <p className="text-sm text-[var(--ink-muted)] mt-1">
          {outletName} · Staff accounts can only access the counter desk. Budgets, offers,
          passes, and reports remain strictly owner-only.
        </p>
      </div>

      <StaffManager
        members={(members ?? []) as StaffMemberRow[]}
        currentUserId={user.id}
      />
    </div>
  );
}
