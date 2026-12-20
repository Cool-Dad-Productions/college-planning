/**
 * "Keep all doors open" logic.
 *
 * buildMatrix() turns the selected colleges, the Maryland baseline and the
 * selected major lenses into grouped rows. Each row has one cell per college
 * plus a doorsOpen cell: the strictest value across every selected college
 * and the baseline, so meeting it meets them all.
 *
 * Everything here is pure (no DOM), so it is unit-tested directly.
 */
import type {
  Admission,
  Baseline,
  College,
  CourseworkEntry,
  CourseworkKey,
  Interest,
  Interview,
  Lens,
  Provenance,
  ReqLevel,
  RequirementKeys,
  TestPolicy,
} from './types.ts';

export type CellLevel = 'required' | 'recommended' | 'optional' | 'none' | 'info' | 'missing';

export interface Cell {
  level: CellLevel;
  text: string;
  detail?: string;
  /** Lens-specific additions, e.g. "AP Statistics (Psychology)". */
  extras?: string[];
  note?: string;
  source?: string;
  checked?: string;
  /** The major path differs from general admission. */
  highlight?: boolean;
  /** Show the "Different from general admission" label (first row of a lens only). */
  highlightLabel?: boolean;
}

export interface DoorsOpenCell extends Cell {
  /** Short names of the colleges (or the baseline) that set the strictest value. */
  drivers: string[];
}

export interface Row {
  id: string;
  label: string;
  /** Coursework key, used to look up catalog course sequences. */
  subject?: string;
  lens?: string;
  doorsOpen: DoorsOpenCell;
  /** Maryland graduation minimum (coursework rows only). */
  baseline?: Cell;
  cells: Record<string, Cell>;
}

export interface Group {
  id: string;
  letter: string;
  label: string;
  lens?: string;
  icon?: string;
  rows: Row[];
}

export interface MatrixInput {
  colleges: College[];
  baseline: Baseline;
  keys: RequirementKeys;
  /** Selected lenses. Empty means the General lens. */
  lenses: Lens[];
}

const MISSING: Cell = { level: 'missing', text: '—' };

const prov = (p: Partial<Provenance> | undefined): Partial<Cell> =>
  p ? { note: p.note, source: p.source, checked: p.checked } : {};

const plural = (n: number, word: string): string => `${n} ${word}${n === 1 ? '' : 's'}`;
const yrs = (n: number): string => `${n} yr${n === 1 ? '' : 's'}`;

function maxBy<T>(items: T[], score: (t: T) => number): { best: number; winners: T[] } {
  let best = -Infinity;
  let winners: T[] = [];
  for (const it of items) {
    const s = score(it);
    if (s > best) {
      best = s;
      winners = [it];
    } else if (s === best) {
      winners.push(it);
    }
  }
  return { best, winners };
}

// ---------------------------------------------------------------- coursework

export function plannedYears(e: CourseworkEntry | undefined): number {
  if (!e) return 0;
  return Math.max(e.requiredYears ?? 0, e.recommendedYears ?? 0);
}

/** Highest course reached in an ordered sequence, or undefined. */
export function highestInSequence(courses: string[], sequence: string[]): string | undefined {
  let idx = -1;
  for (const c of courses) {
    const i = sequence.findIndex((s) => s.toLowerCase() === c.toLowerCase());
    if (i > idx) idx = i;
  }
  return idx >= 0 ? sequence[idx] : undefined;
}

function courseworkDetail(e: CourseworkEntry, key: CourseworkKey): string | undefined {
  const parts: string[] = [];
  if (e.labYears) parts.push(`${e.labYears} lab`);
  if (e.sameLanguage) parts.push('one language');
  const all = [...(e.courses ?? []), ...(e.recommendedCourses ?? [])];
  if (key.sequence) {
    const top = highestInSequence(all, key.sequence);
    if (top) parts.push(`through ${top}`);
    const rest = all.filter((c) => !key.sequence!.some((s) => s.toLowerCase() === c.toLowerCase()));
    parts.push(...rest);
  } else if (all.length) {
    parts.push(...all);
  }
  return parts.length ? parts.join(' · ') : undefined;
}

