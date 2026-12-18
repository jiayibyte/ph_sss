/**
 * Featured profession groups for the PRC board exam schedule page.
 *
 * These drive the per-profession sections rendered under the searchable table.
 * They carry NO dates: every date is pulled from `src/data/prc/<year>.json` by
 * exact `exam` match, so a new PRC resolution updates the sections for free.
 *
 * `exams` values must match the JSON `exam` field exactly — the component
 * throws at build time on an unresolved matcher, so a rename in next year's
 * data fails the build instead of silently dropping a section.
 */

import type { PrcExamEntry } from './rules/types';

export interface ProfessionGroup {
  /** Anchor slug — stable, linkable, do not rename once published. */
  id: string;
  /** H3 text. Written in the form people search for, not PRC's table wording. */
  heading: string;
  /** Short label for the jump navigation. */
  navLabel: string;
  /** Exact `exam` values from the PRC data, in schedule order. */
  exams: string[];
  /** Other names this exam is searched under. */
  aka: string[];
  /** Dedicated page for this profession, when one exists. */
  href?: string;
}

export const PRC_PROFESSIONS: ProfessionGroup[] = [
  {
    id: 'nursing',
    heading: 'Nursing Board Exam (PNLE) 2027',
    navLabel: 'Nursing (PNLE)',
    exams: ['Nurses (PNLE)', 'Nurses (PNLE, 2nd exam)'],
    aka: ['NLE', 'PNLE', 'nurse licensure exam', 'nursing board exam', 'nursing licensure exam'],
    href: '/nursing-board-exam-schedule/',
  },
  {
    id: 'teachers-let',
    heading: 'Teachers Board Exam (LET / BLEPT) 2027',
    navLabel: 'Teachers (LET)',
    exams: [
      'Professional Teachers (LET / BLEPT)',
      'Professional Teachers (LET / BLEPT, 2nd exam)',
    ],
    aka: ['LET', 'BLEPT', 'licensure exam for teachers', 'teachers board exam'],
    href: '/let-board-exam-schedule/',
  },
  {
    id: 'criminology',
    heading: 'Criminology Board Exam 2027',
    navLabel: 'Criminology',
    exams: ['Criminologists', 'Criminologists (2nd exam)'],
    aka: ['criminologist licensure examination', 'crim board exam'],
    href: '/criminology-board-exam-schedule/',
  },
  {
    id: 'accountancy',
    heading: 'CPA Board Exam (CPALE) 2027',
    navLabel: 'CPA (CPALE)',
    exams: [
      'Certified Public Accountants (CPALE)',
      'Certified Public Accountants (CPALE, 2nd exam)',
    ],
    aka: ['CPALE', 'CPA board exam', 'accountancy licensure exam'],
    href: '/cpa-board-exam-schedule/',
  },
  {
    id: 'civil-engineering',
    heading: 'Civil Engineering Board Exam 2027',
    navLabel: 'Civil Engineering',
    exams: ['Civil Engineers', 'Civil Engineers (2nd exam)'],
    aka: ['civil engineer licensure exam', 'CE board exam'],
    href: '/civil-engineering-board-exam-schedule/',
  },
  {
    id: 'medical-technology',
    heading: 'Medical Technology Board Exam (MTLE) 2027',
    navLabel: 'Med Tech',
    exams: ['Medical Technologists', 'Medical Technologists (2nd exam)'],
    aka: ['MTLE', 'med tech board exam', 'medical technologist licensure exam'],
    href: '/medtech-board-exam-schedule/',
  },
  {
    id: 'electrical-engineering',
    heading: 'Electrical Engineering Board Exam (REE / RME) 2027',
    navLabel: 'Electrical Eng.',
    exams: [
      'Registered Electrical Engineers',
      'Registered Master Electricians',
      'Registered Electrical Engineers (2nd exam)',
      'Registered Master Electricians (2nd exam)',
    ],
    aka: ['REE', 'RME', 'rme exam schedule', 'electrical engineering board exam', 'master electrician exam'],
    href: '/electrical-engineering-board-exam-schedule/',
  },
  {
    id: 'electronics-engineering',
    heading: 'Electronics Engineering Board Exam (ECE / ECT) 2027',
    navLabel: 'Electronics Eng.',
    exams: [
      'Electronics Engineers',
      'Electronics Technicians',
      'Electronics Engineers (2nd exam)',
      'Electronics Technicians (2nd exam)',
    ],
    aka: ['ECE', 'ECT', 'electronics engineer licensure exam'],
    href: '/electronics-engineering-board-exam-schedule/',
  },
  {
    id: 'mechanical-engineering',
    heading: 'Mechanical Engineering Board Exam 2027',
    navLabel: 'Mechanical Eng.',
    exams: [
      'Mechanical Engineers',
      'Certified Plant Mechanics',
      'Mechanical Engineers (2nd exam)',
      'Certified Plant Mechanics (2nd exam)',
    ],
    aka: ['mechanical engineer licensure exam', 'ME board exam', 'certified plant mechanic exam'],
    href: '/mechanical-engineering-board-exam-schedule/',
  },
  {
    id: 'physicians',
    heading: 'Physician Licensure Exam (PLE) 2027',
    navLabel: 'Physicians (PLE)',
    exams: ['Physicians (PLE)', 'Physicians (PLE, 2nd exam)'],
    aka: ['PLE', 'medical board exam', 'physician board exam'],
    href: '/physician-board-exam-schedule/',
  },
  {
    id: 'midwifery',
    heading: 'Midwifery Board Exam 2027',
    navLabel: 'Midwifery',
    exams: ['Midwives', 'Midwives (2nd exam)'],
    aka: ['midwife licensure exam', 'midwifery board exam'],
    href: '/midwifery-board-exam-schedule/',
  },
  {
    id: 'pharmacy',
    heading: 'Pharmacist Board Exam 2027',
    navLabel: 'Pharmacy',
    exams: ['Pharmacists', 'Pharmacists (2nd exam)'],
    aka: ['pharmacy licensure exam', 'pharmacist board exam'],
    href: '/pharmacy-board-exam-schedule/',
  },
  {
    id: 'psychology',
    heading: 'Psychometrician & Psychologist Board Exam 2027',
    navLabel: 'Psychology',
    exams: ['Psychometricians', 'Psychologists'],
    aka: ['psychometrician board exam', 'psychologist licensure exam'],
    href: '/psychometrician-board-exam-schedule/',
  },
  {
    id: 'social-work',
    heading: 'Social Work Board Exam 2027',
    navLabel: 'Social Work',
    exams: ['Social Workers'],
    aka: ['social worker licensure exam', 'social work board exam'],
    href: '/social-work-board-exam-schedule/',
  },
  {
    id: 'architecture',
    heading: 'Architecture Board Exam 2027',
    navLabel: 'Architecture',
    exams: ['Architects', 'Architects (2nd exam)'],
    aka: ['architect licensure exam', 'architecture board exam'],
    href: '/architecture-board-exam-schedule/',
  },
  {
    id: 'dentistry',
    heading: 'Dentistry Board Exam 2027',
    navLabel: 'Dentistry',
    exams: [
      'Dentists (Written)',
      'Dentists (Practical)',
      'Dentists (Written, 2nd exam)',
      'Dentists (Practical, 2nd exam)',
    ],
    aka: ['dentist licensure exam', 'dental board exam'],
    href: '/dentistry-board-exam-schedule/',
  },
  {
    id: 'physical-occupational-therapy',
    heading: 'Physical & Occupational Therapy Board Exam 2027',
    navLabel: 'PT / OT',
    exams: [
      'Physical Therapists',
      'Occupational Therapists',
      'Physical Therapists (2nd exam)',
      'Occupational Therapists (2nd exam)',
    ],
    aka: ['PT board exam', 'PTLE', 'PTRP', 'OT board exam', 'physical therapist licensure exam'],
    href: '/physical-therapy-board-exam-schedule/',
  },
  {
    id: 'radiologic-technology',
    heading: 'Radiologic Technology Board Exam 2027',
    navLabel: 'Rad Tech',
    exams: ['Radiologic Technologists', 'X-Ray Technologists'],
    aka: ['radtech board exam', 'radiologic technologist licensure exam', 'x-ray technologist exam'],
    href: '/radtech-board-exam-schedule/',
  },
  {
    id: 'agriculture',
    heading: 'Agriculturist Board Exam 2027',
    navLabel: 'Agriculture',
    exams: ['Agriculturists'],
    aka: ['agriculturist licensure exam', 'agriculture board exam', 'AgLE', 'licensure examination for agriculturists'],
    href: '/agriculturist-board-exam-schedule/',
  },
  {
    id: 'chemical-engineering',
    heading: 'Chemical Engineering Board Exam 2027',
    navLabel: 'ChemE',
    exams: ['Chemical Engineers', 'Chemical Engineers (2nd exam)'],
    aka: ['ChE board exam', 'ChELE', 'ChemE board exam', 'chemical engineer licensure exam'],
    href: '/chemical-engineering-board-exam-schedule/',
  },
  {
    id: 'veterinary-medicine',
    heading: 'Veterinarian Board Exam 2027',
    navLabel: 'Vet Med',
    exams: ['Veterinarians'],
    aka: ['vet board exam', 'VMLE', 'veterinary medicine board exam', 'veterinarian licensure exam'],
    href: '/veterinarian-board-exam-schedule/',
  },
  {
    id: 'nutrition-dietetics',
    heading: 'Nutritionist-Dietitian Board Exam 2027',
    navLabel: 'Nutrition',
    exams: ['Nutritionist-Dietitians'],
    aka: ['ND board exam', 'nutrition and dietetics board exam', 'RND board exam', 'dietitian licensure exam'],
    href: '/nutritionist-dietitian-board-exam-schedule/',
  },
  {
    id: 'customs-brokers',
    heading: 'Customs Broker Board Exam 2027',
    navLabel: 'Customs Broker',
    exams: ['Customs Brokers'],
    aka: ['customs broker licensure exam', 'CBLE', 'customs broker board exam', 'customs administration board exam'],
    href: '/customs-broker-board-exam-schedule/',
  },
  {
    id: 'master-plumbers',
    heading: 'Master Plumber Board Exam (MPLE) 2027',
    navLabel: 'Master Plumber',
    exams: ['Master Plumbers', 'Master Plumbers (2nd exam)'],
    aka: ['MPLE', 'master plumber board exam', 'master plumber exam schedule', 'master plumber filing schedule'],
  },
  {
    id: 'chemical-technicians',
    heading: 'Chemical Technician Board Exam (ChemTech) 2027',
    navLabel: 'Chem Tech',
    exams: ['Chemical Technicians'],
    aka: ['ChemTech', 'chem tech board exam', 'chemical technician board exam', 'chemical technician licensure exam'],
  },
];

