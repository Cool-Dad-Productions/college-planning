/**
 * All site data, bundled at build time. Colleges are discovered with
 * import.meta.glob, so adding data/colleges/<id>.json is all it takes.
 */
import type {
  Baseline,
  Catalog,
  College,
  CoursePlan,
  Lens,
  RequirementKeys,
  TimelineItem,
  Tier,
} from './lib/types.ts';
import keysJson from '../data/requirement-keys.json';
import majorsJson from '../data/majors.json';
import baselineJson from '../data/baseline/maryland-grad-reqs.json';
import catalogJson from '../data/school/catalog.json';
import timelineJson from '../data/timeline.json';
import coursePlanJson from '../data/school/course-plan.json';

const modules = import.meta.glob<College>(
  ['../data/colleges/*.json', '!../data/colleges/_*.json'],
  {
    eager: true,
    import: 'default',
  },
);

const TIER_ORDER: Record<Tier, number> = { safety: 0, target: 1, stretch: 2 };

export const colleges: College[] = Object.values(modules).sort(
  (a, b) => TIER_ORDER[a.tier] - TIER_ORDER[b.tier] || a.shortName.localeCompare(b.shortName),
);
export const collegeById = new Map(colleges.map((c) => [c.id, c]));
export const keys = keysJson as RequirementKeys;
export const lenses = (majorsJson as { lenses: Lens[] }).lenses;
export const baseline = baselineJson as Baseline;
export const catalog = catalogJson as Catalog;
export const timeline = (timelineJson as { items: TimelineItem[] }).items;
export const coursePlan = coursePlanJson as CoursePlan;