export function courseworkCell(e: CourseworkEntry | undefined, key: CourseworkKey): Cell {
  if (!e) return MISSING;
  const req = e.requiredYears ?? 0;
  const rec = e.recommendedYears ?? 0;
  let level: CellLevel = 'none';
  let text = 'Not required';
  if (req > 0 && rec > req) {
    level = 'required';
    text = `${req} req · ${rec} rec`;
  } else if (req > 0) {
    level = 'required';
    text = yrs(req);
  } else if (rec > 0) {
    level = 'recommended';
    text = `${yrs(rec)} rec`;
  } else if (e.courses?.length) {
    level = 'required';
    text = 'Required';
  }
  return { level, text, detail: courseworkDetail(e, key), ...prov(e) };
}

interface Source {
  name: string;
  entry: CourseworkEntry | undefined;
}

function lensCoursesFor(subject: string, input: MatrixInput): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const add = (course: string, lens: Lens): void => {
    const k = course.toLowerCase();
    if (seen.has(k)) return;
    seen.add(k);
    out.push(`${course} (${lens.label})`);
  };
  for (const lens of input.lenses) {
    for (const rc of lens.recommendedCourses) if (rc.subject === subject) add(rc.course, lens);
    for (const c of input.colleges) {
      for (const rc of c.majors[lens.id]?.recommendedCourses ?? []) {
        if (rc.subject === subject) add(rc.course, lens);
      }
    }
  }
  return out;
}

export function courseworkDoorsOpen(
  key: CourseworkKey,
  sources: Source[],
  input: MatrixInput,
): DoorsOpenCell {
  const present = sources.filter((s) => s.entry);
  const extras = lensCoursesFor(key.key, input);
  if (!present.length) {
    return extras.length
      ? { level: 'recommended', text: 'Lens courses', extras, drivers: [] }
      : { ...MISSING, drivers: [] };
  }
  const { best: planYears, winners } = maxBy(present, (s) => plannedYears(s.entry));
  const requiredMax = Math.max(...present.map((s) => s.entry!.requiredYears ?? 0));
  const labs = Math.max(...present.map((s) => s.entry!.labYears ?? 0));
  const sameLanguage = present.some((s) => s.entry!.sameLanguage);

  const allCourses = present.flatMap((s) => [
    ...(s.entry!.courses ?? []),
    ...(s.entry!.recommendedCourses ?? []),
  ]);
  const parts: string[] = [];
  if (labs) parts.push(`${labs} lab`);
  if (sameLanguage) parts.push('one language');
  if (key.sequence) {
    const top = highestInSequence(allCourses, key.sequence);
    if (top) parts.push(`through ${top}`);
  }
  const seen = new Set<string>();
  for (const c of allCourses) {
    const k = c.toLowerCase();
    if (key.sequence?.some((s) => s.toLowerCase() === k) || seen.has(k)) continue;
    seen.add(k);
    parts.push(c);
  }

  let drivers = winners.map((w) => w.name);
  if (planYears <= 0) drivers = [];
  const level: CellLevel = requiredMax > 0 ? 'required' : planYears > 0 ? 'recommended' : 'none';
  return {
    level,
    text: planYears > 0 ? yrs(planYears) : allCourses.length ? 'See courses' : 'Not required',
    detail: parts.length ? parts.join(' · ') : undefined,
    extras: extras.length ? extras : undefined,
    drivers,
  };
}

function courseworkGroup(input: MatrixInput): Group {
  const cat = input.keys.categories.find((c) => c.id === 'coursework')!;
  const rows: Row[] = [];
  for (const key of input.keys.coursework) {
    const byCollege = input.colleges.map((c) => ({
      c,
      entry: c.coursework.find((e) => e.key === key.key),
    }));
    const baseEntry = input.baseline.coursework.find((e) => e.key === key.key);
    const hasAny = baseEntry || byCollege.some((b) => b.entry);
    if (!hasAny) continue;
    const sources: Source[] = [
      { name: input.baseline.shortName, entry: baseEntry },
      ...byCollege.map((b) => ({ name: b.c.shortName, entry: b.entry })),
    ];
    rows.push({
      id: `coursework:${key.key}`,
      label: key.label,
      subject: key.key,
      doorsOpen: courseworkDoorsOpen(key, sources, input),
      baseline: courseworkCell(baseEntry, key),
      cells: Object.fromEntries(byCollege.map((b) => [b.c.id, courseworkCell(b.entry, key)])),
    });
  }
  return { id: cat.id, letter: cat.letter, label: cat.label, rows };
}

