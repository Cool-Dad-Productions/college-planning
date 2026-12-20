import { describe, expect, it } from 'vitest';
import { daysSince, isStale } from '../../src/lib/freshness.ts';
import { parseState, serializeState } from '../../src/lib/url-state.ts';
import { baseCourseName, suggestionsFor } from '../../src/lib/catalog.ts';
import type { Catalog } from '../../src/lib/types.ts';

describe('freshness', () => {
  const now = new Date('2027-12-21T12:00:00Z');
  it('flags facts older than 12 months', () => {
    expect(isStale('2026-12-20', now)).toBe(true);
    expect(isStale('2027-01-10', now)).toBe(false);
    expect(isStale(undefined, now)).toBe(false);
    expect(daysSince('2027-12-20', now)).toBe(1);
  });
});

describe('url state', () => {
  const all = ['a', 'b', 'c'];
  const lenses = ['drama', 'psychology'];

  it('defaults to all colleges, general lens, requirements route', () => {
    expect(parseState('', '', all, lenses)).toEqual({
      colleges: null,
      lenses: [],
      track: null,
      route: { name: 'requirements' },
    });
  });

  it('round-trips a filtered, lens-compared view', () => {
    const s = parseState('?c=a,c&lens=drama,psychology', '#/timeline', all, lenses);
    expect(s).toEqual({
      colleges: ['a', 'c'],
      lenses: ['drama', 'psychology'],
      track: null,
      route: { name: 'timeline' },
    });
    expect(serializeState(s, all)).toBe('?c=a,c&lens=drama,psychology#/timeline');
  });

  it('drops unknown ids and omits c when everything is selected', () => {
    const s = parseState('?c=a,zzz&lens=bogus', '#/college/b', all, lenses);
    expect(s.colleges).toEqual(['a']);
    expect(s.lenses).toEqual([]);
    expect(s.route).toEqual({ name: 'college', id: 'b' });
    expect(serializeState({ ...s, colleges: ['a', 'b', 'c'] }, all)).toBe('#/college/b');
  });

  it('keeps an empty selection distinct from all', () => {
    const url = serializeState(
      { colleges: [], lenses: [], track: null, route: { name: 'requirements' } },
      all,
    );
    expect(url).toBe('?c=#/requirements');
    expect(parseState('?c=', '', all, lenses).colleges).toEqual([]);
  });

  it('keeps a non-default course-plan track and drops unknown or default ones', () => {
    const tracks = ['standard', 'accelerated'];
    const s = parseState('?track=accelerated', '#/timeline', all, lenses, tracks);
    expect(s.track).toBe('accelerated');
    expect(serializeState(s, all)).toBe('?track=accelerated#/timeline');
    expect(parseState('?track=standard', '', all, lenses, tracks).track).toBeNull();
    expect(parseState('?track=bogus', '', all, lenses, tracks).track).toBeNull();
  });
});

describe('catalog suggestions', () => {
  const catalog: Catalog = {
    label: 'Her high school',
    checked: '2026-12-20',
    subjects: {
      math: {
        sequences: [{ name: 'Typical', steps: ['Algebra I', 'Geometry', 'Algebra II'] }],
        courses: [
          { name: 'Algebra II', levels: ['standard'] },
          { name: 'Algebra II G/T', levels: ['gt'] },
          { name: 'Algebra I', levels: ['standard'] },
        ],
      },
    },
  };

  it('normalises level suffixes', () => {
    expect(baseCourseName('Algebra II G/T')).toBe('algebra ii');
    expect(baseCourseName('Biology (Honors)')).toBe('biology');
    expect(baseCourseName('Algebra I')).not.toBe(baseCourseName('Algebra II'));
  });

  it('annotates each step with available levels', () => {
    const [s] = suggestionsFor('math', catalog);
    expect(s.steps.find((x) => x.name === 'Algebra II')!.levels.sort()).toEqual(['gt', 'standard']);
    expect(s.steps.find((x) => x.name === 'Geometry')!.levels).toEqual([]);
    expect(suggestionsFor('science', catalog)).toEqual([]);
  });
});
