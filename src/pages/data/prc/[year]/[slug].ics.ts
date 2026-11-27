/**
 * One .ics per PRC exam row: /data/prc/<year>/<slug>.ics (filing deadline + exam
 * day). Built from every src/data/prc/<year>.json, so 2026 and 2027 links stay live.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { PRC_YEARS } from '../../../../lib/prcFeeds';
import type { PrcExamEntry, PrcRules } from '../../../../lib/rules/types';
import { examIcs } from '../../../../lib/prcCalendar';
import { examSlug } from '../../../../lib/prcProfessions';
import { SITE } from '../../../../../site.config';

export const getStaticPaths: GetStaticPaths = () =>
  PRC_YEARS.flatMap((rules) =>
    rules.exams.map((exam) => ({
      params: { year: String(rules.year), slug: examSlug(exam.exam) },
      props: { rules, exam },
    })),
  );

export const GET: APIRoute = ({ props }) =>
  new Response(
    examIcs(props.rules as PrcRules, props.exam as PrcExamEntry, `${SITE.url}/prc-board-exam-schedule/`),
    { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } },
  );
