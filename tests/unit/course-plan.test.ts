import { describe, expect, it } from 'vitest';
import { buildCoursePlan, yearStatus } from '../../src/lib/course-plan.ts';
import type { CoursePlan } from '../../src/lib/types.ts';
import * as data from '../../src/data.ts';
import { baseline, drama, elite, psych, pub } from './fixtures.ts';

const plan: CoursePlan = {
  checked: '2026-12-20',
  tracks: [
    { id: 'standard', label: 'Standard', summary: '' },
    { id: 'fast', label: 'Fast', summary: '' },
  ],
  rows: [
    { id: 'science', label: 'Science', subject: 'science' },
    { id: 'arts', label: 'Fine arts', subject: 'arts' },
    { id: 'other', label: 'Other' },
    { id: 'electives', label: 'Electives' },
  ],
  entries: [
    { row: 'science', grade: 9, track: 'standard', course: 'Earth Science' },
    { row: 'science', grade: 9, track: 'fast', course: 'Biology Advanced' },
    { row: 'science', grade: 12, course: 'AP science' },
    { row: 'science', grade: 12, lens: 'psychology', course: 'AP Biology' },
    { row: 'arts', grade: 9, course: 'Theatre Arts I' },
    { row: 'arts', grade: 10, lens: 'drama', course: 'Theatre Company' },
    { row: 'other', grade: 9, status: 'required', course: 'Health I' },
    { row: 'electives', grade: 10, lens: 'drama', course: 'Speech' },
  ],
};

const cell = (rows: ReturnType<typeof buildCoursePlan>, id: string, grade: number) =>
  rows.find((r) => r.id === id)?.cells.find((c) => c.grade === grade);

describe('course plan: year status', () => {
  it('is required up to the strictest requirement', () => {
    expect(yearStatus('science', 3, [pub, elite], baseline).status).toBe('required');
  });
  it('names who recommends a year beyond the requirement', () => {
    expect(yearStatus('science', 4, [pub, elite], baseline)).toEqual({
      status: 'recommended',
      drivers: ['Elite'],
    });
  });
  it('is optional when no selected college asks for that year', () => {
    expect(yearStatus('science', 4, [pub], baseline).status).toBe('optional');
  });
});

describe('course plan: grid', () => {
  it('picks courses for the chosen track', () => {
    const std = buildCoursePlan({ plan, track: 'standard', lenses: [], colleges: [pub], baseline });
    const fast = buildCoursePlan({ plan, track: 'fast', lenses: [], colleges: [pub], baseline });
    expect(cell(std, 'science', 9)?.courses.map((c) => c.course)).toEqual(['Earth Science']);
    expect(cell(fast, 'science', 9)?.courses.map((c) => c.course)).toEqual(['Biology Advanced']);
  });

  it('follows the selected colleges for the 4th year', () => {
    const withElite = buildCoursePlan({
      plan,
      track: 'standard',
      lenses: [],
      colleges: [pub, elite],
      baseline,
    });
    expect(cell(withElite, 'science', 12)).toMatchObject({
      status: 'recommended',
      drivers: ['Elite'],
    });
    const pubOnly = buildCoursePlan({
      plan,
      track: 'standard',
      lenses: [],
      colleges: [pub],
      baseline,
    });
    expect(cell(pubOnly, 'science', 12)?.status).toBe('optional');
  });

  it('adds lens courses after the general ones and hides them otherwise', () => {
    const general = buildCoursePlan({
      plan,
      track: 'standard',
      lenses: [],
      colleges: [pub],
      baseline,
    });
    expect(cell(general, 'science', 12)?.courses).toHaveLength(1);
    expect(cell(general, 'arts', 10)?.courses).toEqual([]);
    expect(general.find((r) => r.id === 'electives')).toBeUndefined();

    const rows = buildCoursePlan({
      plan,
      track: 'standard',
      lenses: [drama, psych],
      colleges: [pub],
      baseline,
    });
    const sci = cell(rows, 'science', 12)!;
    expect(sci.courses.map((c) => [c.course, c.lens?.id])).toEqual([
      ['AP science', undefined],
      ['AP Biology', 'psychology'],
    ]);
  });

  it('marks a lens-only year as recommended for that lens', () => {
    const rows = buildCoursePlan({
      plan,
      track: 'standard',
      lenses: [drama],
      colleges: [pub],
      baseline,
    });
    expect(cell(rows, 'arts', 10)).toMatchObject({ status: 'recommended', drivers: [] });
    expect(cell(rows, 'electives', 10)).toMatchObject({
      status: 'recommended',
      drivers: [],
    });
  });

  it('uses the fixed status on rows without a subject', () => {
    const rows = buildCoursePlan({ plan, track: 'standard', lenses: [], colleges: [], baseline });
    expect(cell(rows, 'other', 9)?.status).toBe('required');
  });
});

describe('course plan: real data', () => {
  it('fills every core subject for every grade on every track', () => {
    for (const t of data.coursePlan.tracks) {
      const rows = buildCoursePlan({
        plan: data.coursePlan,
        track: t.id,
        lenses: [],
        colleges: data.colleges,
        baseline: data.baseline,
      });
      for (const id of ['english', 'math', 'science', 'social-studies', 'world-language']) {
        const row = rows.find((r) => r.id === id);
        for (const c of row!.cells) {
          expect(c.courses.length, `${t.id} ${id} grade ${c.grade}`).toBeGreaterThan(0);
        }
      }
    }
  });
});
