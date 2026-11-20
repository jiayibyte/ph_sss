import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DATASETS, PAGE_DATA, PAGE_SOURCE, SCHEDULED, datasetLastVerified, pageDates, pageOwnFiles, pageSourceFiles, scheduledChangesReached } from './lastmod.mjs';
import { ALL_TOOLS, TRUST_PAGES } from './pages';

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Date of the commit that added a file ('' outside a git checkout or in a shallow clone without it). */
function addedOn(file: string): string {
  try {
    const out = execFileSync('git', ['log', '--diff-filter=A', '--format=%cs', '--', file], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    return out.trim().split('\n').filter(Boolean).at(-1) ?? '';
  } catch {
    return '';
  }
}

describe('lastmod', () => {
  it('every dataset directory has a newest <year>.json with meta.last_verified', () => {
    for (const key of DATASETS) expect(datasetLastVerified(key)).toMatch(ISO);
  });

  it('PAGE_DATA only references real pages and real datasets', () => {
    for (const [p, keys] of Object.entries(PAGE_DATA)) {
      for (const f of pageSourceFiles(p)) expect(existsSync(f), `${p} → ${f}`).toBe(true);
      for (const k of keys) expect(DATASETS).toContain(k);
    }
  });

  it('dynamic-route pages point at the template and the copy config', () => {
    for (const [p, files] of Object.entries(PAGE_SOURCE)) {
      expect(files.length).toBeGreaterThan(1);
      for (const f of files) expect(existsSync(f), `${p} → ${f}`).toBe(true);
    }
  });

  it('exam source checks and subscription copy participate in page freshness', () => {
    for (const p of Object.keys(PAGE_DATA).filter((p) => p.endsWith('-board-exam-schedule/'))) {
      const sources = pageSourceFiles(p);
      expect(sources).toContain('src/data/prc/next-schedule-status.json');
      expect(sources).toContain('src/components/PrcScheduleStatus.astro');
      if (p !== '/prc-board-exam-schedule/') expect(sources).toContain('src/components/PrcSubscribe.astro');
    }
    expect(pageSourceFiles('/sss-contribution-table/')).not.toContain('src/data/prc/next-schedule-status.json');
  });

  it('site chrome never moves a page date', () => {
    // A layout or byline edit is on every page at once; counting it re-dates the whole sitemap in one deploy.
    const chrome = [
      'src/layouts/BaseLayout.astro',
      'src/layouts/ToolPageLayout.astro',
      'src/layouts/InfoPageLayout.astro',
      'src/components/ContentEvidence.astro',
      'src/lib/pageEvidence.ts',
      'src/lib/editorial.ts',
    ];
    const paths = ['/', ...ALL_TOOLS.map((t) => t.href), ...TRUST_PAGES.map((t) => t.href)];
    expect(paths.length).toBeGreaterThan(60);
    for (const p of paths) {
      for (const f of chrome) expect(pageSourceFiles(p), `${p} is dated by ${f}`).not.toContain(f);
    }
  });

  it('datePublished comes from the page itself, not from an older shared file', () => {
    // Shared content (a correction log, the PRC source check) may move dateModified only.
    for (const p of ['/nursing-board-exam-schedule/', '/prc-board-exam-schedule/', '/let-board-exam-schedule/', '/data/']) {
      expect(pageSourceFiles(p).length, p).toBeGreaterThan(pageOwnFiles(p).length);
      for (const f of pageOwnFiles(p)) expect(pageSourceFiles(p)).toContain(f);
    }
    // Against real history: these pages were added weeks after the layout they use.
    const layout = addedOn('src/layouts/ToolPageLayout.astro');
    for (const [p, file] of [
      ['/kasambahay-minimum-wage/', 'src/pages/kasambahay-minimum-wage.astro'],
      ['/minimum-wage-philippines/', 'src/pages/minimum-wage-philippines.astro'],
      ['/nursing-board-exam-schedule/', 'src/pages/nursing-board-exam-schedule.astro'],
    ]) {
      const added = addedOn(file);
      if (!ISO.test(layout) || !ISO.test(added) || added <= layout) continue; // no usable git history here
      expect(pageDates(p).published, p).toBe(added);
    }
  }, 30_000); // a few dozen `git` spawns: slow on Windows

  it('every calculator/schedule page that renders rule data is registered', () => {
    // Prose-only guides (OEC, the four "how to get a number" pages) render no dataset.
    const proseOnly = new Set([
      '/oec-exemption/',
      '/how-to-get-sss-number/',
      '/how-to-get-tin-number/',
      '/how-to-get-pagibig-mid-number/',
      '/how-to-get-philhealth-number/',
      '/first-time-jobseeker/',
    ]);
    const expected = ALL_TOOLS.map((t) => t.href).filter((h) => !proseOnly.has(h));
    for (const href of expected) expect(Object.keys(PAGE_DATA)).toContain(href);
  });

  it('returns ISO dates with published ≤ modified', () => {
    for (const p of ['/', '/about/', '/sss-contribution-table/', '/nursing-board-exam-schedule/']) {
      const { published, modified } = pageDates(p);
      expect(published).toMatch(ISO);
      expect(modified).toMatch(ISO);
      expect(published <= modified).toBe(true);
    }
  }, 30_000); // ~25 `git` spawns; on a busy Windows machine they overran the 5 s default and failed a deploy's test step

  it('scheduled wage changes move lastmod on their effectivity date, not before', () => {
    for (const p of Object.keys(SCHEDULED)) expect(Object.keys(PAGE_DATA)).toContain(p);
    expect(scheduledChangesReached('/minimum-wage-philippines/', '2026-09-25')).toEqual([]);
    expect(scheduledChangesReached('/minimum-wage-philippines/', '2026-09-26')).toEqual(['2026-09-26']);
    expect(scheduledChangesReached('/minimum-wage-philippines/', '2026-10-14')).toEqual(['2026-09-26', '2026-10-14']);
    expect(scheduledChangesReached('/minimum-wage-philippines/', '2026-11-22')).toEqual(['2026-09-26', '2026-10-14', '2026-11-22']);
    expect(scheduledChangesReached('/minimum-wage-philippines/', '2026-12-01')).toEqual(['2026-09-26', '2026-10-14', '2026-11-22', '2026-12-01']);
    expect(scheduledChangesReached('/daily-rate-calculator/', '2026-12-01')).toEqual(['2026-09-26']);
    expect(scheduledChangesReached('/sss-contribution-table/', '2026-12-01')).toEqual([]);
    expect(scheduledChangesReached('/pagibig-housing-loan-calculator/', '2026-12-31')).toEqual([]);
    expect(scheduledChangesReached('/pagibig-housing-loan-calculator/', '2027-01-01')).toEqual(['2027-01-01']);
  });
});
