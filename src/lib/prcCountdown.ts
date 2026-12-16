/**
 * Pure PRC board exam countdown & study-pacing calculations.
 * Every date is treated as an Asia/Manila calendar date (YYYY-MM-DD) so results
 * never drift by ±1 day for overseas Filipino examinees.
 */

import type { PrcExamEntry } from './rules/types';
import { lastExamDate } from './prcCalendar';

export type ExamPhase = 'upcoming' | 'in_progress' | 'held';
export type FilingPhase = 'opens_in' | 'open_now' | 'closed' | 'tba';

export interface StudyPhaseSplit {
  label: string;
  sharePct: number;
  days: number;
  hours: number;
}

export interface ExamCountdownResult {
  exam: string;
  datesDisplay: string;
  firstDate: string;
  lastDate: string;
  examPhase: ExamPhase;
  daysToExam: number;
  weeksToExam: number;
  remainderDays: number;
  filingPhase: FilingPhase;
  daysToFilingOpen: number | null;
  daysToFilingClose: number | null;
  applicationStart: string | null;
  applicationDeadline: string | null;
  resultsTarget: string | null;
  resultsReleased: string | null;
  daysToResults: number | null;
  totalStudyHours: number;
  phases: StudyPhaseSplit[];
}

const DAY_MS = 86_400_000;

/** Whole calendar days from `fromIso` to `toIso` (negative if `toIso` is in the past). */
export function daysBetween(fromIso: string, toIso: string): number {
  return Math.round((Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`)) / DAY_MS);
}

/** Pick the default round index to display: first non-held round, else the latest round. */
export function defaultRoundIndex(rounds: PrcExamEntry[], todayIso: string): number {
  if (rounds.length === 0) return 0;
  const idx = rounds.findIndex((r) => lastExamDate(r) >= todayIso);
  return idx >= 0 ? idx : rounds.length - 1;
}

/** Compute live countdown milestones and a 3-stage study-hour split for a PRC exam entry. */
export function computeExamCountdown(
  entry: PrcExamEntry,
  todayIso: string,
  hoursPerDay = 4,
): ExamCountdownResult {
  const safeHours = Number.isFinite(hoursPerDay) ? Math.min(16, Math.max(0.5, hoursPerDay)) : 4;
  const lastDate = lastExamDate(entry);
  const daysToStart = daysBetween(todayIso, entry.first_date);
  const daysToEnd = daysBetween(todayIso, lastDate);

  let examPhase: ExamPhase = 'upcoming';
  if (daysToEnd < 0) examPhase = 'held';
  else if (daysToStart <= 0) examPhase = 'in_progress';

  const daysToExam = Math.max(0, daysToStart);
  const weeksToExam = Math.floor(daysToExam / 7);
  const remainderDays = daysToExam % 7;

  let filingPhase: FilingPhase = 'tba';
  let daysToFilingOpen: number | null = null;
  let daysToFilingClose: number | null = null;

  if (entry.application_deadline) {
    const toClose = daysBetween(todayIso, entry.application_deadline);
    if (entry.application_start) {
      const toOpen = daysBetween(todayIso, entry.application_start);
      if (toOpen > 0) {
        filingPhase = 'opens_in';
        daysToFilingOpen = toOpen;
        daysToFilingClose = toClose;
      } else if (toClose >= 0) {
        filingPhase = 'open_now';
        daysToFilingClose = toClose;
      } else {
        filingPhase = 'closed';
      }
    } else if (toClose >= 0) {
      filingPhase = 'open_now';
      daysToFilingClose = toClose;
    } else {
      filingPhase = 'closed';
    }
  }

  const resultsDate = entry.results_released ?? entry.results_target ?? null;
  const daysToResults = resultsDate ? daysBetween(todayIso, resultsDate) : null;

  const totalStudyHours = Math.round(daysToExam * safeHours);
  const foundationDays = Math.round(daysToExam * 0.5);
  const drillDays = Math.round(daysToExam * 0.3);
  const finalDays = Math.max(0, daysToExam - foundationDays - drillDays);

  const phases: StudyPhaseSplit[] = [
    {
      label: 'Core concepts & review',
      sharePct: 50,
      days: foundationDays,
      hours: Math.round(foundationDays * safeHours),
    },
    {
      label: 'Practice drills & Q-banks',
      sharePct: 30,
      days: drillDays,
      hours: Math.round(drillDays * safeHours),
    },
    {
      label: 'Mock boards & final recall',
      sharePct: 20,
      days: finalDays,
      hours: Math.round(finalDays * safeHours),
    },
  ];

  return {
    exam: entry.exam,
    datesDisplay: entry.dates_display,
    firstDate: entry.first_date,
    lastDate,
    examPhase,
    daysToExam,
    weeksToExam,
    remainderDays,
    filingPhase,
    daysToFilingOpen,
    daysToFilingClose,
    applicationStart: entry.application_start ?? null,
    applicationDeadline: entry.application_deadline ?? null,
    resultsTarget: entry.results_target ?? null,
    resultsReleased: entry.results_released ?? null,
    daysToResults,
    totalStudyHours,
    phases,
  };
}

/** Build a concise shareable plain-text summary for Messenger / Viber / FB study groups. */
export function formatCountdownShareText(
  displayTitle: string,
  countdown: ExamCountdownResult,
  pageUrl: string,
): string {
  const fmt = (iso: string | null): string =>
    iso
      ? new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-PH', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          timeZone: 'UTC',
        })
      : 'TBA';

  const statusLine =
    countdown.examPhase === 'held'
      ? `Exam held (${countdown.datesDisplay})`
      : countdown.examPhase === 'in_progress'
        ? `Exam under way now (${countdown.datesDisplay})`
        : `${countdown.daysToExam} days to go (${countdown.weeksToExam}w ${countdown.remainderDays}d) — ${countdown.datesDisplay}`;

  const filingLine =
    countdown.filingPhase === 'open_now'
      ? `LERIS Filing: OPEN until ${fmt(countdown.applicationDeadline)} (${countdown.daysToFilingClose}d left)`
      : countdown.filingPhase === 'opens_in'
        ? `LERIS Filing: ${fmt(countdown.applicationStart)} – ${fmt(countdown.applicationDeadline)} (opens in ${countdown.daysToFilingOpen}d)`
        : countdown.filingPhase === 'closed'
          ? `LERIS Filing: Closed ${fmt(countdown.applicationDeadline)}`
          : 'LERIS Filing: TBA';

  const resultsLine = countdown.resultsReleased
    ? `Results: Released ${fmt(countdown.resultsReleased)}`
    : countdown.resultsTarget
      ? `Target Results: ${fmt(countdown.resultsTarget)}`
      : '';

  return [displayTitle, statusLine, filingLine, resultsLine, `Official PRC schedule & .ics: ${pageUrl}`]
    .filter(Boolean)
    .join('\n');
}
