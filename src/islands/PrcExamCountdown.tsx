import { useMemo, useState } from 'preact/hooks';
import type { PrcExamEntry } from '../lib/rules/types';
import {
  computeExamCountdown,
  defaultRoundIndex,
  formatCountdownShareText,
  type ExamCountdownResult,
} from '../lib/prcCountdown';
import { icsPath } from '../lib/prcCalendar';
import { examSlug } from '../lib/prcProfessions';
import { todayInManila } from '../lib/today.mjs';
import { trackCalculatorUse } from './shared/track';

interface Props {
  examTitle: string;
  year: number;
  rounds: PrcExamEntry[];
  pageUrl: string;
  showExamPicker?: boolean;
}

const HOURS_OPTIONS = [2, 4, 6, 8];

function fmtShortDate(iso: string | null | undefined): string {
  if (!iso) return 'TBA';
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(next).width <= maxWidth || !cur) {
      cur = next;
    } else {
      lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

/** Render a crisp 1080x1080 shareable PNG countdown card strictly in browser memory. */
function renderCountdownCardPng(
  displayTitle: string,
  countdown: ExamCountdownResult,
  year: number,
): string | null {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Clean AyTool teal-and-surface background (single-accent palette, no government flag colors)
  const bg = ctx.createLinearGradient(0, 0, 1080, 1080);
  bg.addColorStop(0, '#0f766e');
  bg.addColorStop(1, '#115e59');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1080);

  // Subtle decorative circles
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.beginPath();
  ctx.arc(960, 130, 240, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(110, 960, 280, 0, Math.PI * 2);
  ctx.fill();

  // Inner white card
  const pad = 64;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(pad, pad, 1080 - pad * 2, 1080 - pad * 2, 32);
  ctx.fill();

  // Kicker pill
  ctx.fillStyle = '#f0fdfa';
  ctx.beginPath();
  ctx.roundRect(112, 118, 410, 50, 25);
  ctx.fill();
  ctx.fillStyle = '#0f766e';
  ctx.font = 'bold 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(`PRC ${year} OFFICIAL SCHEDULE`, 140, 151);

  // Exam title
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 48px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  const titleLines = wrapCanvasText(ctx, displayTitle, 856, 2);
  titleLines.forEach((line, i) => ctx.fillText(line, 112, 242 + i * 58));

  // Exam dates subtitle
  const subY = 242 + titleLines.length * 58 + 12;
  ctx.fillStyle = '#475569';
  ctx.font = '600 32px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(`Exam Dates: ${countdown.datesDisplay}`, 112, subY);

  // Center big countdown box
  const boxY = subY + 46;
  ctx.fillStyle = '#f0fdfa';
  ctx.strokeStyle = '#99f6e4';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(112, boxY, 856, 270, 24);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#0f766e';
  if (countdown.examPhase === 'upcoming') {
    ctx.font = '800 132px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(String(countdown.daysToExam), 540, boxY + 148);
    ctx.fillStyle = '#115e59';
    ctx.font = 'bold 34px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(
      `DAYS TO GO  ·  ${countdown.weeksToExam} WEEKS ${countdown.remainderDays} DAYS`,
      540,
      boxY + 216,
    );
  } else if (countdown.examPhase === 'in_progress') {
    ctx.font = '800 72px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('EXAM DAY!', 540, boxY + 135);
    ctx.fillStyle = '#115e59';
    ctx.font = 'bold 32px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('GOOD LUCK, FUTURE LICENSED PROFESSIONAL!', 540, boxY + 206);
  } else {
    ctx.font = '800 68px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText('EXAM COMPLETED', 540, boxY + 145);
    ctx.fillStyle = '#115e59';
    ctx.font = 'bold 30px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(countdown.datesDisplay, 540, boxY + 206);
  }

  // Two milestone boxes below
  ctx.textAlign = 'left';
  const infoY = boxY + 306;
  const colW = 412;

  // Left: LERIS filing
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(112, infoY, colW, 152, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('LERIS FILING WINDOW', 140, infoY + 46);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(
    `${fmtShortDate(countdown.applicationStart)} –`,
    140,
    infoY + 90,
  );
  ctx.fillText(fmtShortDate(countdown.applicationDeadline), 140, infoY + 126);

  // Right: Target results
  const rightX = 112 + colW + 32;
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.roundRect(rightX, infoY, colW, 152, 18);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#64748b';
  ctx.font = 'bold 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(countdown.resultsReleased ? 'RESULTS RELEASED' : 'TARGET RESULTS DATE', rightX + 28, infoY + 46);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 30px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText(
    fmtShortDate(countdown.resultsReleased ?? countdown.resultsTarget),
    rightX + 28,
    infoY + 104,
  );

  // Footer bar
  ctx.fillStyle = '#64748b';
  ctx.font = '600 24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('Source: PRC Resolution No. 2270, s. 2026', 112, 964);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#0f766e';
  ctx.font = 'bold 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.fillText('aytool.com', 968, 964);

  return canvas.toDataURL('image/png');
}

