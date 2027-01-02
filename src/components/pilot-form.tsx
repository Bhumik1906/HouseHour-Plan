"use client";

import Link from "next/link";
import { useState, useRef } from "react";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import {
  PILOT_PLAN_OPTIONS,
  parsePilotPlan,
  type PilotPlanChoice,
} from "@/lib/pricing";
import { normalizeContact } from "@/lib/pilot-validation";
import { brandConfig } from "@/lib/brand";

interface PilotFormProps {
  initialPlan: string | null | undefined;
}

function makeIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `pilot-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function PilotForm({ initialPlan }: PilotFormProps) {
  const [cafeName, setCafeName] = useState("");
  const [contactMethod, setContactMethod] = useState("");
  const [plan, setPlan] = useState<PilotPlanChoice>(() => parsePilotPlan(initialPlan));
  const [quietPeriod, setQuietPeriod] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const idempotencyKeyRef = useRef<string>(makeIdempotencyKey());
  const submittingRef = useRef(false);

  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    message: string;
    referenceId: string;
    deliveryNote: string;
  } | null>(null);

  function validateClient(): Record<string, string> {
    const errors: Record<string, string> = {};
    if (cafeName.trim().length < 2) {
      errors.cafeName = "Enter your café name (at least 2 characters).";
    }
    const contact = normalizeContact(contactMethod);
    if (contact.kind === "invalid") {
      errors.contactMethod =
        "Enter a valid email address or phone/WhatsApp number (10–13 digits).";
    }
    if (quietPeriod.trim().length > 200) {
      errors.quietPeriod = "Keep the quiet period note under 200 characters.";
    }
    return errors;
  }

  async function submitEnquiry(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingRef.current) return;

    setErrorMessage(null);
    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      return;
    }

    setFieldErrors({});
    setPending(true);
    submittingRef.current = true;

    try {
      const response = await fetch("/api/pilot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cafeName: cafeName.trim(),
          contactMethod: contactMethod.trim(),
          plan,
          quietPeriod: quietPeriod.trim(),
          idempotencyKey: idempotencyKeyRef.current,
          website,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        referenceId?: string;
        message?: string;
        deliveryNote?: string;
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok || !payload.ok) {
        if (payload.fieldErrors) {
          setFieldErrors(payload.fieldErrors);
        }
        setErrorMessage(
          payload.error ??
            "We could not save your request right now. Your details are preserved — please retry."
        );
        return;
      }

      setConfirmation({
        message: payload.message ?? "Request received.",
        referenceId: payload.referenceId ?? "RECEIVED",
        deliveryNote:
          payload.deliveryNote ??
          "Saved to HouseHour’s private enquiry store. No automated email has been sent.",
      });
    } catch {
      setErrorMessage(
        "A network error interrupted your request. Your details are preserved — please retry."
      );
    } finally {
      setPending(false);
      submittingRef.current = false;
    }
  }

  if (confirmation) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="border border-[#777D69] bg-[#E6E8E0] p-6 sm:p-8 rounded-[20px] space-y-4"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2
            className="h-6 w-6 text-[var(--accent)] shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-normal text-[var(--ink)]">
              {confirmation.message}
            </h2>
            <p className="text-sm text-[var(--ink)] mt-2">
              Reference ID:{" "}
              <span className="font-mono font-semibold tabular-nums">
                {confirmation.referenceId}
              </span>
            </p>
            <p className="text-sm text-[var(--ink-muted)] mt-2 leading-relaxed">
              {confirmation.deliveryNote}
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-[var(--accent)]/25 flex flex-wrap gap-3">
          <Link
            href="/demo"
            className="hh-press inline-flex items-center justify-center min-h-[44px] px-5 bg-[#382F28] text-[#FBFAF7] text-sm font-semibold rounded-full hover:bg-[#252722]"
          >
            Try the Wednesday demo
          </Link>
          <button
            type="button"
            onClick={() => {
              setConfirmation(null);
              setCafeName("");
              setContactMethod("");
              setQuietPeriod("");
              idempotencyKeyRef.current = makeIdempotencyKey();
            }}
            className="hh-press inline-flex items-center justify-center min-h-[44px] px-5 border border-[#382F28] text-[#252722] text-sm font-medium rounded-full hover:bg-[#F3F0E9]"
          >
            Submit another enquiry
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={submitEnquiry}
      noValidate
      className="border border-[var(--border-strong)]/70 bg-[#FBFAF7] p-6 sm:p-8 rounded-[20px] space-y-6 shadow-[0_18px_40px_-30px_rgba(37,39,34,0.2)]"
    >
      {brandConfig.isPreview && (
        <div className="bg-[var(--warn-bg)] border border-[var(--warn-border)] text-[var(--warn-ink)] text-xs p-3 rounded-sm">
          <strong>Preview mode:</strong> This submission will be flagged as a synthetic preview
          test entry. Please use fictional contact details.
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-ink)] p-4 rounded-sm flex items-start gap-2.5 text-sm"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-medium">{errorMessage}</p>
          </div>
        </div>
      )}

      {/* Honeypot — hidden from real users and assistive tech */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="pilot-website">Website</label>
        <input
          id="pilot-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
        />
      </div>

      <div>
        <label
          htmlFor="pilot-cafe-name"
          className="block text-sm font-semibold text-[var(--ink)] mb-1.5"
        >
          Café name <span className="text-[var(--accent)]">*</span>
        </label>
        <input
          id="pilot-cafe-name"
          name="cafeName"
          type="text"
          required
          maxLength={120}
          value={cafeName}
          onChange={(e) => setCafeName(e.target.value)}
          placeholder="e.g. Alkapuri Roast House"
          aria-invalid={!!fieldErrors.cafeName}
          aria-describedby={fieldErrors.cafeName ? "err-cafe-name" : undefined}
          className="w-full min-h-[46px] px-3.5 border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] text-sm rounded-xl focus:border-[var(--accent)] focus:bg-[#FBFAF7] transition-colors"
        />
        {fieldErrors.cafeName && (
          <p id="err-cafe-name" className="mt-1.5 text-xs font-medium text-[var(--danger-ink)]">
            {fieldErrors.cafeName}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="pilot-contact"
          className="block text-sm font-semibold text-[var(--ink)] mb-1.5"
        >
          Best email or phone/WhatsApp <span className="text-[var(--accent)]">*</span>
        </label>
        <input
          id="pilot-contact"
          name="contactMethod"
          type="text"
          required
          maxLength={160}
          value={contactMethod}
          onChange={(e) => setContactMethod(e.target.value)}
          placeholder="owner@cafe.in or +91 98250 00000"
          aria-invalid={!!fieldErrors.contactMethod}
          aria-describedby={fieldErrors.contactMethod ? "err-contact" : "hint-contact"}
          className="w-full min-h-[46px] px-3.5 border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] text-sm rounded-xl focus:border-[var(--accent)] focus:bg-[#FBFAF7] transition-colors"
        />
        <p id="hint-contact" className="mt-1 text-xs text-[var(--ink-muted)]">
          Email or WhatsApp number.
        </p>
        {fieldErrors.contactMethod && (
          <p id="err-contact" className="mt-1.5 text-xs font-medium text-[var(--danger-ink)]">
            {fieldErrors.contactMethod}
          </p>
        )}
      </div>

      <fieldset>
        <legend className="block text-sm font-semibold text-[var(--ink)] mb-2">
          Proposed option <span className="text-[var(--accent)]">*</span>
        </legend>
        <div className="space-y-2">
          {[...PILOT_PLAN_OPTIONS]
            .sort((a, b) => (a.value === parsePilotPlan(initialPlan) ? -1 : b.value === parsePilotPlan(initialPlan) ? 1 : 0))
            .map((option) => {
            const selected = plan === option.value;
            return (
              <label
                key={option.value}
                className={`flex items-center gap-3 min-h-[48px] px-4 py-2.5 border rounded-xl cursor-pointer transition-colors ${
                  selected
                    ? "border-[var(--accent)] bg-[var(--accent-tint)]/75"
                    : "border-[var(--border)] bg-[var(--bg)] hover:bg-[var(--surface)]"
                }`}
              >
                <input
                  type="radio"
                  name="plan"
                  value={option.value}
                  checked={selected}
                  onChange={() => setPlan(option.value)}
                  className="h-4 w-4 accent-[var(--accent)] shrink-0"
                />
                <span className="text-sm text-[var(--ink)] font-medium tabular-nums">
                  {option.label}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label
          htmlFor="pilot-quiet"
          className="block text-sm font-semibold text-[var(--ink)] mb-1.5"
        >
          Which afternoon is usually quiet? <span className="text-xs font-normal text-[var(--ink-muted)]">(optional)</span>
        </label>
        <input
          id="pilot-quiet"
          name="quietPeriod"
          type="text"
          maxLength={200}
          value={quietPeriod}
          onChange={(e) => setQuietPeriod(e.target.value)}
          placeholder="e.g. Wednesday 2–5 pm"
          aria-invalid={!!fieldErrors.quietPeriod}
          aria-describedby={fieldErrors.quietPeriod ? "err-quiet" : undefined}
          className="w-full min-h-[46px] px-3.5 border border-[var(--border-strong)] bg-[var(--bg)] text-[var(--ink)] text-sm rounded-xl focus:border-[var(--accent)] focus:bg-[#FBFAF7] transition-colors"
        />
        {fieldErrors.quietPeriod && (
          <p id="err-quiet" className="mt-1.5 text-xs font-medium text-[var(--danger-ink)]">
            {fieldErrors.quietPeriod}
          </p>
        )}
      </div>

      <p className="text-xs text-[var(--ink-muted)] leading-relaxed border-t border-[var(--border)] pt-4">
        HouseHour stores your enquiry privately to follow up about a pilot for your café. No
        payment is taken and submitting this form never automatically enrols an outlet.
      </p>

      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="hh-press inline-flex items-center justify-center gap-2 min-h-[50px] px-7 bg-[var(--accent)] text-[var(--bg)] text-sm font-semibold rounded-full hover:bg-[var(--accent-hover)] disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {pending ? "Saving request…" : errorMessage ? "Retry submission" : "Send pilot request"}
        </button>
        <Link
          href="/#pricing"
          className="text-sm text-[var(--ink-muted)] hover:text-[var(--ink)] underline underline-offset-4 min-h-[44px] inline-flex items-center px-1"
        >
          Compare proposed prices
        </Link>
      </div>
    </form>
  );
}