// ---------------------------------------------------------------- testing

const POLICY_RANK: Record<TestPolicy, number> = { blind: 0, optional: 1, flexible: 2, required: 3 };
const POLICY_TEXT: Record<TestPolicy, string> = {
  required: 'Required',
  flexible: 'Test-flexible',
  optional: 'Test-optional',
  blind: 'Test-blind',
};
const POLICY_LEVEL: Record<TestPolicy, CellLevel> = {
  required: 'required',
  flexible: 'required',
  optional: 'optional',
  blind: 'none',
};
const POLICY_ADVICE: Record<TestPolicy, string> = {
  required: 'Take the SAT or ACT',
  flexible: 'Take the SAT or ACT (some accept AP/IB instead)',
  optional: 'Take the SAT or ACT, then send scores only if they help',
  blind: 'No SAT/ACT needed',
};

const fmtRange = (r: [number, number]): string => `${r[0]}–${r[1]}`;

function rangeRow(
  id: string,
  label: string,
  colleges: College[],
  get: (c: College) => [number, number] | null | undefined,
  src: (c: College) => Provenance,
): Row {
  const withRange = colleges.filter((c) => get(c));
  const cells = Object.fromEntries(
    colleges.map((c) => {
      const r = get(c);
      return [
        c.id,
        r
          ? { level: 'info' as const, text: fmtRange(r), ...prov(src(c)) }
          : { ...MISSING, ...prov(src(c)) },
      ];
    }),
  );
  if (!withRange.length) return { id, label, doorsOpen: { ...MISSING, drivers: [] }, cells };
  const { best, winners } = maxBy(withRange, (c) => get(c)![0]);
  const top = get(winners[0])!;
  return {
    id,
    label,
    doorsOpen: {
      level: 'info',
      text: `Aim for ${best}+`,
      detail: `Highest middle 50%: ${fmtRange(top)}`,
      drivers: winners.map((w) => w.shortName),
    },
    cells,
  };
}

function testingGroup(input: MatrixInput): Group {
  const cat = input.keys.categories.find((c) => c.id === 'testing')!;
  const cs = input.colleges;
  const rows: Row[] = [];
  if (cs.length) {
    const { best, winners } = maxBy(cs, (c) => POLICY_RANK[c.testing.policy]);
    const strictest = (Object.keys(POLICY_RANK) as TestPolicy[]).find(
      (p) => POLICY_RANK[p] === best,
    )!;
    rows.push({
      id: 'testing:policy',
      label: 'SAT/ACT policy',
      doorsOpen: {
        level: POLICY_LEVEL[strictest],
        text: POLICY_ADVICE[strictest],
        drivers: winners.map((w) => w.shortName),
      },
      cells: Object.fromEntries(
        cs.map((c) => [
          c.id,
          {
            level: POLICY_LEVEL[c.testing.policy],
            text: POLICY_TEXT[c.testing.policy],
            detail: c.testing.apIbNote,
            ...prov(c.testing),
          },
        ]),
      ),
    });
  }
  rows.push(
    rangeRow(
      'testing:sat',
      'SAT middle 50%',
      cs,
      (c) => c.profile.satMid50,
      (c) => c.profile,
    ),
  );
  rows.push(
    rangeRow(
      'testing:act',
      'ACT middle 50%',
      cs,
      (c) => c.profile.actMid50,
      (c) => c.profile,
    ),
  );
  return { id: cat.id, letter: cat.letter, label: cat.label, rows };
}

// ---------------------------------------------------------------- profile

const pct = (n: number): string => `${Math.round(n * 100)}%`;

