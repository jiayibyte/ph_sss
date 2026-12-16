import { describe, expect, it } from 'vitest';
import prc2027 from '../data/prc/2027.json';
import type { PrcExamEntry } from './rules/types';
import {
  computeExamCountdown,
  daysBetween,
  defaultRoundIndex,
  formatCountdownShareText,
} from './prcCountdown';

const byName = new Map((prc2027.exams as PrcExamEntry[]).map((e) => [e.exam, e]));

describe('PRC exam countdown engine', () => {
  it('computes exact calendar day deltas without timezone drift', () => {
    expect(daysBetween('2026-12-16', '2026-12-16')).toBe(0);
    expect(daysBetween('2026-12-16', '2027-01-01')).toBe(16);
    expect(daysBetween('2027-05-18', '2027-05-17')).toBe(-1);
  });

  it('tracks opens_in, open_now, closed, in_progress, and held states accurately', () => {
    const pnle1 = byName.get('Nurses (PNLE)')!;
    // On Dec 16, 2026: PNLE May 17–18, 2027 filing opens per 2027.json
    const beforeFiling = computeExamCountdown(pnle1, '2026-12-16', 4);
    expect(beforeFiling.examPhase).toBe('upcoming');
    expect(beforeFiling.filingPhase).toBe('opens_in');
    expect(beforeFiling.daysToExam).toBe(152);
    expect(beforeFiling.daysToFilingOpen).toBe(daysBetween('2026-12-16', pnle1.application_start!));
    expect(beforeFiling.totalStudyHours).toBe(608);
    expect(beforeFiling.phases.reduce((s, p) => s + p.days, 0)).toBe(152);

    // During open filing window
    const duringFiling = computeExamCountdown(pnle1, '2027-03-01', 6);
    expect(duringFiling.filingPhase).toBe('open_now');
    expect(duringFiling.daysToFilingClose).toBe(daysBetween('2027-03-01', pnle1.application_deadline!));

    // After filing closes, before exam
    const afterFiling = computeExamCountdown(pnle1, '2027-05-01', 4);
    expect(afterFiling.filingPhase).toBe('closed');
    expect(afterFiling.examPhase).toBe('upcoming');

    // Exam day 2 -> in_progress
    const onDay2 = computeExamCountdown(pnle1, '2027-05-18', 4);
    expect(onDay2.examPhase).toBe('in_progress');
    expect(onDay2.daysToExam).toBe(0);

    // After exam ends -> held
    const afterExam = computeExamCountdown(pnle1, '2027-05-19', 4);
    expect(afterExam.examPhase).toBe('held');
    expect(afterExam.daysToExam).toBe(0);
  });

  it('recognizes filing-open-now exams on Dec 16, 2026 (e.g., Master Plumbers & LET)', () => {
    const mple = byName.get('Master Plumbers')!;
    const res = computeExamCountdown(mple, '2026-12-16', 4);
    expect(res.filingPhase).toBe('open_now');
    expect(res.daysToFilingClose).toBe(23);
  });

  it('picks the first upcoming round as default and falls back to last when all held', () => {
    const rounds = [byName.get('Nurses (PNLE)')!, byName.get('Nurses (PNLE, 2nd exam)')!];
    expect(defaultRoundIndex(rounds, '2026-12-16')).toBe(0);
    expect(defaultRoundIndex(rounds, '2027-05-19')).toBe(1);
    expect(defaultRoundIndex(rounds, '2027-12-01')).toBe(1);
  });

  it('formats a clean share summary containing dates, filing window and URL', () => {
    const pnle1 = byName.get('Nurses (PNLE)')!;
    const c = computeExamCountdown(pnle1, '2026-12-16', 4);
    const text = formatCountdownShareText('PNLE 2027', c, 'https://aytool.com/nursing-board-exam-schedule/');
    expect(text).toContain('152 days to go');
    expect(text).toContain('LERIS Filing:');
    expect(text).toContain('https://aytool.com/nursing-board-exam-schedule/');
  });
});
