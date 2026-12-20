import { describe, expect, it } from 'vitest';
import {
  buildMatrix,
  doorsOpenHeadline,
  highestInSequence,
  plannedYears,
  seasonOrder,
  type Group,
  type Row,
} from '../../src/lib/merge.ts';
import { baseline, drama, elite, keys, psych, pub } from './fixtures.ts';

const row = (groups: Group[], id: string): Row => {
  const r = groups.flatMap((g) => g.rows).find((x) => x.id === id);
  if (!r) throw new Error(`row ${id} not found`);
  return r;
};

describe('helpers', () => {
  it('plannedYears takes the larger of required and recommended', () => {
    expect(plannedYears({ key: 'math', requiredYears: 3, recommendedYears: 4 })).toBe(4);
    expect(plannedYears({ key: 'math', requiredYears: 3 })).toBe(3);
    expect(plannedYears(undefined)).toBe(0);
  });

  it('highestInSequence finds the furthest course, case-insensitively', () => {
    const seq = ['Algebra I', 'Geometry', 'Algebra II', 'Precalculus'];
    expect(highestInSequence(['geometry', 'Algebra II', 'Algebra I'], seq)).toBe('Algebra II');
    expect(highestInSequence(['Statistics'], seq)).toBeUndefined();
  });

  it('seasonOrder sorts fall before winter, and unparseable last', () => {
    const dates = ['Jan 15', 'Nov 1', 'Dec 1', 'Feb 1', 'Nov 15', 'Rolling'];
    expect([...dates].sort((a, b) => seasonOrder(a) - seasonOrder(b))).toEqual([
      'Nov 1',
      'Nov 15',
      'Dec 1',
      'Jan 15',
      'Feb 1',
      'Rolling',
    ]);
    expect(seasonOrder('November 1')).toBe(seasonOrder('Nov 1'));
  });
});

describe('keep all doors open: coursework', () => {
  const groups = buildMatrix({ colleges: [pub, elite], baseline, keys, lenses: [] });

  it('takes the strictest years, counting recommendations', () => {
    const math = row(groups, 'coursework:math');
    expect(math.doorsOpen.text).toBe('4 yrs');
    expect(math.doorsOpen.level).toBe('required');
    expect(math.doorsOpen.drivers).toEqual(['Elite']);
  });

  it('reports the highest math course across colleges', () => {
    expect(row(groups, 'coursework:math').doorsOpen.detail).toContain('through Precalculus');
  });

  it('takes the most lab years and same-language rule', () => {
    expect(row(groups, 'coursework:science').doorsOpen.detail).toContain('3 lab');
    expect(row(groups, 'coursework:world-language').doorsOpen.detail).toContain('one language');
  });

  it('never falls below the Maryland baseline', () => {
    const arts = row(groups, 'coursework:arts');
    expect(arts.doorsOpen.text).toBe('1 yr');
    expect(arts.doorsOpen.drivers).toEqual(['MD grad']);
    expect(arts.cells.pub.level).toBe('missing');
  });

  it('includes the baseline even with no colleges selected', () => {
    const only = buildMatrix({ colleges: [], baseline, keys, lenses: [] });
    expect(only).toHaveLength(1);
    expect(row(only, 'coursework:math').doorsOpen.text).toBe('3 yrs');
    expect(row(only, 'coursework:math').doorsOpen.detail).toBe('through Geometry');
  });

  it('labels required vs recommended cells', () => {
    const eng = row(groups, 'coursework:english');
    expect(eng.cells.pub).toMatchObject({ level: 'required', text: '4 yrs' });
    expect(eng.cells.elite).toMatchObject({ level: 'recommended', text: '4 yrs rec' });
  });

  it('updates when the selection changes', () => {
    const pubOnly = buildMatrix({ colleges: [pub], baseline, keys, lenses: [] });
    expect(row(pubOnly, 'coursework:math').doorsOpen.text).toBe('3 yrs');
    expect(row(pubOnly, 'coursework:math').doorsOpen.detail).toBe('through Algebra II');
  });
});

