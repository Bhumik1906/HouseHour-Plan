import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { parseRupeesToPaise } from "@/lib/finance";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const capSchema = z.object({
  fundingPeriodId: z.string().uuid(),
  newCapRupees: z.string().min(1),
});

export async function PATCH(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Storage not configured." }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { data: membership } = await supabase
    .from("outlet_members")
    .select("role, outlet_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership || membership.role !== "owner") {
    return NextResponse.json({ error: "Owner permission required." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = capSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Provide a valid funding period and rupee cap." }, { status: 400 });
  }

  const money = parseRupeesToPaise(parsed.data.newCapRupees, {
    allowZero: true,
    fieldLabel: "Budget cap",
  });
  if (!money.ok) {
    return NextResponse.json({ error: money.error }, { status: 400 });
  }

  const { data: updated, error } = await supabase.rpc("update_funding_cap", {
    p_outlet_id: membership.outlet_id,
    p_funding_period_id: parsed.data.fundingPeriodId,
    p_new_cap_paise: money.paise,
  });

  if (error) {
    const msg =
      error.message === "cap_below_commitments"
        ? "Cap cannot be lower than existing spent and reserved commitments."
        : "Could not update budget cap.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  return NextResponse.json({ fundingPeriod: updated });
}