function profileGroup(input: MatrixInput): Group {
  const cat = input.keys.categories.find((c) => c.id === 'profile')!;
  const cs = input.colleges;
  const rows: Row[] = [];
  const cellsOf = (f: (c: College) => string | null): Record<string, Cell> =>
    Object.fromEntries(
      cs.map((c) => {
        const t = f(c);
        return [
          c.id,
          t
            ? { level: 'info' as const, text: t, ...prov(c.profile) }
            : { ...MISSING, ...prov(c.profile) },
        ];
      }),
    );

  if (cs.length) {
    const { best, winners } = maxBy(cs, (c) => -c.profile.admitRate);
    rows.push({
      id: 'profile:admit',
      label: 'Admit rate',
      doorsOpen: {
        level: 'info',
        text: `As low as ${pct(-best)}`,
        drivers: winners.map((w) => w.shortName),
      },
      cells: Object.fromEntries(
        cs.map((c) => [
          c.id,
          {
            level: 'info',
            text: pct(c.profile.admitRate),
            detail: c.profile.dataYear,
            ...prov(c.profile),
          },
        ]),
      ),
    });
  }

  const gpaOf = (c: College): number | null =>
    c.profile.gpaMid50 ? c.profile.gpaMid50[0] : (c.profile.avgGpa ?? null);
  const gpaText = (c: College): string | null =>
    c.profile.gpaMid50
      ? fmtRange(c.profile.gpaMid50)
      : c.profile.avgGpa != null
        ? `${c.profile.avgGpa.toFixed(2)} avg`
        : null;
  const withGpa = cs.filter((c) => gpaOf(c) != null);
  const gpaWin = maxBy(withGpa, (c) => gpaOf(c)!);
  rows.push({
    id: 'profile:gpa',
    label: 'High-school GPA',
    doorsOpen: withGpa.length
      ? {
          level: 'info',
          text: `Highest: ${gpaText(gpaWin.winners[0])}`,
          detail: 'Mostly A’s in your hardest available courses',
          drivers: gpaWin.winners.map((w) => w.shortName),
        }
      : { ...MISSING, drivers: [] },
    cells: cellsOf(gpaText),
  });

  const withTop = cs.filter((c) => c.profile.top10Pct != null);
  const topWin = maxBy(withTop, (c) => c.profile.top10Pct!);
  rows.push({
    id: 'profile:top10',
    label: 'Admits in top 10% of class',
    doorsOpen: withTop.length
      ? {
          level: 'info',
          text: `Up to ${pct(topWin.best)}`,
          drivers: topWin.winners.map((w) => w.shortName),
        }
      : { ...MISSING, drivers: [] },
    cells: cellsOf((c) => (c.profile.top10Pct != null ? pct(c.profile.top10Pct) : null)),
  });
  return { id: cat.id, letter: cat.letter, label: cat.label, rows };
}

// ---------------------------------------------------------------- application

const INTERVIEW_RANK: Record<Interview, number> = {
  none: 0,
  optional: 1,
  recommended: 2,
  required: 3,
};
const INTERVIEW_TEXT: Record<Interview, string> = {
  none: 'None',
  optional: 'Optional',
  recommended: 'Recommended',
  required: 'Required',
};
const INTEREST_RANK: Record<Interest, number> = {
  'not-considered': 0,
  considered: 1,
  important: 2,
  'very-important': 3,
};
const INTEREST_TEXT: Record<Interest, string> = {
  'not-considered': 'Not considered',
  considered: 'Considered',
  important: 'Important',
  'very-important': 'Very important',
};

