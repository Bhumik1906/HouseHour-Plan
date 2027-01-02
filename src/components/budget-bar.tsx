import { formatPaiseToINR } from "@/lib/pricing";
import { floorDivInt } from "@/lib/finance";

interface BudgetBarProps {
  capPaise: number;
  spentPaise: number;
  reservedPaise: number;
  unitCostPaise?: number | null;
}

/**
 * Labelled budget bar showing spent, reserved, and available amounts.
 * Never relies on colour alone — every segment and exact value has clear text labels.
 */
export function BudgetBar({
  capPaise,
  spentPaise,
  reservedPaise,
  unitCostPaise,
}: BudgetBarProps) {
  const safeCap = Math.max(0, capPaise);
  const availablePaise = Math.max(0, safeCap - spentPaise - reservedPaise);
  const spentPct = safeCap > 0 ? Math.min(100, Math.round((spentPaise / safeCap) * 100)) : 0;
  const reservedPct =
    safeCap > 0 ? Math.min(100 - spentPct, Math.round((reservedPaise / safeCap) * 100)) : 0;
  const capacity =
    unitCostPaise && unitCostPaise > 0 ? floorDivInt(availablePaise, unitCostPaise) : null;

  return (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
          Reward budget
        </p>
        <p className="text-xs text-[var(--ink-muted)] tabular-nums">
          Limit {formatPaiseToINR(safeCap)}
        </p>
      </div>

      {/* Stacked accessible visual bar */}
      <div
        role="img"
        aria-label={`Budget bar: ${formatPaiseToINR(spentPaise)} spent, ${formatPaiseToINR(reservedPaise)} reserved, ${formatPaiseToINR(availablePaise)} available out of ${formatPaiseToINR(safeCap)}`}
        className="w-full h-4 rounded-full bg-[var(--surface)] border border-[var(--border)] overflow-hidden flex p-[2px] gap-[2px]"
      >
        {spentPct > 0 && (
          <div style={{ width: `${spentPct}%` }} className="bg-[var(--ink)] h-full rounded-l-full transition-all duration-500" />
        )}
        {reservedPct > 0 && (
          <div style={{ width: `${reservedPct}%` }} className="bg-[var(--brass)] h-full transition-all duration-500" />
        )}
      </div>

      {/* Exact labelled figures */}
      <dl className="grid grid-cols-3 gap-3 text-sm tabular-nums">
        <div>
          <dt className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
            <span aria-hidden="true" className="inline-block w-2 h-2 bg-[var(--ink)] rounded-full" />
            Spent
          </dt>
          <dd className="font-semibold text-[var(--ink)] mt-0.5">{formatPaiseToINR(spentPaise)}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
            <span aria-hidden="true" className="inline-block w-2 h-2 bg-[var(--accent)] rounded-full" />
            Reserved
          </dt>
          <dd className="font-semibold text-[var(--accent)] mt-0.5">{formatPaiseToINR(reservedPaise)}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
            <span aria-hidden="true" className="inline-block w-2 h-2 bg-[var(--brass)]/60 border border-[var(--brass-deep)] rounded-full" />
            Available
          </dt>
          <dd className="font-semibold text-[var(--jade)] mt-0.5">{formatPaiseToINR(availablePaise)}</dd>
        </div>
      </dl>

      {capacity !== null && (
        <p className="text-xs text-[var(--ink-muted)] pt-3 border-t border-[var(--border)] tabular-nums">
          Capacity remaining at {formatPaiseToINR(unitCostPaise!)} per reward:{" "}
          <strong className="text-[var(--ink)]">{capacity} further passes</strong>
        </p>
      )}
    </div>
  );
}
