/**
 * Runs the real data through the merge logic, so a data file that validates
 * but breaks rendering is still caught.
 */
import { describe, expect, it } from 'vitest';
import * as data from '../../src/data.ts';
import { buildMatrix } from '../../src/lib/merge.ts';

describe('real data', () => {
  it('loads every college file except the template', () => {
    expect(data.colleges.length).toBeGreaterThanOrEqual(6);
    expect(data.colleges.some((c) => c.id.startsWith('_'))).toBe(false);
    expect(new Set(data.colleges.map((c) => c.id)).size).toBe(data.colleges.length);
  });

  it('has a block for every lens in every college', () => {
    for (const c of data.colleges) {
      for (const l of data.lenses) expect(c.majors[l.id], `${c.id} ${l.id}`).toBeDefined();
    }
  });

  it('builds the matrix for every lens combination', () => {
    const combos = [[], ...data.lenses.map((l) => [l]), data.lenses];
    for (const lenses of combos) {
      const groups = buildMatrix({
        colleges: data.colleges,
        baseline: data.baseline,
        keys: data.keys,
        lenses,
      });
      for (const g of groups) {
        for (const r of g.rows) {
          for (const c of data.colleges) expect(r.cells[c.id], `${r.id} ${c.id}`).toBeDefined();
          expect(r.doorsOpen.text, r.id).toBeTruthy();
        }
      }
      expect(groups.filter((g) => g.lens)).toHaveLength(lenses.length);
    }
  });

  it('labels the catalog generically', () => {
    expect(data.catalog.label).toBe('Her high school');
  });
});
