import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient, createServiceRoleSupabaseClient } from "@/lib/supabase/server";

const addSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(160),
  role: z.enum(["staff", "owner"]).default("staff"),
});

const deleteSchema = z.object({
  userId: z.string().uuid(),
});

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate",
  "Referrer-Policy": "no-referrer",
};

async function requireOwnerMembership() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { error: "Authentication service unavailable.", status: 503 as const };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Authentication required.", status: 401 as const };

  const { data: membership } = await supabase
    .from("outlet_members")
    .select("outlet_id, role")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  if (!membership?.outlet_id || membership.role !== "owner") {
    return { error: "Owner permission required.", status: 403 as const };
  }

  return { supabase, user, outletId: membership.outlet_id as string };
}

export async function GET() {
  const auth = await requireOwnerMembership();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status, headers: NO_STORE_HEADERS });
  }

  const { data: members, error } = await auth.supabase
    .from("outlet_members")
    .select("user_id, role, created_at")
    .eq("outlet_id", auth.outletId)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: "Could not load staff list." }, { status: 500, headers: NO_STORE_HEADERS });
  }

  return NextResponse.json({ members: members ?? [] }, { status: 200, headers: NO_STORE_HEADERS });
}

export async function POST(request: NextRequest) {
  const auth = await requireOwnerMembership();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status, headers: NO_STORE_HEADERS });
  }

  const admin = createServiceRoleSupabaseClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Staff assignment requires service-role configuration in this environment." },
      { status: 503, headers: NO_STORE_HEADERS }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const parsed = addSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Enter a valid staff email address." }, { status: 400, headers: NO_STORE_HEADERS });
  }

  // Look up existing provisioned Supabase Auth user by email (no passwords created/hardcoded here)
  const { data: listData, error: listErr } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });

  if (listErr) {
    return NextResponse.json({ error: "Could not verify user account." }, { status: 500, headers: NO_STORE_HEADERS });
  }

  const targetUser = listData.users.find(
    (u) => u.email?.toLowerCase() === parsed.data.email
  );
  if (!targetUser) {
    return NextResponse.json(
      { error: "No provisioned HouseHour account matches that email yet. Provision the user in Supabase Auth first." },
      { status: 404, headers: NO_STORE_HEADERS }
    );
  }

  const { error: upsertErr } = await admin.from("outlet_members").upsert(
    {
      outlet_id: auth.outletId,
      user_id: targetUser.id,
      role: parsed.data.role,
    },
    { onConflict: "outlet_id,user_id" }
  );

  if (upsertErr) {
    return NextResponse.json({ error: "Could not assign staff access." }, { status: 500, headers: NO_STORE_HEADERS });
  }

  return NextResponse.json(
    { ok: true, userId: targetUser.id, role: parsed.data.role },
    { status: 201, headers: NO_STORE_HEADERS }
  );
}

export async function DELETE(request: NextRequest) {
  const auth = await requireOwnerMembership();
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status, headers: NO_STORE_HEADERS });
  }

  const admin = createServiceRoleSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service unavailable." }, { status: 503, headers: NO_STORE_HEADERS });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400, headers: NO_STORE_HEADERS });
  }

  const parsed = deleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid member identifier." }, { status: 400, headers: NO_STORE_HEADERS });
  }

  // Prevent locking out the outlet by removing the last owner
  const { data: owners } = await admin
    .from("outlet_members")
    .select("user_id")
    .eq("outlet_id", auth.outletId)
    .eq("role", "owner");

  const isTargetOwner = (owners ?? []).some((o) => o.user_id === parsed.data.userId);
  if (isTargetOwner && (owners ?? []).length <= 1) {
    return NextResponse.json(
      { error: "Cannot remove the only owner from this outlet." },
      { status: 409, headers: NO_STORE_HEADERS }
    );
  }

  const { error: delErr } = await admin
    .from("outlet_members")
    .delete()
    .eq("outlet_id", auth.outletId)
    .eq("user_id", parsed.data.userId);

  if (delErr) {
    return NextResponse.json({ error: "Could not remove member access." }, { status: 500, headers: NO_STORE_HEADERS });
  }

  return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE_HEADERS });
}
