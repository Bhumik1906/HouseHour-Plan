import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { OutletRecord } from "@/lib/outlet-validation";

export const metadata: Metadata = {
  title: "Outlet Detail",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function OutletDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!uuidRegex.test(id)) {
    notFound();
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    redirect("/sign-in");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/sign-in?next=/app/outlets/${id}`);
  }

  // Strictly RLS-scoped: non-members receive null even if they guess an outlet UUID.
  const { data: outlet } = await supabase
    .from("outlets")
    .select("id, name, location, timezone, quiet_period, created_at, updated_at")
    .eq("id", id)
    .maybeSingle();

  if (!outlet) {
    notFound();
  }

  const record = outlet as OutletRecord;

  return (
    <div className="mx-auto max-w-2xl px-4 sm:px-6 py-12 space-y-6">
      <Link
        href="/app"
        className="text-sm font-medium text-[var(--accent)] hover:underline underline-offset-4"
      >
        ← Back to workspace
      </Link>
      <h1 className="font-display text-3xl font-normal text-[var(--ink)]">{record.name}</h1>
      <dl className="border-t border-b border-[var(--border)] divide-y divide-[var(--border)] text-sm">
        <div className="py-3 flex justify-between gap-4">
          <dt className="text-[var(--ink-muted)]">Location</dt>
          <dd className="font-medium text-[var(--ink)]">{record.location}</dd>
        </div>
        <div className="py-3 flex justify-between gap-4">
          <dt className="text-[var(--ink-muted)]">Time zone</dt>
          <dd className="font-medium text-[var(--ink)]">{record.timezone}</dd>
        </div>
        <div className="py-3 flex justify-between gap-4">
          <dt className="text-[var(--ink-muted)]">Quiet period</dt>
          <dd className="font-medium text-[var(--ink)]">
            {record.quiet_period || "Not specified"}
          </dd>
        </div>
      </dl>
    </div>
  );
}
