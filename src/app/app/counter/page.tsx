import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { CounterConsole } from "@/components/counter-console";

export const metadata: Metadata = {
  title: "Counter Desk",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function CounterPage() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) redirect("/sign-in");

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in?next=/app/counter");

  const { data: membership } = await supabase
    .from("outlet_members")
    .select("role, outlet:outlets(name)")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership?.outlet) {
    redirect("/app");
  }

  const outletName = (membership.outlet as unknown as { name: string }).name;
  return <CounterConsole outletName={outletName} />;
}
