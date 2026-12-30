import { NextResponse, type NextRequest } from "next/server";
import { outletUpdateSchema } from "@/lib/outlet-validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const uuidRegex =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!uuidRegex.test(id)) {
    return NextResponse.json({ error: "Invalid outlet identifier." }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Authentication storage is not configured in this environment." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { data: membership, error: memberError } = await supabase
    .from("outlet_members")
    .select("role")
    .eq("outlet_id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (memberError || !membership) {
    return NextResponse.json({ error: "Outlet not found." }, { status: 404 });
  }

  const { data: outlet, error: outletError } = await supabase
    .from("outlets")
    .select("id, name, location, timezone, quiet_period, created_at, updated_at")
    .eq("id", id)
    .maybeSingle();

  if (outletError || !outlet) {
    return NextResponse.json({ error: "Outlet not found." }, { status: 404 });
  }

  return NextResponse.json({ outlet, role: membership.role });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!uuidRegex.test(id)) {
    return NextResponse.json({ error: "Invalid outlet identifier." }, { status: 400 });
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Authentication storage is not configured in this environment." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  // Server-side membership & role verification (defense in depth alongside PostgreSQL RLS).
  const { data: membership } = await supabase
    .from("outlet_members")
    .select("role")
    .eq("outlet_id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership) {
    return NextResponse.json({ error: "Outlet not found." }, { status: 404 });
  }

  if (membership.role !== "owner") {
    return NextResponse.json(
      { error: "Only the outlet owner can update café settings." },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = outletUpdateSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return NextResponse.json(
      { error: "Please check your café settings.", fieldErrors },
      { status: 400 }
    );
  }

  // Explicitly pick only permitted columns; RLS independently enforces is_outlet_owner(id).
  const { data: outlet, error: updateError } = await supabase
    .from("outlets")
    .update({
      name: parsed.data.name,
      location: parsed.data.location,
      timezone: parsed.data.timezone,
      quiet_period: parsed.data.quietPeriod || null,
    })
    .eq("id", id)
    .select("id, name, location, timezone, quiet_period, created_at, updated_at")
    .maybeSingle();

  if (updateError) {
    return NextResponse.json(
      { error: "Could not save changes. Please retry." },
      { status: 500 }
    );
  }

  if (!outlet) {
    return NextResponse.json(
      { error: "You do not have permission to update this outlet." },
      { status: 403 }
    );
  }

  return NextResponse.json({ outlet, role: "owner" });
}