/** Extra search aliases for exams whose round count differs between 2026 and 2027. */
const EXTRA_SEARCH_ALIASES: Record<string, string[]> = {
  'Respiratory Therapists': ['RTLE', 'respiratory therapy board exam', 'respiratory therapist licensure exam'],
  'Respiratory Therapists (2nd exam)': ['RTLE', 'respiratory therapy board exam', 'respiratory therapist licensure exam'],
};

/** Resolve a group's exam names against the rule data. Throws on a stale matcher. */
export function resolveGroup(
  group: ProfessionGroup,
  byName: Map<string, PrcExamEntry>,
  year: number,
): PrcExamEntry[] {
  return group.exams.map((name) => {
    const entry = byName.get(name);
    if (!entry) {
      throw new Error(
        `PRC profession "${group.id}" references exam "${name}", which is not in ` +
          `src/data/prc/${year}.json. Update src/lib/prcProfessions.ts to match ` +
          `the current PRC resolution.`,
      );
    }
    return entry;
  });
}

/** URL-safe, stable id for an exam row: "Nurses (PNLE, 2nd exam)" → "nurses-pnle-2nd-exam". */
export function examSlug(examName: string): string {
  return examName
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/* ------------------------------ Table search ------------------------------ */

/** Lower-case alphanumerics only, so "med tech", "Med-Tech" and "medtech" compare equal. */
const normalize = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]+/g, '');

