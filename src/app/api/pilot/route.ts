import crypto from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { handlePilotSubmission } from "@/lib/pilot-handler";
import { supabasePilotStore } from "@/lib/pilot-store";

function resolveEnvironment(): "local" | "test" | "preview" | "production" {
  if (process.env.VERCEL_ENV === "preview" || process.env.NEXT_PUBLIC_APP_ENV === "preview") {
    return "preview";
  }
  if (process.env.NEXT_PUBLIC_APP_ENV === "test") return "test";
  if (process.env.VERCEL_ENV === "production") return "production";
  return "local";
}

function getHashedClientKey(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for") ?? "";
  const ip = forwarded.split(",")[0]?.trim() || "unknown";
  return crypto.createHash("sha256").update(`pilot:${ip}`).digest("hex").slice(0, 24);
}

export async function POST(request: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload. Please try submitting again." },
      { status: 400 }
    );
  }

  const outcome = await handlePilotSubmission(rawBody, {
    store: supabasePilotStore,
    rateLimitKey: getHashedClientKey(request),
    environment: resolveEnvironment(),
  });

  return NextResponse.json(outcome.body, {
    status: outcome.status,
    headers: outcome.headers,
  });
}