function applicationGroup(input: MatrixInput): Group {
  const cat = input.keys.categories.find((c) => c.id === 'application')!;
  const cs = input.colleges;
  const rows: Row[] = [];
  if (!cs.length) return { id: cat.id, letter: cat.letter, label: cat.label, rows };
  const cell = (c: College, level: CellLevel, text: string, detail?: string): [string, Cell] => [
    c.id,
    { level, text, detail, ...prov(c.application) },
  ];

  // Platforms: a platform every selected college accepts covers them all.
  const common = cs[0].application.platforms.filter((p) =>
    cs.every((c) => c.application.platforms.includes(p)),
  );
  const union = [...new Set(cs.flatMap((c) => c.application.platforms))];
  rows.push({
    id: 'application:platform',
    label: 'Application platform',
    doorsOpen: common.length
      ? { level: 'info', text: `${common[0]} works for all`, drivers: [] }
      : {
          level: 'info',
          text: union.join(' + '),
          detail: 'No single platform covers every college',
          drivers: [],
        },
    cells: Object.fromEntries(cs.map((c) => cell(c, 'info', c.application.platforms.join(', ')))),
  });

  const totalEssays = cs.reduce((n, c) => n + c.application.supplementalEssays, 0);
  rows.push({
    id: 'application:essays',
    label: 'Supplemental essays',
    doorsOpen: {
      level: totalEssays ? 'required' : 'none',
      text: `About ${plural(totalEssays, 'essay')} in all`,
      detail: 'Plus the main personal essay',
      drivers: [],
    },
    cells: Object.fromEntries(
      cs.map((c) =>
        cell(
          c,
          c.application.supplementalEssays ? 'required' : 'none',
          String(c.application.supplementalEssays),
        ),
      ),
    ),
  });

  const recWin = maxBy(cs, (c) => c.application.teacherRecs);
  const anyCounselor = cs.some((c) => c.application.counselorRec);
  rows.push({
    id: 'application:recs',
    label: 'Recommendations',
    doorsOpen: {
      level: recWin.best > 0 || anyCounselor ? 'required' : 'none',
      text: `Ask ${plural(recWin.best, 'teacher')}`,
      detail: anyCounselor ? 'Plus your school counselor' : undefined,
      drivers: recWin.winners.map((w) => w.shortName),
    },
    cells: Object.fromEntries(
      cs.map((c) =>
        cell(
          c,
          c.application.teacherRecs ? 'required' : 'none',
          `${plural(c.application.teacherRecs, 'teacher')}${c.application.counselorRec ? ' + counselor' : ''}`,
        ),
      ),
    ),
  });

  const intWin = maxBy(cs, (c) => INTERVIEW_RANK[c.application.interview]);
  const intLevel = (i: Interview): CellLevel =>
    i === 'required'
      ? 'required'
      : i === 'none'
        ? 'none'
        : i === 'recommended'
          ? 'recommended'
          : 'optional';
  const strictestInterview = intWin.winners[0].application.interview;
  rows.push({
    id: 'application:interview',
    label: 'Interview',
    doorsOpen: {
      level: intLevel(strictestInterview),
      text:
        strictestInterview === 'none' ? 'None' : `${INTERVIEW_TEXT[strictestInterview]} at some`,
      drivers: strictestInterview === 'none' ? [] : intWin.winners.map((w) => w.shortName),
    },
    cells: Object.fromEntries(
      cs.map((c) =>
        cell(c, intLevel(c.application.interview), INTERVIEW_TEXT[c.application.interview]),
      ),
    ),
  });

  const diWin = maxBy(cs, (c) => INTEREST_RANK[c.application.demonstratedInterest]);
  const counts = cs.filter((c) => INTEREST_RANK[c.application.demonstratedInterest] >= 1);
  rows.push({
    id: 'application:interest',
    label: 'Demonstrated interest',
    doorsOpen: counts.length
      ? {
          level: diWin.best >= 2 ? 'recommended' : 'optional',
          text: `Counts at ${counts.length} of ${cs.length}`,
          detail: 'Visit, open their emails, attend info sessions',
          drivers: counts.map((c) => c.shortName),
        }
      : { level: 'none', text: 'Not considered', drivers: [] },
    cells: Object.fromEntries(
      cs.map((c) => {
        const r = INTEREST_RANK[c.application.demonstratedInterest];
        return cell(
          c,
          r >= 2 ? 'recommended' : r === 1 ? 'optional' : 'none',
          INTEREST_TEXT[c.application.demonstratedInterest],
        );
      }),
    ),
  });
  return { id: cat.id, letter: cat.letter, label: cat.label, rows };
}

// ---------------------------------------------------------------- majors

const REQ_TEXT: Record<ReqLevel, string> = {
  required: 'Required',
  optional: 'Optional',
  none: 'Not needed',
};
const REQ_CELL: Record<ReqLevel, CellLevel> = {
  required: 'required',
  optional: 'optional',
  none: 'none',
};
export const ADMISSION_TEXT: Record<Admission, string> = {
  direct: 'Admitted into the major',
  'declare-later': 'Declare after you enroll',
  'limited-enrollment': 'Limited enrollment',
  'separate-school': 'Apply to a separate school',
};

