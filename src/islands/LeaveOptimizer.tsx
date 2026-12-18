import { useMemo, useState } from 'preact/hooks';
import type { HolidayLike } from '../lib/longWeekends';
import {
  REST_DAY_PRESETS,
  buildLeavePlanIcs,
  mergeLeaveBreaks,
  optimizeLongWeekends,
} from '../lib/leaveOptimizer';
import { trackCalculatorUse } from './shared/track';

interface Props {
  year: number;
  holidays: HolidayLike[];
  proclamationLabel: string;
}

function fmtDay(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-PH', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function plainName(name: string): string {
  return name.replace(/ \(.*\)$/, '');
}

export default function LeaveOptimizer({ year, holidays, proclamationLabel }: Props) {
  const [presetId, setPresetId] = useState<string>('sat-sun');
  const [maxLeave, setMaxLeave] = useState<number>(3);
  const [deselected, setDeselected] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState(false);

  const preset = REST_DAY_PRESETS.find((p) => p.id === presetId) ?? REST_DAY_PRESETS[0];

  const plan = useMemo(
    () => optimizeLongWeekends(holidays, { restDays: preset.restDays, maxLeaveDays: maxLeave }),
    [holidays, preset, maxLeave],
  );

  const selectedBridges = useMemo(
    () => plan.bridges.filter((b) => !deselected[b.id]),
    [plan.bridges, deselected],
  );

  const breaks = mergeLeaveBreaks(selectedBridges);
  const totalVlUsed = breaks.reduce((sum, b) => sum + b.leaveCount, 0);
  const totalDaysUnlocked = breaks.reduce((sum, b) => sum + b.totalDays, 0);

  const toggleBridge = (id: string) => {
    trackCalculatorUse('holiday-leave-optimizer');
    setDeselected((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleDownloadIcs = () => {
    if (selectedBridges.length === 0) return;
    trackCalculatorUse('holiday-leave-optimizer');
    const ics = buildLeavePlanIcs(year, selectedBridges);
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aytool-ph-${year}-leave-plan.ics`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleCopyPlan = async () => {
    if (selectedBridges.length === 0) return;
    trackCalculatorUse('holiday-leave-optimizer');
    const lines = [
      `Philippine ${year} Long Weekend Leave Plan (${preset.label})`,
      `Total: ${totalVlUsed} VL day(s) → ${totalDaysUnlocked} days off across ${breaks.length} separate break(s)`,
      '',
      ...breaks.map(
        (b) =>
          `• ${fmtDay(b.start)} – ${fmtDay(b.end)} (${b.totalDays} days): File ${b.leaveCount} VL on ${b.leaveDates.map(fmtDay).join(', ')} [${b.holidays.map((h) => plainName(h.name)).join(' + ')}]`,
      ),
      '',
      `Source: ${proclamationLabel} · https://aytool.com/philippine-holidays/`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div class="rounded-xl border border-accent/30 bg-surface p-4 shadow-sm sm:p-5">
      <div class="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wide text-accent-strong">
            Interactive {year} Leave Optimizer
          </p>
          <h2 class="mt-0.5 text-lg font-bold text-ink">
            Turn {year} Philippine Holidays Into Longer Breaks
          </h2>
        </div>
        <span class="rounded-full border border-accent/30 bg-accent-soft px-2.5 py-0.5 text-xs font-semibold text-accent-strong">
          {plan.naturalBreaks.length} natural long weekends (0 VL)
        </span>
      </div>

      <div class="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="leave-rest-preset" class="mb-1 block text-xs font-semibold text-ink-soft">
            Your weekly rest days
          </label>
          <select
            id="leave-rest-preset"
            class="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            value={presetId}
            onChange={(e) => {
              setPresetId((e.target as HTMLSelectElement).value);
              trackCalculatorUse('holiday-leave-optimizer');
            }}
          >
            {REST_DAY_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <span class="mb-1 block text-xs font-semibold text-ink-soft">
            Max VL days per option
          </span>
          <div class="flex gap-2">
            {[
              { v: 1, label: '1 VL (Quick 4d)' },
              { v: 2, label: 'Up to 2 VL' },
              { v: 3, label: 'Up to 3 VL (Mega)' },
            ].map((opt) => (
              <button
                key={opt.v}
                type="button"
                onClick={() => {
                  setMaxLeave(opt.v);
                  trackCalculatorUse('holiday-leave-optimizer');
                }}
                class={`flex-1 rounded-lg border px-2.5 py-2 text-xs font-semibold transition ${
                  maxLeave === opt.v
                    ? 'border-accent bg-accent text-white'
                    : 'border-line bg-surface-soft text-ink hover:border-accent/50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div class="mt-4 rounded-lg border border-accent/25 bg-accent-soft/70 px-3.5 py-3 text-sm text-ink">
        <strong>Selected plan:</strong> File{' '}
        <strong class="text-accent-strong">{totalVlUsed} VL day{totalVlUsed === 1 ? '' : 's'}</strong>{' '}
        to unlock{' '}
        <strong class="text-accent-strong">{totalDaysUnlocked} total vacation days</strong> across{' '}
        {breaks.length} break{breaks.length === 1 ? '' : 's'}.
        {breaks.length < selectedBridges.length && (
          <span class="mt-1 block text-xs">Overlapping or adjacent dates count as one break. Combining options can require more leave than a single option.</span>
        )}
      </div>

      {plan.bridges.length > 0 ? (
        <div class="mt-3 space-y-2">
          {plan.bridges.map((b) => {
            const checked = !deselected[b.id];
            return (
              <label
                key={b.id}
                class={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition ${
                  checked
                    ? 'border-accent/40 bg-surface'
                    : 'border-line bg-surface-soft/60 opacity-70'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleBridge(b.id)}
                  class="mt-1 h-4 w-4 accent-[var(--accent)]"
                />
                <div class="min-w-0 flex-1">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="font-bold text-ink">
                      {fmtDay(b.start)} – {fmtDay(b.end)}
                    </span>
                    <span class="rounded-full bg-accent-soft px-2 py-0.5 text-xs font-bold text-accent-strong">
                      {b.leaveCount} VL → {b.totalDays} days off ({b.leverage}×)
                    </span>
                  </div>
                  <p class="mt-1 text-xs text-ink-soft">
                    <strong>File VL on:</strong> {b.leaveDates.map(fmtDay).join(', ')} ·{' '}
                    <strong>Holiday{b.holidays.length > 1 ? 's' : ''}:</strong>{' '}
                    {b.holidays.map((h) => plainName(h.name)).join(' + ')}
                  </p>
                </div>
              </label>
            );
          })}
        </div>
      ) : (
        <p class="mt-3 rounded-lg border border-line bg-surface-soft p-3 text-xs text-ink-soft">
          No bridge breaks match this rest-day &amp; max-VL combination. Try increasing max VL to 2 or 3 days.
        </p>
      )}

      <div class="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-track="ics"
          disabled={selectedBridges.length === 0}
          onClick={handleDownloadIcs}
          class="rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-accent-strong disabled:opacity-40"
        >
          Download Leave Plan (.ics)
        </button>
        <button
          type="button"
          disabled={selectedBridges.length === 0}
          onClick={handleCopyPlan}
          class="rounded-lg border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink transition hover:border-accent/60 disabled:opacity-40"
        >
          {copied ? 'Copied leave plan!' : 'Copy Leave Plan'}
        </button>
      </div>
    </div>
  );
}
