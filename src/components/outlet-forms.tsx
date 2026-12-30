"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import {
  COMMON_TIMEZONES,
  type OutletRecord,
} from "@/lib/outlet-validation";

function makeCreationKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `outlet-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function OutletSetupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [timezone, setTimezone] = useState("Asia/Kolkata");
  const [quietPeriod, setQuietPeriod] = useState("");
  const creationKeyRef = useRef<string>(makeCreationKey());
  const submittingRef = useRef(false);

  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submittingRef.current) return;

    setError(null);
    setFieldErrors({});
    setPending(true);
    submittingRef.current = true;

    try {
      const response = await fetch("/api/outlets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          location: location.trim(),
          timezone: timezone.trim(),
          quietPeriod: quietPeriod.trim(),
          creationKey: creationKeyRef.current,
        }),
      });

      const payload = (await response.json()) as {
        outlet?: OutletRecord;
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok || !payload.outlet) {
        if (payload.fieldErrors) setFieldErrors(payload.fieldErrors);
        setError(payload.error ?? "Could not save your outlet right now. Please retry.");
        return;
      }

      router.refresh();
    } catch {
      setError("A network error occurred. Your details are still here — please retry.");
    } finally {
      setPending(false);
      submittingRef.current = false;
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="border border-[var(--border)] bg-[var(--surface-raised)] p-5 sm:p-8 rounded-sm space-y-5"
    >
      <div>
        <h2 className="font-display text-2xl font-normal text-[var(--ink)]">
          Set up your café outlet
        </h2>
        <p className="text-sm text-[var(--ink-muted)] mt-1 leading-relaxed">
          Save your outlet once. We link it directly to your owner account so it reappears
          every time you sign back in.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-ink)] p-3.5 text-sm rounded-sm flex items-start gap-2"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="setup-name"
          className="block text-sm font-semibold text-[var(--ink)] mb-1.5"
        >
          Café name <span className="text-[var(--accent)]">*</span>
        </label>
        <input
          id="setup-name"
          type="text"
          required
          maxLength={120}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Alkapuri Roast House"
          className="w-full min-h-[46px] px-3.5 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm"
        />
        {fieldErrors.name && (
          <p className="mt-1 text-xs font-medium text-[var(--danger-ink)]">{fieldErrors.name}</p>
        )}
      </div>

      <div>
        <label
          htmlFor="setup-location"
          className="block text-sm font-semibold text-[var(--ink)] mb-1.5"
        >
          Neighbourhood or city <span className="text-[var(--accent)]">*</span>
        </label>
        <input
          id="setup-location"
          type="text"
          required
          maxLength={160}
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="e.g. Alkapuri, Vadodara"
          className="w-full min-h-[46px] px-3.5 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm"
        />
        {fieldErrors.location && (
          <p className="mt-1 text-xs font-medium text-[var(--danger-ink)]">
            {fieldErrors.location}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="setup-timezone"
          className="block text-sm font-semibold text-[var(--ink)] mb-1.5"
        >
          Local time zone
        </label>
        <select
          id="setup-timezone"
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          className="w-full min-h-[46px] px-3.5 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm"
        >
          {COMMON_TIMEZONES.map((tz) => (
            <option key={tz} value={tz}>
              {tz}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="setup-quiet"
          className="block text-sm font-semibold text-[var(--ink)] mb-1.5"
        >
          Quiet period <span className="text-xs font-normal text-[var(--ink-muted)]">(optional)</span>
        </label>
        <input
          id="setup-quiet"
          type="text"
          maxLength={200}
          value={quietPeriod}
          onChange={(e) => setQuietPeriod(e.target.value)}
          placeholder="e.g. Wednesday 2–5 pm"
          className="w-full min-h-[46px] px-3.5 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 bg-[var(--accent)] text-[#FAF9F6] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {pending ? "Saving outlet…" : "Save outlet setup"}
      </button>
    </form>
  );
}

export function OutletSettingsForm({ outlet }: { outlet: OutletRecord }) {
  const router = useRouter();
  const [name, setName] = useState(outlet.name);
  const [location, setLocation] = useState(outlet.location);
  const [timezone, setTimezone] = useState(outlet.timezone);
  const [quietPeriod, setQuietPeriod] = useState(outlet.quiet_period ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSavedAt(null);
    setFieldErrors({});
    setPending(true);

    try {
      const response = await fetch(`/api/outlets/${outlet.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          location: location.trim(),
          timezone: timezone.trim(),
          quietPeriod: quietPeriod.trim(),
        }),
      });

      const payload = (await response.json()) as {
        outlet?: OutletRecord;
        error?: string;
        fieldErrors?: Record<string, string>;
      };

      if (!response.ok || !payload.outlet) {
        if (payload.fieldErrors) setFieldErrors(payload.fieldErrors);
        setError(payload.error ?? "Could not save changes. Please retry.");
        return;
      }

      setSavedAt(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }));
      router.refresh();
    } catch {
      setError("A network error occurred. Your changes were not lost — please retry.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      noValidate
      className="border border-[var(--border)] bg-[var(--surface-raised)] p-5 sm:p-6 rounded-sm space-y-4"
    >
      <h2 className="font-display text-2xl font-normal text-[var(--ink)]">
        Outlet settings
      </h2>

      {error && (
        <div
          role="alert"
          className="border border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-ink)] p-3 text-sm rounded-sm flex items-start gap-2"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {savedAt && (
        <div
          role="status"
          className="border border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent)] p-3 text-sm rounded-sm flex items-center gap-2"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Saved at {savedAt}.</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="edit-name"
            className="block text-sm font-semibold text-[var(--ink)] mb-1.5"
          >
            Café name
          </label>
          <input
            id="edit-name"
            type="text"
            required
            maxLength={120}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm"
          />
          {fieldErrors.name && (
            <p className="mt-1 text-xs text-[var(--danger-ink)]">{fieldErrors.name}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="edit-location"
            className="block text-sm font-semibold text-[var(--ink)] mb-1.5"
          >
            Neighbourhood or city
          </label>
          <input
            id="edit-location"
            type="text"
            required
            maxLength={160}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm"
          />
          {fieldErrors.location && (
            <p className="mt-1 text-xs text-[var(--danger-ink)]">{fieldErrors.location}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="edit-timezone"
            className="block text-sm font-semibold text-[var(--ink)] mb-1.5"
          >
            Local time zone
          </label>
          <select
            id="edit-timezone"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm"
          >
            {COMMON_TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="edit-quiet"
            className="block text-sm font-semibold text-[var(--ink)] mb-1.5"
          >
            Quiet period
          </label>
          <input
            id="edit-quiet"
            type="text"
            maxLength={200}
            value={quietPeriod}
            onChange={(e) => setQuietPeriod(e.target.value)}
            placeholder="e.g. Wednesday 2–5 pm"
            className="w-full min-h-[44px] px-3 border border-[var(--border-strong)] bg-[var(--bg)] text-sm rounded-sm"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 bg-[var(--accent)] text-[#FAF9F6] text-sm font-semibold rounded-sm hover:bg-[var(--accent-hover)] disabled:opacity-60"
      >
        {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {pending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}
