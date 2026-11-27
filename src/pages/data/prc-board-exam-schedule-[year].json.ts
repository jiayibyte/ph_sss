/**
 * Machine-readable copy of each PRC exam schedule year — the `distribution`
 * target of the Dataset schema on /prc-board-exam-schedule/, the profession
 * guides, and /board-exam-results-2026/. One endpoint per src/data/prc/<year>.json.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { PRC_YEARS } from '../../lib/prcFeeds';
import type { PrcRules } from '../../lib/rules/types';
import { SITE } from '../../../site.config';

export const getStaticPaths: GetStaticPaths = () =>
  PRC_YEARS.map((rules) => ({ params: { year: String(rules.year) }, props: { rules } }));

export const GET: APIRoute = ({ props }) => {
  const prcRules = props.rules as PrcRules;
  return new Response(
    JSON.stringify(
      {
        about: {
          publisher: SITE.name,
          page: `${SITE.url}/prc-board-exam-schedule/`,
          official_source: prcRules.meta.official_source_url,
          note: 'Transcribed from the official PRC resolution; verify on prc.gov.ph before relying on a date.',
        },
        ...prcRules,
      },
      null,
      0,
    ),
    { headers: { 'Content-Type': 'application/json; charset=utf-8' } },
  );
};
