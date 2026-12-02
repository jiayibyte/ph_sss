/**
 * Page freshness dates — one source for the sitemap <lastmod> and for the
 * JSON-LD datePublished / dateModified emitted by BaseLayout.
 *
 * Plain Node (no TypeScript) so both astro.config.mjs and .astro frontmatter
 * can import it at build time.
 *
 *   dateModified  = max( git commit date of the page source and of the shared
 *                        content it prints (pageContentFiles),
 *                        meta.last_verified of every rule dataset the page renders,
 *                        scheduled changes already reached — a wage order or
 *                        tranche whose effectivity date has come (SCHEDULED) )
 *                   — uncommitted edits to those files count as "today".
 *   datePublished = date of the commit that added the page's own source.
 *
 * Layouts and other site chrome never move either date (see pageContentFiles).
 *
 * Adding a page that renders rule data? Register it in PAGE_DATA so a yearly
 * JSON refresh bumps its lastmod even when the .astro file is untouched.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { todayInManila } from './today.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DATA_DIR = path.join(ROOT, 'src/data');

/** Every rule dataset directory under src/data/. */
export const DATASETS = ['sss', 'philhealth', 'pagibig', 'labor', 'tax', 'holidays', 'prc', 'wages', 'ssl'];

/** Rule datasets rendered by each page (path → dataset keys). */
export const PAGE_DATA = {
  '/': ['sss', 'philhealth', 'pagibig', 'tax', 'labor', 'holidays', 'prc'], // "at a glance", quick links & FAQ
  '/sss-contribution-table/': ['sss'],
  '/sss-contribution-calculator/': ['sss'],
  '/sss-pension-calculator/': ['sss'],
  '/sss-maternity-benefit-calculator/': ['sss'],
  '/sss-salary-loan-calculator/': ['sss'],
  '/sss-sickness-benefit-calculator/': ['sss'],
  '/sss-unemployment-benefit-calculator/': ['sss'],
  '/separation-pay-calculator/': ['labor'],
  '/retirement-pay-calculator/': ['labor', 'wages'],
  '/daily-rate-calculator/': ['wages'],
  '/philhealth-contribution/': ['philhealth'],
  '/pagibig-contribution/': ['pagibig'],
  '/pagibig-mp2-calculator/': ['pagibig'],
  '/pagibig-housing-loan-calculator/': ['pagibig'],
  '/take-home-pay-calculator/': ['sss', 'philhealth', 'pagibig', 'tax'],
  '/income-tax-calculator/': ['tax', 'sss', 'philhealth', 'pagibig'],
  '/freelancer-tax-calculator/': ['tax'],
  '/pagibig-salary-loan-calculator/': ['pagibig'],
  '/service-incentive-leave-calculator/': ['labor', 'wages'],
  '/senior-citizen-discount-calculator/': ['tax'],
  '/salary-grade-table/': ['ssl', 'tax', 'philhealth', 'pagibig'],
  '/minimum-wage-philippines/': ['wages', 'tax'], // tax: minimum wage earner exemption FAQ
  '/kasambahay-minimum-wage/': ['wages', 'labor', 'sss', 'philhealth', 'pagibig'],
  '/13th-month-pay-calculator/': ['labor', 'holidays', 'ssl'], // 2026 deadline weekday/holiday + government year-end bonus
  '/holiday-pay-calculator/': ['holidays', 'labor'],
  '/philippine-holidays/': ['holidays', 'labor'],
  '/night-differential-calculator/': ['labor'],
  '/overtime-pay-calculator/': ['labor', 'wages'], // OT-per-daily-rate table includes the NCR minimum
  '/final-pay-calculator/': ['labor'],
  '/prc-board-exam-schedule/': ['prc'],
  '/board-exam-results-2026/': ['prc'],
  '/nursing-board-exam-schedule/': ['prc'],
  '/let-board-exam-schedule/': ['prc'],
  '/criminology-board-exam-schedule/': ['prc'],
  '/cpa-board-exam-schedule/': ['prc'],
  '/civil-engineering-board-exam-schedule/': ['prc'],
  '/physician-board-exam-schedule/': ['prc'],
  '/pharmacy-board-exam-schedule/': ['prc'],
  '/midwifery-board-exam-schedule/': ['prc'],
  '/psychometrician-board-exam-schedule/': ['prc'],
  '/radtech-board-exam-schedule/': ['prc'],
  '/medtech-board-exam-schedule/': ['prc'],
  '/electrical-engineering-board-exam-schedule/': ['prc'],
  '/mechanical-engineering-board-exam-schedule/': ['prc'],
  '/architecture-board-exam-schedule/': ['prc'],
  '/electronics-engineering-board-exam-schedule/': ['prc'],
  '/dentistry-board-exam-schedule/': ['prc'],
  '/social-work-board-exam-schedule/': ['prc'],
  '/agriculturist-board-exam-schedule/': ['prc'],
  '/customs-broker-board-exam-schedule/': ['prc'],
  '/chemical-engineering-board-exam-schedule/': ['prc'],
  '/veterinarian-board-exam-schedule/': ['prc'],
  '/physical-therapy-board-exam-schedule/': ['prc'],
  '/nutritionist-dietitian-board-exam-schedule/': ['prc'],
  '/sources/': DATASETS,
  '/data/': ['prc'],
  '/calculation-examples/': ['sss', 'labor'],
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const today = () => todayInManila();

function git(args) {
  try {
    return execFileSync('git', args, {
      cwd: ROOT,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
}

const datasetCache = new Map();

/** Parsed newest <year>.json in src/data/<key>/, with its file name. */
function readDataset(key) {
  if (datasetCache.has(key)) return datasetCache.get(key);
  const dir = path.join(DATA_DIR, key);
  const files = existsSync(dir)
    ? readdirSync(dir)
        .filter((f) => /^\d{4}\.json$/.test(f))
        .sort()
    : [];
  const newest = files.at(-1);
  if (!newest) throw new Error(`lastmod: no <year>.json found in src/data/${key}/`);
  const result = { file: newest, data: JSON.parse(readFileSync(path.join(dir, newest), 'utf8')) };
  datasetCache.set(key, result);
  return result;
}

/** meta.last_verified of the newest <year>.json in src/data/<key>/. */
export function datasetLastVerified(key) {
  const { file, data } = readDataset(key);
  const verified = data.meta?.last_verified ?? '';
  if (!ISO_DATE.test(verified)) {
    throw new Error(`lastmod: src/data/${key}/${file} has no ISO meta.last_verified`);
  }
  return verified;
}

/**
 * Changes the data already schedules. These pages are built "as of" the
 * Philippine date, so their content changes the day a wage order or tranche
 * takes effect — and lastmod should say so. path → [dataset, dates picker].
 */
const wageChangeDates = (w) => [
  w.ncr?.upcoming?.effectivity,
  ...(w.regions ?? []).map((r) => r.upcoming?.effectivity),
  ...(w.kasambahay_monthly ?? []).map((k) => k.upcoming?.effectivity),
];
const dayAfter = (iso) => (ISO_DATE.test(iso ?? '') ? new Date(Date.parse(iso + 'T00:00:00Z') + 86_400_000).toISOString().slice(0, 10) : null);
export const SCHEDULED = {
  '/minimum-wage-philippines/': ['wages', wageChangeDates],
  '/kasambahay-minimum-wage/': ['wages', (w) => (w.kasambahay_monthly ?? []).map((k) => k.upcoming?.effectivity)],
  '/daily-rate-calculator/': ['wages', (w) => [w.ncr?.upcoming?.effectivity]],
  '/overtime-pay-calculator/': ['wages', (w) => [w.ncr?.upcoming?.effectivity]],
  // The "rates may have changed" notice appears the day after the published rates lapse.
  '/pagibig-housing-loan-calculator/': ['pagibig', (p) => [dayAfter(p.housing_loan?.rates_valid_until)]],
  // The salary grade table moves to the next EO 64 tranche on its January 1 effectivity.
  '/salary-grade-table/': ['ssl', (d) => (d.tranches ?? []).map((t) => t.effective)],
};

/** Distinct scheduled change dates for a page that have been reached by `asOf` (ISO, ascending). */
export function scheduledChangesReached(pagePath, asOf = today()) {
  const entry = SCHEDULED[pagePath];
  if (!entry) return [];
  const [key, pick] = entry;
  const dates = pick(readDataset(key).data).filter((d) => typeof d === 'string' && ISO_DATE.test(d) && d <= asOf);
  return [...new Set(dates)].sort();
}

/**
 * Pages rendered by a shared dynamic route: path → the source files whose git
 * history should drive its dates (the route template and the config that
 * carries its copy). Anything not listed maps to src/pages/<slug>.astro.
 */
export const PAGE_SOURCE = Object.fromEntries(
  [
    'let', 'criminology', 'cpa', 'civil-engineering', 'physician',
    'pharmacy', 'midwifery', 'psychometrician', 'radtech', 'medtech',
    'electrical-engineering', 'mechanical-engineering', 'architecture', 'electronics-engineering', 'dentistry', 'social-work',
    'agriculturist', 'customs-broker', 'chemical-engineering', 'veterinarian', 'physical-therapy', 'nutritionist-dietitian',
  ].map((slug) => [
    `/${slug}-board-exam-schedule/`,
    ['src/pages/[slug]-board-exam-schedule.astro', 'src/lib/prcProfessionPages.ts'],
  ]),
);

/**
 * The page's own source — the files whose history IS the page's history: its
 * route file, or for a shared dynamic route the template plus the copy config.
 * These alone decide datePublished.
 */
export function pageOwnFiles(pagePath) {
  return PAGE_SOURCE[pagePath] ?? (pagePath === '/'
    ? ['src/pages/index.astro', 'src/lib/pages.ts']
    : [`src/pages/${pagePath.replace(/^\/|\/$/g, '')}.astro`]);
}

/**
 * Shared content a page prints in its main body (a dated source check, a
 * correction, a results table). Editing one changes what the page says, so it
 * moves dateModified — never datePublished.
 *
 * Site chrome is deliberately NOT listed: the layouts, the maintainer byline
 * and the sources/review box (ContentEvidence, pageEvidence.ts, editorial.ts)
 * are on every page. Counting them stamped 69 of 73 URLs "Updated November 9,
 * 2026" in one deploy and back-dated every datePublished to the day the layout
 * file was created (2026-08-19, for pages written in October). A sitemap whose
 * <lastmod> moves in bulk is one Google stops trusting, and a visible "Updated"
 * date on a page whose content did not change is exactly what its guidance
 * tells sites not to do.
 */
export function pageContentFiles(pagePath) {
  const files = [];
  if (pagePath === '/corrections/' || pagePath === '/nursing-board-exam-schedule/' || pagePath === '/prc-board-exam-schedule/') {
    files.push('src/data/editorial/corrections.json');
  }
  if (pagePath === '/data/') files.push('src/data/prc/pnle-history.json');
  if (pagePath === '/calculation-examples/') files.push('src/lib/engine/sss.ts', 'src/lib/engine/thirteenthMonth.ts', 'src/lib/engine/labor.ts');
  if (pagePath.endsWith('-board-exam-schedule/')) {
    files.push('src/components/PrcScheduleStatus.astro', 'src/data/prc/next-schedule-status.json',
      ...(pagePath === '/prc-board-exam-schedule/' ? [] : ['src/components/PrcSubscribe.astro']),
      ...(pagePath === '/nursing-board-exam-schedule/' ? ['src/data/prc/pnle-history.json'] : []));
  }
  return files;
}

/** Repo-relative files whose edits change a page's content ("/" or "/slug/"): its own source, then shared content. */
export function pageSourceFiles(pagePath) {
  return [...new Set([...pageOwnFiles(pagePath), ...pageContentFiles(pagePath)])];
}

/** First source file of a page (kept for callers that want one path). */
export function pageSourceFile(pagePath) {
  return pageSourceFiles(pagePath)[0];
}

const dateCache = new Map();

/**
 * @param {string} pagePath  e.g. "/sss-contribution-table/"
 * @returns {{ published: string, modified: string }} ISO dates (YYYY-MM-DD)
 */
export function pageDates(pagePath) {
  if (dateCache.has(pagePath)) return dateCache.get(pagePath);
  const files = pageSourceFiles(pagePath);

  // "modified": the newest commit across the page's own source and the shared
  // content it prints; any dirty file counts as edited today.
  // "published": the earliest addition among the page's OWN files only — a
  // shared file that predates the page says nothing about when the page appeared.
  const dirty = files.some((f) => git(['status', '--porcelain', '--', f]) !== '');
  const lastCommit = files
    .map((f) => git(['log', '-1', '--format=%cs', '--', f]))
    .filter((d) => ISO_DATE.test(d))
    .sort()
    .at(-1) ?? '';
  const addedCommit =
    pageOwnFiles(pagePath)
      .map((f) => git(['log', '--diff-filter=A', '--format=%cs', '--', f]).split('\n').filter(Boolean).at(-1) ?? '')
      .filter((d) => ISO_DATE.test(d))
      .sort()
      .at(0) ?? '';

  const sourceDate = dirty || !ISO_DATE.test(lastCommit) ? today() : lastCommit;
  const dataDates = (PAGE_DATA[pagePath] ?? []).map(datasetLastVerified);
  const modified = [sourceDate, ...dataDates, ...scheduledChangesReached(pagePath)].sort().at(-1);
  const published = ISO_DATE.test(addedCommit) && addedCommit <= modified ? addedCommit : modified;

  const result = { published, modified };
  dateCache.set(pagePath, result);
  return result;
}
