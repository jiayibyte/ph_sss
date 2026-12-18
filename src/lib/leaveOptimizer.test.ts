import { describe, expect, it } from 'vitest';
import holidays2027 from '../data/holidays/2027.json';
import { buildLeavePlanIcs, mergeLeaveBreaks, optimizeLongWeekends } from './leaveOptimizer';

describe('2027 Philippine long weekend leave optimizer', () => {
  it('finds natural 0-VL long weekends and high-leverage 2027 VL bridges for Sat-Sun workers', () => {
    const res = optimizeLongWeekends(holidays2027.holidays, { restDays: [6, 0], maxLeaveDays: 3 });
    expect(res.year).toBe(2027);
    expect(res.naturalBreaks.length).toBeGreaterThanOrEqual(5);

    // Bonifacio Day (Tue Nov 30, 2027): 1 VL on Mon Nov 29 -> 4 days off (Nov 27-30, 4x leverage)
    const bonifacio = res.bridges.find((b) => b.leaveDates.includes('2027-11-29'));
    expect(bonifacio).toBeDefined();
    expect(bonifacio!.leaveCount).toBe(1);
    expect(bonifacio!.totalDays).toBe(4);
    expect(bonifacio!.leverage).toBe(4);

    // Year-end mega bridge: Dec 24-26 + 3 VL (Dec 27-29) + Dec 30-31 + Jan 1-2, 2028 = 10 days off!
    const yearEnd = res.bridges.find((b) => b.start === '2027-12-24' && b.leaveCount === 3);
    expect(yearEnd).toBeDefined();
    expect(yearEnd!.leaveDates).toEqual(['2027-12-27', '2027-12-28', '2027-12-29']);
    expect(yearEnd!.totalDays).toBe(10);

    // Feast of Immaculate Conception (Wed Dec 8): 2 VL -> 5 days off
    const dec8 = res.bridges.find((b) => b.holidays.some((h) => h.date === '2027-12-08'));
    expect(dec8).toBeDefined();
    expect(dec8!.leaveCount).toBe(2);
    expect(dec8!.totalDays).toBe(5);
  });

  it('never treats EDSA Anniversary (special-working day) as a day off', () => {
    const res = optimizeLongWeekends(holidays2027.holidays, { restDays: [6, 0], maxLeaveDays: 3 });
    const edsaBridge = res.bridges.find((b) => b.holidays.some((h) => h.date === '2027-02-25'));
    expect(edsaBridge).toBeUndefined();
  });

  it('adapts bridges to BPO shift rest days (e.g., Fri-Sat off)', () => {
    const res = optimizeLongWeekends(holidays2027.holidays, { restDays: [5, 6], maxLeaveDays: 2 });
    // National Heroes Day is Mon Aug 30; for Fri-Sat off, taking Sun Aug 29 (1 VL) gives Fri Aug 27 – Mon Aug 30 (4 days!)
    const augBridge = res.bridges.find((b) => b.leaveDates.includes('2027-08-29'));
    expect(augBridge).toBeDefined();
    expect(augBridge!.totalDays).toBe(4);
  });

  it('generates valid RFC 5545 .ics calendar content for selected bridges', () => {
    const res = optimizeLongWeekends(holidays2027.holidays, { restDays: [6, 0], maxLeaveDays: 3 });
    const ics = buildLeavePlanIcs(2027, res.bridges.slice(0, 2));
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('BEGIN:VEVENT');
    expect(ics).toContain('DTSTART;VALUE=DATE:');
    expect(ics).toContain('END:VCALENDAR');
  });
});

it('counts Dec 24–27 only once for Sun–Mon workers and exports one year-end event', () => {
  const { bridges } = optimizeLongWeekends(holidays2027.holidays, { restDays: [0, 1], maxLeaveDays: 3 });
  const runs = mergeLeaveBreaks(bridges);
  expect(runs.reduce((sum, b) => sum + b.totalDays, 0)).toBe(37);
  expect(runs.at(-1)).toMatchObject({start: '2027-12-19', end: '2028-01-03', totalDays: 16, leaveCount: 5});
  expect(buildLeavePlanIcs(2027, bridges).match(/BEGIN:VEVENT/g)).toHaveLength(5);
  expect(mergeLeaveBreaks([...bridges].reverse())).toEqual(runs);
  expect(mergeLeaveBreaks([])).toEqual([]);
});
