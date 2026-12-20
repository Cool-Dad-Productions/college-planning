import { plannedYears } from './merge.ts';
import type { Baseline, College, CoursePlan, Lens, PlanStatus } from './types.ts';

export const GRADES = [9, 10, 11, 12] as const;

export interface PlanCourse {
  course: string;
  alt?: string;
  note?: string;
  /** Set when the course comes from a major lens. */
  lens?: Lens;
}

export interface PlanCell {
  grade: number;
  courses: PlanCourse[];
  /** Undefined for an empty cell. */
  status?: PlanStatus;
  /** Colleges (short names) that recommend this year beyond what is required. */
  drivers: string[];
}

export interface PlanRow {
  id: string;
  label: string;
  subject?: string;
  cells: PlanCell[];
}

export interface PlanInput {
  plan: CoursePlan;
  track: string;
  lenses: Lens[];
  colleges: College[];
  baseline: Baseline;
}

/**
 * Status of the nth year (1-4) of a subject for the selected colleges plus the
 * Maryland baseline: required if anyone requires that many years, recommended
 * if anyone recommends it, otherwise optional.
 */
export function yearStatus(
  subject: string,
  year: number,
  colleges: College[],
  baseline: Baseline,
): { status: PlanStatus; drivers: string[] } {
  const sources = [
    { name: baseline.shortName, entry: baseline.coursework.find((e) => e.key === subject) },
    ...colleges.map((c) => ({
      name: c.shortName,
      entry: c.coursework.find((e) => e.key === subject),
    })),
  ];
  if (sources.some((s) => (s.entry?.requiredYears ?? 0) >= year)) {
    return { status: 'required', drivers: [] };
  }
  const drivers = sources.filter((s) => plannedYears(s.entry) >= year).map((s) => s.name);
  return drivers.length ? { status: 'recommended', drivers } : { status: 'optional', drivers: [] };
}

/** The course plan grid for the chosen track, lenses and colleges. Empty rows are dropped. */
export function buildCoursePlan(input: PlanInput): PlanRow[] {
  const { plan, track, lenses, colleges, baseline } = input;
  const lensById = new Map(lenses.map((l) => [l.id, l]));
  const entries = plan.entries.filter(
    (e) => (!e.track || e.track === track) && (!e.lens || lensById.has(e.lens)),
  );

  const rows: PlanRow[] = [];
  for (const row of plan.rows) {
    const cells: PlanCell[] = GRADES.map((grade) => {
      const here = entries.filter((e) => e.row === row.id && e.grade === grade);
      // General courses first, then lens courses in lens order.
      here.sort(
        (a, b) =>
          (a.lens ? lenses.findIndex((l) => l.id === a.lens) + 1 : 0) -
          (b.lens ? lenses.findIndex((l) => l.id === b.lens) + 1 : 0),
      );
      const courses: PlanCourse[] = here.map((e) => ({
        course: e.course,
        alt: e.alt,
        note: e.note,
        lens: e.lens ? lensById.get(e.lens) : undefined,
      }));
      if (!courses.length) return { grade, courses, drivers: [] };

      const fixed = here.find((e) => !e.lens && e.status)?.status;
      let { status, drivers } = row.subject
        ? yearStatus(row.subject, grade - 8, colleges, baseline)
        : { status: fixed ?? ('optional' as PlanStatus), drivers: [] as string[] };
      if (fixed) status = fixed;
      // A year that is only there because of a lens is recommended for that lens.
      // Each course already carries its lens tag, so no drivers are listed.
      if (status === 'optional' && courses.every((c) => c.lens)) {
        status = 'recommended';
        drivers = [];
      }
      return { grade, courses, status, drivers };
    });
    if (cells.some((c) => c.courses.length)) {
      rows.push({ id: row.id, label: row.label, subject: row.subject, cells });
    }
  }
  return rows;
}