function majorGroup(input: MatrixInput, lens: Lens): Group {
  const cat = input.keys.categories.find((c) => c.id === 'major')!;
  const cs = input.colleges;
  const blocks = cs.map((c) => ({ c, b: c.majors[lens.id] }));
  const have = blocks.filter((x) => x.b);
  const n = cs.length;
  const cellOf = (
    b: (typeof blocks)[number]['b'],
    level: CellLevel,
    text: string,
    detail?: string,
    label = false,
  ): Cell =>
    b
      ? {
          level,
          text,
          detail,
          highlight: b.differsFromGeneral,
          highlightLabel: label && b.differsFromGeneral,
          ...prov(b),
        }
      : MISSING;

  const rows: Row[] = [];
  const differs = have.filter((x) => x.b.differsFromGeneral);
  rows.push({
    id: `major:${lens.id}:program`,
    label: 'Program',
    lens: lens.id,
    doorsOpen: {
      level: 'info',
      text: differs.length
        ? `Different path at ${differs.length} of ${n}`
        : 'Same as general admission',
      detail: differs.length ? 'Highlighted cells change how you apply' : undefined,
      drivers: differs.map((x) => x.c.shortName),
    },
    cells: Object.fromEntries(
      blocks.map(({ c, b }) => [
        c.id,
        cellOf(b, 'info', b ? `${b.degree} ${b.program}` : '', b?.school, true),
      ]),
    ),
  });

  const reqRow = (field: 'audition' | 'portfolio', label: string): Row => {
    const needed = have.filter((x) => x.b[field] === 'required');
    const optional = have.filter((x) => x.b[field] === 'optional');
    return {
      id: `major:${lens.id}:${field}`,
      label,
      lens: lens.id,
      doorsOpen: needed.length
        ? {
            level: 'required',
            text: `Needed for ${needed.length} of ${n}`,
            detail: optional.length ? `Optional at ${optional.length} more` : undefined,
            drivers: needed.map((x) => x.c.shortName),
          }
        : optional.length
          ? {
              level: 'optional',
              text: `Optional at ${optional.length} of ${n}`,
              drivers: optional.map((x) => x.c.shortName),
            }
          : { level: 'none', text: 'Not needed', drivers: [] },
      cells: Object.fromEntries(
        blocks.map(({ c, b }) => [
          c.id,
          cellOf(
            b,
            b ? REQ_CELL[b[field]] : 'missing',
            b ? REQ_TEXT[b[field]] : '',
            field === 'audition' && b?.prescreen ? 'Prescreen video first' : undefined,
          ),
        ]),
      ),
    };
  };
  rows.push(reqRow('audition', 'Audition / artistic review'));
  rows.push(reqRow('portfolio', 'Portfolio'));

  const gated = have.filter((x) => x.b.admission !== 'declare-later');
  rows.push({
    id: `major:${lens.id}:admission`,
    label: 'Getting into the major',
    lens: lens.id,
    doorsOpen: gated.length
      ? {
          level: 'required',
          text: `Extra gate at ${gated.length} of ${n}`,
          detail: 'Decide by fall of 12th grade where you apply to the major directly',
          drivers: gated.map((x) => x.c.shortName),
        }
      : { level: 'none', text: 'Declare after you enroll', drivers: [] },
    cells: Object.fromEntries(
      blocks.map(({ c, b }) => [
        c.id,
        cellOf(
          b,
          b && b.admission !== 'declare-later' ? 'required' : 'none',
          b ? ADMISSION_TEXT[b.admission] : '',
        ),
      ]),
    ),
  });

  const union: string[] = [];
  const seen = new Set<string>();
  for (const rc of [
    ...lens.recommendedCourses,
    ...have.flatMap((x) => x.b.recommendedCourses ?? []),
  ]) {
    const k = rc.course.toLowerCase();
    if (!seen.has(k)) {
      seen.add(k);
      union.push(rc.course);
    }
  }
  rows.push({
    id: `major:${lens.id}:courses`,
    label: 'Recommended high-school courses',
    lens: lens.id,
    doorsOpen: {
      level: union.length ? 'recommended' : 'none',
      text: union.length ? plural(union.length, 'course') : 'None listed',
      detail: union.join(' · ') || undefined,
      drivers: [],
    },
    cells: Object.fromEntries(
      blocks.map(({ c, b }) => {
        const list = (b?.recommendedCourses ?? []).map((r) => r.course);
        return [
          c.id,
          cellOf(
            b,
            list.length ? 'recommended' : 'none',
            list.length ? list.join(', ') : 'None listed',
          ),
        ];
      }),
    ),
  });
  return {
    id: `major:${lens.id}`,
    letter: cat.letter,
    label: `${lens.label} lens`,
    lens: lens.id,
    icon: lens.icon,
    rows,
  };
}

