/**
 * Validates every data file against its JSON Schema plus cross-file rules
 * (known requirement keys, every lens present for every college, ids match
 * file names). Exits non-zero with a readable list of errors.
 *
 * Run: npm run validate
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Ajv } from 'ajv';
import addFormatsModule from 'ajv-formats';

const root = join(fileURLToPath(import.meta.url), '..', '..');
const dataDir = join(root, 'data');
const read = (p: string): unknown => JSON.parse(readFileSync(join(dataDir, p), 'utf8'));

const errors: string[] = [];
const fail = (file: string, where: string, msg: string): void => {
  errors.push(`${file}${where ? ` → ${where}` : ''}: ${msg}`);
};

// ajv-formats is CommonJS; under Node's ESM loader the default import is module.exports.
type AddFormats = typeof addFormatsModule;
const addFormats: AddFormats =
  (addFormatsModule as unknown as { default?: AddFormats }).default ?? addFormatsModule;

const ajv = new Ajv({ allErrors: true, strict: false });
addFormats(ajv);
const collegeSchema = read('schema/college.schema.json') as object;
ajv.addSchema(collegeSchema, 'college.schema.json');
const validateCollege = ajv.getSchema('college.schema.json')!;
const validateBaseline = ajv.compile(read('schema/baseline.schema.json') as object);
const validateCatalog = ajv.compile(read('schema/catalog.schema.json') as object);

interface Keys {
  coursework: { key: string; sequence?: string[] }[];
}
interface Majors {
  lenses: { id: string; recommendedCourses: { subject: string }[] }[];
}

const keys = read('requirement-keys.json') as Keys;
const majors = read('majors.json') as Majors;
const courseKeys = new Set(keys.coursework.map((k) => k.key));
const lensIds = majors.lenses.map((l) => l.id);
const mathSeq = new Set(keys.coursework.find((k) => k.key === 'math')?.sequence ?? []);
const today = new Date().toISOString().slice(0, 10);

function schemaErrors(file: string, v: { errors?: unknown }): void {
  const errs = (v.errors ?? []) as { instancePath: string; message?: string; params?: unknown }[];
  for (const e of errs) {
    const extra =
      e.params && typeof e.params === 'object' && 'additionalProperty' in e.params
        ? ` (${String((e.params as { additionalProperty: string }).additionalProperty)})`
        : e.params && typeof e.params === 'object' && 'allowedValues' in e.params
          ? ` (allowed: ${(e.params as { allowedValues: string[] }).allowedValues.join(', ')})`
          : '';
    fail(file, e.instancePath || '(root)', `${e.message ?? 'invalid'}${extra}`);
  }
}

function checkDates(file: string, value: unknown, path = ''): void {
  if (Array.isArray(value)) {
    value.forEach((v, i) => checkDates(file, v, `${path}/${i}`));
  } else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (k === 'checked' && typeof v === 'string' && v > today) {
        fail(file, `${path}/checked`, `date ${v} is in the future`);
      }
      checkDates(file, v, `${path}/${k}`);
    }
  }
}

interface CourseworkEntry {
  key: string;
  courses?: string[];
  recommendedCourses?: string[];
  labYears?: number | null;
}

function checkCoursework(file: string, entries: CourseworkEntry[]): void {
  const seen = new Set<string>();
  entries.forEach((c, i) => {
    if (!courseKeys.has(c.key)) {
      fail(file, `/coursework/${i}/key`, `unknown key "${c.key}" (see data/requirement-keys.json)`);
    }
    if (seen.has(c.key)) fail(file, `/coursework/${i}/key`, `duplicate key "${c.key}"`);
    seen.add(c.key);
    if (c.labYears != null && c.key !== 'science') {
      fail(file, `/coursework/${i}/labYears`, 'labYears only applies to science');
    }
    if (c.key === 'math') {
      for (const name of [...(c.courses ?? []), ...(c.recommendedCourses ?? [])]) {
        if (!mathSeq.has(name) && !/statistic/i.test(name)) {
          fail(
            file,
            `/coursework/${i}/courses`,
            `math course "${name}" should be one of: ${[...mathSeq].join(', ')} (or a statistics course)`,
          );
        }
      }
    }
  });
}

// --- colleges ---
const collegeFiles = readdirSync(join(dataDir, 'colleges')).filter((f) => f.endsWith('.json'));
let collegeCount = 0;
for (const f of collegeFiles) {
  const file = `data/colleges/${f}`;
  let data: Record<string, unknown>;
  try {
    data = read(`colleges/${f}`) as Record<string, unknown>;
  } catch (e) {
    fail(file, '', `not valid JSON: ${(e as Error).message}`);
    continue;
  }
  if (!validateCollege(data)) {
    schemaErrors(file, validateCollege);
    continue;
  }
  const isTemplate = f.startsWith('_');
  if (!isTemplate) {
    collegeCount++;
    if (data.id !== basename(f, '.json')) {
      fail(
        file,
        '/id',
        `id "${String(data.id)}" must match the file name "${basename(f, '.json')}"`,
      );
    }
  }
  checkCoursework(file, data.coursework as CourseworkEntry[]);
  const m = data.majors as Record<string, { recommendedCourses?: { subject: string }[] }>;
  for (const id of lensIds) {
    if (!m[id])
      fail(
        file,
        '/majors',
        `missing block for lens "${id}" (every college needs one per lens in data/majors.json)`,
      );
  }
  for (const [id, block] of Object.entries(m)) {
    if (!lensIds.includes(id))
      fail(file, `/majors/${id}`, `unknown lens "${id}" (add it to data/majors.json first)`);
    (block.recommendedCourses ?? []).forEach((rc, i) => {
      if (!courseKeys.has(rc.subject)) {
        fail(
          file,
          `/majors/${id}/recommendedCourses/${i}/subject`,
          `unknown subject "${rc.subject}"`,
        );
      }
    });
  }
  const dl = (data.deadlines as { items: { lens?: string }[] }).items;
  dl.forEach((d, i) => {
    if (d.lens && !lensIds.includes(d.lens))
      fail(file, `/deadlines/items/${i}/lens`, `unknown lens "${d.lens}"`);
  });
  checkDates(file, data);
}
if (collegeCount === 0) fail('data/colleges', '', 'no college files found');

// --- majors ---
majors.lenses.forEach((l, i) =>
  l.recommendedCourses.forEach((rc, j) => {
    if (!courseKeys.has(rc.subject)) {
      fail(
        'data/majors.json',
        `/lenses/${i}/recommendedCourses/${j}/subject`,
        `unknown subject "${rc.subject}"`,
      );
    }
  }),
);

// --- baseline ---
try {
  const baseline = read('baseline/maryland-grad-reqs.json') as { coursework: CourseworkEntry[] };
  const file = 'data/baseline/maryland-grad-reqs.json';
  if (!validateBaseline(baseline)) schemaErrors(file, validateBaseline);
  else {
    checkCoursework(file, baseline.coursework);
    checkDates(file, baseline);
  }
} catch (e) {
  fail('data/baseline/maryland-grad-reqs.json', '', (e as Error).message);
}

// --- catalog ---
try {
  const catalog = read('school/catalog.json') as { subjects: Record<string, unknown> };
  const file = 'data/school/catalog.json';
  if (!validateCatalog(catalog)) schemaErrors(file, validateCatalog);
  else {
    for (const k of Object.keys(catalog.subjects)) {
      if (!courseKeys.has(k)) fail(file, `/subjects/${k}`, `unknown subject "${k}"`);
    }
    checkDates(file, catalog);
  }
} catch (e) {
  fail('data/school/catalog.json', '', (e as Error).message);
}

// --- course plan ---
try {
  const file = 'data/school/course-plan.json';
  const validatePlan = ajv.compile(read('schema/course-plan.schema.json') as object);
  const plan = read('school/course-plan.json') as {
    tracks: { id: string }[];
    rows: { id: string; subject?: string }[];
    entries: { row: string; track?: string; lens?: string }[];
  };
  if (!validatePlan(plan)) schemaErrors(file, validatePlan);
  else {
    const trackIds = new Set(plan.tracks.map((t) => t.id));
    const rowIds = new Set(plan.rows.map((r) => r.id));
    plan.rows.forEach((r, i) => {
      if (r.subject && !courseKeys.has(r.subject))
        fail(file, `/rows/${i}/subject`, `unknown subject "${r.subject}"`);
    });
    plan.entries.forEach((e, i) => {
      if (!rowIds.has(e.row)) fail(file, `/entries/${i}/row`, `unknown row "${e.row}"`);
      if (e.track && !trackIds.has(e.track))
        fail(file, `/entries/${i}/track`, `unknown track "${e.track}"`);
      if (e.lens && !lensIds.includes(e.lens))
        fail(file, `/entries/${i}/lens`, `unknown lens "${e.lens}"`);
    });
    checkDates(file, plan);
  }
} catch (e) {
  fail('data/school/course-plan.json', '', (e as Error).message);
}

if (errors.length) {
  console.error(
    `✗ Data validation failed (${errors.length} problem${errors.length > 1 ? 's' : ''}):\n`,
  );
  for (const e of errors) console.error(`  • ${e}`);
  process.exit(1);
}
console.log(
  `✓ Data valid: ${collegeCount} colleges, ${lensIds.length} lenses, baseline, catalog and course plan.`,
);
