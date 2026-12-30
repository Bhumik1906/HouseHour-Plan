import {
  normalizePilotEnquiry,
  pilotEnquirySchema,
} from "./pilot-validation";
import {
  checkPilotRateLimit,
  type PilotStoreAdapter,
} from "./pilot-store";

export interface PilotSubmissionOutcome {
  status: number;
  body: Record<string, unknown>;
  headers?: Record<string, string>;
}

/**
 * Pure server-side handler for pilot enquiry submissions.
 * Accepting an injected adapter allows isolated failure/retry tests
 * without ever exposing a public failure switch over HTTP.
 */
export async function handlePilotSubmission(
  rawBody: unknown,
  options: {
    store: PilotStoreAdapter;
    rateLimitKey: string;
    environment: "local" | "test" | "preview" | "production";
    now?: number;
  }
): Promise<PilotSubmissionOutcome> {
  const rate = checkPilotRateLimit(options.rateLimitKey, 6, 10 * 60 * 1000, options.now);
  if (!rate.allowed) {
    return {
      status: 429,
      headers: { "Retry-After": String(rate.retryAfterSec) },
      body: {
        error: "Too many requests from this connection. Please wait a few minutes and try again.",
      },
    };
  }

  const parsed = pilotEnquirySchema.safeParse(rawBody);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) {
        fieldErrors[key] = issue.message;
      }
    }
    return {
      status: 400,
      body: {
        error: "Please review the highlighted fields and try again.",
        fieldErrors,
      },
    };
  }

  // Honeypot guard: reject silently without persisting or disclosing detection logic.
  if (parsed.data.website && parsed.data.website.trim().length > 0) {
    return {
      status: 400,
      body: {
        error: "We could not accept this request. Please check your details and try again.",
      },
    };
  }

  const normalized = normalizePilotEnquiry(parsed.data);
  const isSynthetic =
    options.environment === "test" ||
    options.environment === "preview" ||
    normalized.contactNormalized.endsWith(".example") ||
    normalized.contactNormalized.endsWith("@example.com");

  const result = await options.store.save(normalized, {
    environment: options.environment,
    isSynthetic,
  });

  if (!result.ok) {
    if (result.code === "not_configured") {
      return {
        status: 503,
        body: {
          error:
            "Enquiry storage is not configured in this environment yet. Your input has been kept so you can retry once connected.",
        },
      };
    }
    return {
      status: 503,
      body: {
        error:
          "We could not save your request right now. Your details are still in the form — please retry in a moment.",
      },
    };
  }

  return {
    status: result.duplicate ? 200 : 201,
    body: {
      ok: true,
      referenceId: result.id.slice(0, 8).toUpperCase(),
      duplicate: result.duplicate,
      message: result.duplicate
        ? "Request already received."
        : "Request received.",
      deliveryNote:
        "Saved to HouseHour’s private enquiry store. No automated email has been sent.",
    },
  };
}
