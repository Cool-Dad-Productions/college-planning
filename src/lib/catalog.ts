import type { Catalog, CourseLevel } from './types.ts';

export interface Step {
  name: string;
  levels: CourseLevel[];
}

export interface Suggestion {
  name: string;
  steps: Step[];
  note?: string;
}

export const LEVEL_LABEL: Record<CourseLevel, string> = {
  standard: 'Standard',
  honors: 'Honors',
  gt: 'G/T',
  ap: 'AP',
  'dual-enrollment': 'Dual enrollment',
};

/** Strip level markers so "Algebra II G/T" and "Algebra II (Honors)" match "Algebra II". */
export function baseCourseName(name: string): string {
  return name
    .replace(/\((honors|g\/?t|gifted.*?)\)/gi, '')
    .replace(/\b(honors|g\/t|gt)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function levelsFor(step: string, catalog: Catalog, subject: string): CourseLevel[] {
  const courses = catalog.subjects[subject]?.courses ?? [];
  const target = baseCourseName(step);
  const levels = new Set<CourseLevel>();
  for (const c of courses) {
    if (baseCourseName(c.name) === target) c.levels.forEach((l) => levels.add(l));
  }
  return [...levels];
}

/** Course sequences from her high school's catalog for one subject row. */
export function suggestionsFor(subject: string, catalog: Catalog): Suggestion[] {
  const s = catalog.subjects[subject];
  if (!s) return [];
  return s.sequences.map((seq) => ({
    name: seq.name,
    note: seq.note,
    steps: seq.steps.map((name) => ({ name, levels: levelsFor(name, catalog, subject) })),
  }));
}

/** Names of AP courses offered for a subject. */
export function apCourses(subject: string, catalog: Catalog): string[] {
  return (catalog.subjects[subject]?.courses ?? [])
    .filter((c) => c.levels.includes('ap'))
    .map((c) => c.name);
}
