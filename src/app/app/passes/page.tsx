import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { PassesTable, type PassRecordRow } from "@/components/passes-table";

export const metadata: Metadata = {
  title: "Pass Records",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function PassesPage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) redirect("/sign-in");

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in?next=/app/passes");

  const { data: membership } = await supabase
    .from("outlet_members")
    .select("role, outlet_id, outlet:outlets(name)")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  // Strictly owner-only
  if (!membership?.outlet_id || membership.role !== "owner") {
    redirect("/app");
  }

  // Strictly exclude all credential hashes from client responses
  const { data: rawPasses } = await supabase
    .from("return_passes")
    .select(
      "id, cafe_name_snapshot, qualifying_purchase, reward_item, return_date, start_time_local, end_time_local, reward_cost_paise, status, claimed_at, redeemed_at, expired_at"
    )
    .eq("outlet_id", membership.outlet_id)
    .order("claimed_at", { ascending: false })
    .limit(200);

  const outletName = (membership.outlet as unknown as { name: string })?.name ?? "Your Café";

  return (
    <div className="mx-auto max-w-[1180px] px-5 sm:px-6 py-10 sm:py-12 space-y-8">
      <div className="pb-4 border-b border-[var(--border)]">
        <Link
          href="/app"
          className="text-xs font-semibold text-[var(--accent)] hover:underline underline-offset-4"
        >
          ← Back to outlet overview
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl font-normal text-[var(--ink)] mt-2">
          Pass management
        </h1>
        <p className="text-sm text-[var(--ink-muted)] mt-1">
          {outletName} · Reserved, redeemed, and expired pass records (latest 200). Raw pass
          tokens and hashes are never exposed to the browser.
        </p>
      </div>

      <PassesTable passes={(rawPasses ?? []) as PassRecordRow[]} />
    </div>
  );
}
