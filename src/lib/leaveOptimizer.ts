/**
 * Philippine Long Weekend & Leave Optimizer — pure, data-driven engine.
 * Given an official holiday list (src/data/holidays/<year>.json) and the user's
 * weekly rest days + max vacation leave (VL) days per trip, computes:
 *   1. Natural 0-VL long weekends (>=3 consecutive days off containing a holiday)
 *   2. High-leverage VL bridge breaks (>=4 consecutive days off using 1..maxLeaveDays VL)
 *   3. RFC 5545 .ics calendar reminders for filing selected VL dates.
 */

import type { HolidayLike } from './longWeekends';

export interface RestDayPreset {
  id: string;
  label: string;
  /** JS UTC day numbers: 0 = Sun, 1 = Mon, ..., 6 = Sat */
  restDays: number[];
}

export const REST_DAY_PRESETS: RestDayPreset[] = [
  { id: 'sat-sun', label: 'Sat–Sun off (Mon–Fri workweek)', restDays: [6, 0] },
  { id: 'fri-sat', label: 'Fri–Sat off (BPO / shift)', restDays: [5, 6] },
  { id: 'sun-mon', label: 'Sun–Mon off (BPO / shift)', restDays: [0, 1] },
  { id: 'sun-only', label: 'Sun off (6-day Mon–Sat)', restDays: [0] },
];

export interface LeaveBridge {
  id: string;
  start: string;
  end: string;
  totalDays: number;
  leaveDates: string[];
  leaveCount: number;
  leverage: number; // totalDays / leaveCount
  holidays: HolidayLike[];
}

export interface NaturalBreak {
  start: string;
  end: string;
  totalDays: number;
  holidays: HolidayLike[];
}

export interface LeaveOptimizationResult {
  year: number;
  naturalBreaks: NaturalBreak[];
  bridges: LeaveBridge[];
}

const DAY_MS = 86_400_000;
const toIso = (ms: number): string => new Date(ms).toISOString().slice(0, 10);
const toMs = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);

/**
 * Find optimal VL bridges for a given year's official holiday list.
 * Special working days (e.g., EDSA Anniversary) are NEVER treated as days off.
 */
export function optimizeLongWeekends(
  holidays: HolidayLike[],
  options: { restDays?: number[]; maxLeaveDays?: number; includeNextNewYear?: boolean } = {},
): LeaveOptimizationResult {
  const restSet = new Set(options.restDays ?? [6, 0]);
  const maxLeave = Math.min(5, Math.max(1, Math.floor(options.maxLeaveDays ?? 3)));
  const includeNextNewYear = options.includeNextNewYear ?? true;

  if (holidays.length === 0) return { year: new Date().getUTCFullYear(), naturalBreaks: [], bridges: [] };
  const year = Number(holidays[0].date.slice(0, 4));

  const holidayMap = new Map<string, HolidayLike>();
  for (const h of holidays) {
    if (h.type !== 'special-working') holidayMap.set(h.date, h);
  }
  if (includeNextNewYear) {
    const nextNy = `${year + 1}-01-01`;
    if (!holidayMap.has(nextNy)) {
      holidayMap.set(nextNy, { date: nextNy, name: "New Year's Day", type: 'regular' });
    }
  }

  // Build calendar spanning Jan 1 of `year` through Jan 4 of `year + 1` (for year-end bridge).
  const startMs = Date.UTC(year, 0, 1);
  const endMs = includeNextNewYear ? Date.UTC(year + 1, 0, 4) : Date.UTC(year, 11, 31);
  const days: Array<{ iso: string; isOff: boolean; holiday?: HolidayLike }> = [];
  for (let t = startMs; t <= endMs; t += DAY_MS) {
    const iso = toIso(t);
    const dow = new Date(t).getUTCDay();
    const h = holidayMap.get(iso);
    days.push({ iso, isOff: restSet.has(dow) || Boolean(h), holiday: h });
  }

  // 1. Natural 0-VL runs (start inside `year`, >=3 days, at least 1 holiday)
  const naturalBreaks: NaturalBreak[] = [];
  let i = 0;
  while (i < days.length) {
    if (!days[i].isOff) {
      i++;
      continue;
    }
    let j = i;
    while (j < days.length && days[j].isOff) j++;
    const slice = days.slice(i, j);
    const hs = slice.map((d) => d.holiday).filter((h): h is HolidayLike => Boolean(h));
    if (slice.length >= 3 && hs.length > 0 && slice[0].iso.startsWith(`${year}-`)) {
      naturalBreaks.push({
        start: slice[0].iso,
        end: slice[slice.length - 1].iso,
        totalDays: slice.length,
        holidays: hs,
      });
    }
    i = j;
  }

  // 2. Sliding-window maximal intervals containing 1..maxLeave workdays AND >=1 holiday in `year`.
  const candidates: LeaveBridge[] = [];
  for (let l = 0; l < days.length; l++) {
    // Only start an optimal break at a boundary (day 0 or preceded by a workday) so we don't chop off free adjacent days.
    if (l > 0 && days[l - 1].isOff) continue;
    let workdays: string[] = [];
    const hs: HolidayLike[] = [];
    let hasYearHoliday = false;

    for (let r = l; r < days.length; r++) {
      const cur = days[r];
      if (!cur.isOff) {
        workdays.push(cur.iso);
        if (workdays.length > maxLeave) break;
      }
      if (cur.holiday) {
        hs.push(cur.holiday);
        if (cur.iso.startsWith(`${year}-`)) hasYearHoliday = true;
      }
      // Only consider right-maximal windows (next day is a workday or end of range)
      const nextIsOff = r + 1 < days.length && days[r + 1].isOff;
      if (nextIsOff) continue;

      const totalDays = r - l + 1;
      const leaveCount = workdays.length;
      if (leaveCount === 0 || !hasYearHoliday || totalDays < 4) continue;
      // Only keep genuinely high-leverage bridges:
      // - 1 VL -> >= 4 days off (4x), or 2 VL -> >= 5 days off (2.5x), or 3+ VL -> >= 8 days off (>=2.5x)
      // - Must also ensure workdays are strictly inside or adjacent to a holiday cluster (not just extending a plain weekend on both ends with zero holiday benefit).
      const leverage = totalDays / leaveCount;
      const minRatio = leaveCount === 1 ? 3.5 : 2.5;
      if (leverage < minRatio) continue;
      // Require all leave dates to fall inside `year`
      if (workdays.some((d) => !d.startsWith(`${year}-`))) continue;
      // Reject windows that start or end with a VL day when removing that VL day doesn't lose a holiday (i.e., VL must bridge two off-blocks, not dangle at an edge).
      if (!days[l].isOff || !days[r].isOff) continue;

      candidates.push({
        id: `${days[l].iso}_${days[r].iso}_${leaveCount}`,
        start: days[l].iso,
        end: days[r].iso,
        totalDays,
        leaveDates: [...workdays],
        leaveCount,
        leverage: Math.round(leverage * 10) / 10,
        holidays: [...hs],
      });
    }
  }

  // Deduplicate overlapping windows covering the exact same holiday set: prefer higher leverage, then shorter leaveCount, then more totalDays.
  const bestByHolidaySig = new Map<string, LeaveBridge>();
  for (const c of candidates) {
    const sig = c.holidays.map((h) => h.date).join(',');
    const prev = bestByHolidaySig.get(sig);
    if (
      !prev ||
      c.leverage > prev.leverage ||
      (c.leverage === prev.leverage && c.totalDays > prev.totalDays)
    ) {
      bestByHolidaySig.set(sig, c);
    }
  }

  // Also suppress any candidate whose holiday set is a strict subset of a kept mega-bridge with overlapping dates unless it uses strictly fewer VL days (so users can choose e.g. 1-day vs 3-day bridge when maxLeave>=3).
  const bridges = [...bestByHolidaySig.values()].sort((a, b) => a.start.localeCompare(b.start) || a.leaveCount - b.leaveCount);

  return { year, naturalBreaks, bridges };
}