let searchIndex: Map<string, string[]> | undefined;

/**
 * Search terms for an exam: its PRC name plus the heading, nav label and every
 * `aka` of the profession group it belongs to — so "Nursing" finds
 * "Nurses (PNLE)", "pharmacy" finds "Pharmacists", "medtech" finds
 * "Medical Technologists". Exams outside PRC_PROFESSIONS match on name only.
 */
export function examSearchTerms(examName: string): string[] {
  if (!searchIndex) {
    searchIndex = new Map();
    for (const g of PRC_PROFESSIONS) {
      for (const name of g.exams) {
        const terms = searchIndex.get(name) ?? [];
        terms.push(g.heading, g.navLabel, ...g.aka);
        searchIndex.set(name, terms);
      }
    }
  }
  return [examName, ...(searchIndex.get(examName) ?? []), ...(EXTRA_SEARCH_ALIASES[examName] ?? [])];
}

/** Match common schedule queries without showing a different exam year. */
export function matchesExamQuery(exam: Pick<PrcExamEntry, 'exam' | 'first_date'>, query: string): boolean {
  if (!query.trim()) return true;
  const year = query.match(/\b20\d{2}\b/)?.[0];
  if (year && !exam.first_date.startsWith(year + '-')) return false;
  const q = normalize(query.replace(/\b(?:20\d{2}|schedule|dates?|philippines|prc|filing|for|of)\b/gi, ' ')) || normalize(query);
  if (!q) return false;
  return examSearchTerms(exam.exam).some((t) => normalize(t).includes(q));
}

/** Short month, to match the `dates_display` wording authored in the rule data. */
function shortDate(iso: string | null | undefined): string {
  if (!iso) return 'to be announced';
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-PH', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Build a FAQ-ready schedule sentence straight from the rule data, so FAQ
 * answers never carry a hand-typed date that goes stale on the next update.
 */
export function scheduleSentence(entries: PrcExamEntry[]): string {
  const rounds = entries.map(
    (e) => `${e.dates_display} (application deadline ${shortDate(e.application_deadline)})`,
  );
  if (rounds.length === 1) return `${rounds[0]}.`;
  return `${rounds.slice(0, -1).join('; ')} and ${rounds[rounds.length - 1]}.`;
}