export default function PrcExamCountdown({
  examTitle,
  year,
  rounds,
  pageUrl,
  showExamPicker = false,
}: Props) {
  const today = todayInManila();
  const [selectedIdx, setSelectedIdx] = useState<number>(() => defaultRoundIndex(rounds, today));
  const [hoursPerDay, setHoursPerDay] = useState<number>(4);
  const [copied, setCopied] = useState(false);

  const safeIdx = Math.min(Math.max(0, selectedIdx), Math.max(0, rounds.length - 1));
  const activeRound = rounds[safeIdx];
  const countdown = useMemo(
    () => (activeRound ? computeExamCountdown(activeRound, today, hoursPerDay) : null),
    [activeRound, today, hoursPerDay],
  );

  if (!activeRound || !countdown) return null;

  const displayName = showExamPicker ? activeRound.exam : examTitle;

  const handleDownloadPng = () => {
    trackCalculatorUse('prc-countdown-card');
    const url = renderCountdownCardPng(displayName, countdown, year);
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `aytool-${examSlug(activeRound.exam)}-${year}-countdown.png`;
    a.click();
  };

  const handleCopy = async () => {
    trackCalculatorUse('prc-countdown-card');
    const text = formatCountdownShareText(displayName, countdown, pageUrl);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard may be unavailable in restricted contexts; ignore silently.
    }
  };

  const filingBadge =
    countdown.filingPhase === 'open_now'
      ? { label: `OPEN NOW · ${countdown.daysToFilingClose}d left`, cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' }
      : countdown.filingPhase === 'opens_in'
        ? { label: `Opens in ${countdown.daysToFilingOpen}d`, cls: 'bg-accent-soft text-accent-strong border-accent/30' }
        : countdown.filingPhase === 'closed'
          ? { label: 'Filing closed', cls: 'bg-surface-soft text-ink-soft border-line' }
          : { label: 'Filing TBA', cls: 'bg-surface-soft text-ink-soft border-line' };

  return (
    <div class="rounded-xl border border-accent/30 bg-surface p-4 shadow-sm sm:p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wide text-accent-strong">
            Live {year} Countdown &amp; Study Pacer
          </p>
          <h2 class="mt-0.5 text-lg font-bold text-ink">
            {displayName} — {countdown.datesDisplay}
          </h2>
        </div>
        <span class={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${filingBadge.cls}`}>
          {filingBadge.label}
        </span>
      </div>

      {showExamPicker ? (
        <div class="mt-3">
          <label htmlFor="prc-countdown-picker" class="mb-1 block text-xs font-semibold text-ink-soft">
            Pick any of the {rounds.length} PRC {year} exams for a live countdown &amp; PNG card:
          </label>
          <select
            id="prc-countdown-picker"
            class="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm text-ink outline-none focus:border-accent"
            value={String(safeIdx)}
            onChange={(e) => {
              setSelectedIdx(Number((e.target as HTMLSelectElement).value));
              trackCalculatorUse('prc-countdown-card');
            }}
          >
            {rounds.map((r, i) => (
              <option key={`${r.exam}-${r.first_date}`} value={String(i)}>
                {r.exam} — {r.dates_display}
              </option>
            ))}
          </select>
        </div>
      ) : (
        rounds.length > 1 && (
          <div class="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="Choose exam round">
            {rounds.map((r, i) => {
              const active = i === safeIdx;
              return (
                <button
                  key={`${r.exam}-${r.first_date}`}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setSelectedIdx(i);
                    trackCalculatorUse('prc-countdown-card');
                  }}
                  class={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'border-accent bg-accent text-white'
                      : 'border-line bg-surface-soft text-ink hover:border-accent/50'
                  }`}
                >
                  Round {i + 1}: {r.dates_display.replace(`, ${year}`, '')}
                </button>
              );
            })}
          </div>
        )
      )}

      <div class="mt-4 grid gap-3 sm:grid-cols-3">
        <div class="rounded-lg border border-accent/25 bg-accent-soft/70 p-3">
          <p class="text-xs font-medium text-ink-soft">Time to exam day</p>
          {countdown.examPhase === 'upcoming' ? (
            <>
              <p class="mt-1 text-3xl font-extrabold tabular-nums text-accent-strong">
                {countdown.daysToExam} <span class="text-base font-semibold">days</span>
              </p>
              <p class="mt-0.5 text-xs text-ink-soft">
                {countdown.weeksToExam} weeks, {countdown.remainderDays} days (Manila time)
              </p>
            </>
          ) : countdown.examPhase === 'in_progress' ? (
            <p class="mt-1 text-xl font-extrabold text-accent-strong">Under way now</p>
          ) : (
            <p class="mt-1 text-xl font-bold text-ink-soft">Exam held</p>
          )}
        </div>

        <div class="rounded-lg border border-line bg-surface-soft p-3">
          <p class="text-xs font-medium text-ink-soft">LERIS filing window</p>
          <p class="mt-1 text-sm font-bold text-ink">
            {fmtShortDate(countdown.applicationStart)} – {fmtShortDate(countdown.applicationDeadline)}
          </p>
          <p class="mt-0.5 text-xs text-ink-soft">
            {countdown.filingPhase === 'open_now'
              ? `${countdown.daysToFilingClose} day(s) left before cutoff`
              : countdown.filingPhase === 'opens_in'
                ? `Opens in ${countdown.daysToFilingOpen} days`
                : countdown.filingPhase === 'closed'
                  ? 'Application window closed'
                  : 'Check LERIS for window'}
          </p>
        </div>

        <div class="rounded-lg border border-line bg-surface-soft p-3">
          <p class="text-xs font-medium text-ink-soft">
            {countdown.resultsReleased ? 'Official results released' : 'Target results release'}
          </p>
          <p class="mt-1 text-sm font-bold text-ink">
            {fmtShortDate(countdown.resultsReleased ?? countdown.resultsTarget)}
          </p>
          <p class="mt-0.5 text-xs text-ink-soft">
            {countdown.resultsReleased
              ? 'Published on prc.gov.ph'
              : 'Upper bound per PRC Res. 2270'}
          </p>
        </div>
      </div>

      {countdown.examPhase === 'upcoming' && countdown.daysToExam > 0 && (
        <div class="mt-4 rounded-lg border border-line bg-surface-soft/70 p-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-xs font-semibold text-ink">
              Study pace planner: <span class="text-accent-strong">{countdown.totalStudyHours.toLocaleString('en-PH')} total review hours</span> left
            </p>
            <div class="flex items-center gap-1" role="group" aria-label="Study hours per day">
              {HOURS_OPTIONS.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => {
                    setHoursPerDay(h);
                    trackCalculatorUse('prc-countdown-card');
                  }}
                  class={`rounded border px-2 py-0.5 text-xs font-semibold ${
                    hoursPerDay === h
                      ? 'border-accent bg-accent text-white'
                      : 'border-line bg-surface text-ink-soft hover:border-accent/50'
                  }`}
                >
                  {h}h/day
                </button>
              ))}
            </div>
          </div>
          <div class="mt-2 grid gap-2 sm:grid-cols-3">
            {countdown.phases.map((p) => (
              <div key={p.label} class="rounded border border-line bg-surface px-2.5 py-2 text-xs">
                <p class="font-semibold text-ink">{p.label}</p>
                <p class="mt-0.5 text-ink-soft">
                  {p.days} days · <strong>{p.hours} hrs</strong> ({p.sharePct}%)
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div class="mt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleDownloadPng}
          class="rounded-lg bg-accent px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-accent-strong"
        >
          Download Countdown Card (PNG)
        </button>
        <button
          type="button"
          onClick={handleCopy}
          class="rounded-lg border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink transition hover:border-accent/60"
        >
          {copied ? 'Copied summary!' : 'Copy for Study Group'}
        </button>
        {countdown.examPhase !== 'held' && (
          <a
            href={icsPath(year, activeRound)}
            class="rounded-lg border border-line bg-surface px-3 py-2 text-xs font-semibold text-accent-strong transition hover:border-accent/60"
          >
            Add to Calendar (.ics)
          </a>
        )}
      </div>
    </div>
  );
}
