import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const correctionSchema = z.object({
  passId: z.string().uuid(),
  reason: z.string().trim().min(5, "Provide a clear reason (at least 5 characters).").max(500),
  returnFunds: z.boolean().default(false),
});

export async function POST(request: NextRequest) {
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
    return NextResponse.json({ error: "Only the outlet owner can record corrections." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = correctionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid correction." }, { status: 400 });
  }

  const { data: correction, error } = await supabase.rpc("record_owner_correction", {
    p_outlet_id: membership.outlet_id,
    p_pass_id: parsed.data.passId,
    p_reason: parsed.data.reason,
    p_return_funds: parsed.data.returnFunds,
  });

  if (error) {
    return NextResponse.json(
      { error: "Could not record correction. Check pass ownership and reason." },
      { status: error.code === "42501" ? 403 : 400 }
    );
  }

  return NextResponse.json({ correction }, { status: 201 });
}
