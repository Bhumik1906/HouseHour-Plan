import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { outletSetupSchema } from "@/lib/outlet-validation";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET() {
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

  const { data: memberships, error } = await supabase
    .from("outlet_members")
    .select(
      "role, outlet:outlets(id, name, location, timezone, quiet_period, created_at, updated_at)"
    )
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Could not load outlet details." },
      { status: 500 }
    );
  }

  return NextResponse.json({ memberships: memberships ?? [] });
}

export async function POST(request: NextRequest) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = outletSetupSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return NextResponse.json(
      { error: "Please check your café details.", fieldErrors },
      { status: 400 }
    );
  }

  const creationKey = parsed.data.creationKey ?? crypto.randomUUID();

  // Executes under ordinary authenticated user permissions; RPC enforces auth.uid() atomically.
  const { data: outlet, error } = await supabase.rpc("create_outlet_for_owner", {
    p_name: parsed.data.name,
    p_location: parsed.data.location,
    p_timezone: parsed.data.timezone,
    p_quiet_period: parsed.data.quietPeriod || null,
    p_creation_key: creationKey,
  });

  if (error) {
    if (error.code === "42501") {
      return NextResponse.json(
        { error: "Unable to claim or create an outlet with this request." },
        { status: 403 }
      );
    }
    if (error.code === "22023") {
      return NextResponse.json(
        { error: "One or more café fields are invalid." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Could not save your outlet right now. Please retry." },
      { status: 500 }
    );
  }

  return NextResponse.json({ outlet, role: "owner" }, { status: 201 });
}