describe('keep all doors open: other categories', () => {
  const groups = buildMatrix({ colleges: [pub, elite], baseline, keys, lenses: [] });

  it('testing uses the strictest policy', () => {
    const t = row(groups, 'testing:policy');
    expect(t.doorsOpen.text).toBe('Take the SAT or ACT');
    expect(t.doorsOpen.drivers).toEqual(['Elite']);
  });

  it('SAT target is the highest middle-50% floor', () => {
    expect(row(groups, 'testing:sat').doorsOpen.text).toBe('Aim for 1500+');
    expect(row(groups, 'testing:act').cells.pub.level).toBe('missing');
  });

  it('admit rate shows the lowest', () => {
    expect(row(groups, 'profile:admit').doorsOpen.text).toBe('As low as 7%');
  });

  it('application totals essays and finds a common platform', () => {
    expect(row(groups, 'application:essays').doorsOpen.text).toBe('About 4 essays in all');
    expect(row(groups, 'application:platform').doorsOpen.text).toBe('Common App works for all');
    expect(row(groups, 'application:recs').doorsOpen.text).toBe('Ask 2 teachers');
  });

  it('deadlines are sorted by date and show the earliest', () => {
    const dl = groups.find((g) => g.id === 'deadlines')!;
    expect(dl.rows.map((r) => r.label)).toEqual(['EA', 'ED', 'RD']);
    expect(row(groups, 'deadlines::RD').doorsOpen.text).toBe('Earliest: Jan 1');
  });

  it('no lens means no major group and no lens-only deadlines', () => {
    expect(groups.some((g) => g.lens)).toBe(false);
    expect(groups.flatMap((g) => g.rows).some((r) => r.id.includes('Prescreen'))).toBe(false);
  });
});

describe('major lenses', () => {
  it('drama lens flags auditions and different paths', () => {
    const groups = buildMatrix({ colleges: [pub, elite], baseline, keys, lenses: [drama] });
    const g = groups.find((x) => x.id === 'major:drama')!;
    expect(g.label).toBe('Drama lens');
    const audition = row(groups, 'major:drama:audition');
    expect(audition.doorsOpen.text).toBe('Needed for 1 of 2');
    expect(audition.cells.elite.detail).toBe('Prescreen video first');
    expect(audition.cells.elite.highlight).toBe(true);
    expect(row(groups, 'major:drama:program').doorsOpen.text).toBe('Different path at 1 of 2');
    expect(row(groups, 'major:drama:admission').doorsOpen.drivers).toEqual(['Elite']);
    expect(row(groups, 'deadlines:drama:Prescreen').label).toBe('Drama: Prescreen');
  });

  it('folds lens courses into the doors-open column by subject', () => {
    const groups = buildMatrix({ colleges: [pub, elite], baseline, keys, lenses: [drama] });
    expect(row(groups, 'coursework:arts').doorsOpen.extras).toEqual(['Theatre (Drama)']);
    expect(row(groups, 'coursework:english').doorsOpen.extras).toEqual(['AP Literature (Drama)']);
    expect(row(groups, 'coursework:math').doorsOpen.extras).toBeUndefined();
  });

  it('compares lenses side by side without duplicating courses', () => {
    const groups = buildMatrix({ colleges: [pub, elite], baseline, keys, lenses: [drama, psych] });
    expect(groups.filter((g) => g.lens).map((g) => g.lens)).toEqual(['drama', 'psychology']);
    expect(row(groups, 'coursework:math').doorsOpen.extras).toEqual(['AP Statistics (Psychology)']);
    expect(row(groups, 'major:psychology:courses').doorsOpen.text).toBe('1 course');
  });
});

describe('headline', () => {
  it('summarises core subjects', () => {
    const groups = buildMatrix({ colleges: [pub, elite], baseline, keys, lenses: [] });
    const lines = doorsOpenHeadline(groups, ['math', 'science']);
    expect(lines).toEqual(['Math: 4 yrs (through Precalculus)', 'Science: 4 yrs (3 lab)']);
  });
});
