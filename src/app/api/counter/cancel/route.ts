import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const cancelSchema = z.object({
  invitationId: z.string().uuid(),
});

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return NextResponse.json({ error: "Storage not configured." }, { status: 503 });

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { data: membership } = await supabase
    .from("outlet_members")
    .select("outlet_id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership?.outlet_id) {
    return NextResponse.json({ error: "No assigned outlet." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = cancelSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid invitation ID." }, { status: 400 });
  }

  const { error } = await supabase.rpc("cancel_pass_invitation", {
    p_outlet_id: membership.outlet_id,
    p_invitation_id: parsed.data.invitationId,
  });

  if (error) {
    return NextResponse.json(
      { error: "Invitation was already used, expired, or cancelled." },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
