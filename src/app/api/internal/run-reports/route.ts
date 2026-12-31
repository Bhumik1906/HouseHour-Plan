import { NextResponse, type NextRequest } from "next/server";
import { createServiceRoleSupabaseClient } from "@/lib/supabase/server";
import { runWeeklyReportsBatch } from "@/lib/report-job";

/**
 * Restricted server-only invocation endpoint for weekly report generation.
 * Protected by REPORTS_JOB_SECRET (or Vercel CRON_SECRET for scheduled production runs).
 * Never exposed to browsers or anonymous callers. No public date override.
 */
export async function POST(request: NextRequest) {
  const jobSecret = process.env.REPORTS_JOB_SECRET?.trim();
  const cronSecret = process.env.CRON_SECRET?.trim();
  const headerSecret = request.headers.get("x-reports-job-secret")?.trim();
  const authHeader = request.headers.get("authorization")?.trim();

  const authorizedByJobSecret = Boolean(jobSecret && headerSecret === jobSecret);
  const authorizedByCron = Boolean(cronSecret && authHeader === `Bearer ${cronSecret}`);

  if (!authorizedByJobSecret && !authorizedByCron) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const admin = createServiceRoleSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service unavailable." }, { status: 503 });
  }

  try {
    const result = await runWeeklyReportsBatch(admin, {
      triggerKind: authorizedByCron ? "scheduled" : "preview_api",
    });
    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Weekly report job failed." }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  // Support Vercel Cron GET invocation strictly when CRON_SECRET matches.
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization")?.trim();
  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const admin = createServiceRoleSupabaseClient();
  if (!admin) {
    return NextResponse.json({ error: "Service unavailable." }, { status: 503 });
  }

  try {
    const result = await runWeeklyReportsBatch(admin, { triggerKind: "scheduled" });
    return NextResponse.json({ ok: true, ...result }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Weekly report job failed." }, { status: 500 });
  }
}