// ---------------------------------------------------------------- deadlines

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/**
 * Sort key for a "typical" date like "Nov 1" within an application season
 * (Aug–Jul). Unparseable dates sort last.
 */
export function seasonOrder(typical: string): number {
  const m = typical.toLowerCase().match(/([a-z]{3})[a-z]*\.?\s+(\d{1,2})/);
  if (!m) return Number.POSITIVE_INFINITY;
  const month = MONTHS.indexOf(m[1]);
  if (month < 0) return Number.POSITIVE_INFINITY;
  const seasonMonth = (month - 7 + 12) % 12; // Aug = 0
  return seasonMonth * 100 + Number(m[2]);
}

function deadlinesGroup(input: MatrixInput): Group {
  const cat = input.keys.categories.find((c) => c.id === 'deadlines')!;
  const lensIds = new Set(input.lenses.map((l) => l.id));
  const lensLabel = new Map(input.lenses.map((l) => [l.id, l.label]));
  const rounds = new Map<string, { label: string; lens?: string }>();
  for (const c of input.colleges) {
    for (const d of c.deadlines.items) {
      if (d.lens && !lensIds.has(d.lens)) continue;
      const id = `${d.lens ?? ''}:${d.round}`;
      if (!rounds.has(id)) {
        rounds.set(id, {
          label: d.lens ? `${lensLabel.get(d.lens)}: ${d.round}` : d.round,
          lens: d.lens,
        });
      }
    }
  }
  const rows: Row[] = [];
  for (const [id, r] of rounds) {
    const entries = input.colleges.map((c) => ({
      c,
      d: c.deadlines.items.find((d) => `${d.lens ?? ''}:${d.round}` === id),
    }));
    const dated = entries.filter((e) => e.d);
    const { winners } = maxBy(dated, (e) => -seasonOrder(e.d!.typical));
    rows.push({
      id: `deadlines:${id}`,
      label: r.label,
      lens: r.lens,
      doorsOpen: {
        level: 'info',
        text: `Earliest: ${winners[0].d!.typical}`,
        drivers: winners.map((w) => w.c.shortName),
      },
      cells: Object.fromEntries(
        entries.map(({ c, d }) => [
          c.id,
          d
            ? { level: 'info' as const, text: d.typical, detail: d.note, ...prov(c.deadlines) }
            : MISSING,
        ]),
      ),
    });
  }
  rows.sort((a, b) => {
    const ea = Math.min(...Object.values(a.cells).map((c) => seasonOrder(c.text)));
    const eb = Math.min(...Object.values(b.cells).map((c) => seasonOrder(c.text)));
    return ea - eb;
  });
  return { id: cat.id, letter: cat.letter, label: cat.label, rows };
}

// ---------------------------------------------------------------- public API

export function buildMatrix(input: MatrixInput): Group[] {
  const groups: Group[] = [courseworkGroup(input)];
  if (input.colleges.length) {
    groups.push(testingGroup(input), profileGroup(input), applicationGroup(input));
    for (const lens of input.lenses) groups.push(majorGroup(input, lens));
    groups.push(deadlinesGroup(input));
  }
  return groups;
}

/**
 * One-line plan for the core subjects, e.g.
 * ["Math: 4 yrs (through Precalculus)", "Science: 3 yrs (3 lab)", …].
 */
export function doorsOpenHeadline(groups: Group[], subjects: string[]): string[] {
  const cw = groups.find((g) => g.id === 'coursework');
  if (!cw) return [];
  const out: string[] = [];
  for (const s of subjects) {
    const row = cw.rows.find((r) => r.subject === s);
    if (!row || row.doorsOpen.level === 'missing' || row.doorsOpen.level === 'none') continue;
    const d = row.doorsOpen;
    out.push(`${row.label}: ${d.text}${d.detail ? ` (${d.detail})` : ''}`);
  }
  return out;
}