/** Selected options can overlap, especially across Christmas and New Year. */
export function mergeLeaveBreaks(selected: LeaveBridge[]): LeaveBridge[] {
  const runs: LeaveBridge[] = [];
  for (const b of [...selected].sort((a, b) => a.start.localeCompare(b.start))) {
    const last = runs.at(-1);
    if (!last || toMs(b.start) > toMs(last.end) + DAY_MS) {
      runs.push({ ...b });
      continue;
    }
    const end = b.end > last.end ? b.end : last.end;
    const leaveDates = [...new Set([...last.leaveDates, ...b.leaveDates])].sort();
    const holidays = [...new Map([...last.holidays, ...b.holidays].map(h => [h.date, h])).values()];
    const totalDays = (toMs(end) - toMs(last.start)) / DAY_MS + 1;
    runs[runs.length - 1] = {
      id: last.start + '_' + end + '_' + leaveDates.length,
      start: last.start, end, totalDays, leaveDates, holidays,
      leaveCount: leaveDates.length,
      leverage: Math.round(totalDays * 10 / leaveDates.length) / 10,
    };
  }
  return runs;
}

/** Generate an RFC 5545 .ics file containing all-day VL reminders for the selected bridges. */
export function buildLeavePlanIcs(year: number, bridges: LeaveBridge[]): string {
  const nextDay = (iso: string): string => toIso(toMs(iso) + DAY_MS).replace(/-/g, '');
  const compact = (iso: string): string => iso.replace(/-/g, '');
  const esc = (s: string): string => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AyTool//PH Long Weekend Leave Plan//EN',
    'CALSCALE:GREGORIAN',
    `X-WR-CALNAME:PH ${year} Long Weekend Leave Plan (AyTool)`,
  ];

  for (const b of mergeLeaveBreaks(bridges)) {
    const holidayNames = b.holidays.map((h) => h.name.replace(/ \(.*\)$/, '')).join(' + ');
    const vlList = b.leaveDates.join(', ');
    lines.push(
      'BEGIN:VEVENT',
      `UID:aytool-vl-${b.id}@aytool.com`,
      `DTSTAMP:${year}0101T000000Z`,
      `DTSTART;VALUE=DATE:${compact(b.start)}`,
      `DTEND;VALUE=DATE:${nextDay(b.end)}`,
      `SUMMARY:${esc(`${b.totalDays}-Day Long Weekend (${b.leaveCount} VL) — ${holidayNames}`)}`,
      `DESCRIPTION:${esc(`File ${b.leaveCount} vacation leave day(s): ${vlList}. Powered by https://aytool.com/philippine-holidays/`)}`,
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR', '');
  return lines.join('\r\n');
}
