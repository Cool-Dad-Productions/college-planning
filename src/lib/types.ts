/** Types mirroring data/schema/*.schema.json. */

export type Tier = 'safety' | 'target' | 'stretch';
export const TIERS: Tier[] = ['safety', 'target', 'stretch'];

export interface Provenance {
  source: string;
  checked: string;
  note?: string;
}

export type Range = [number, number] | null;

export interface CourseworkEntry extends Partial<Provenance> {
  key: string;
  requiredYears?: number | null;
  recommendedYears?: number | null;
  labYears?: number | null;
  sameLanguage?: boolean;
  courses?: string[];
  recommendedCourses?: string[];
}

export type TestPolicy = 'required' | 'flexible' | 'optional' | 'blind';
export type Interview = 'none' | 'optional' | 'recommended' | 'required';
export type Interest = 'very-important' | 'important' | 'considered' | 'not-considered';
export type ReqLevel = 'required' | 'optional' | 'none';
export type Admission = 'direct' | 'declare-later' | 'limited-enrollment' | 'separate-school';

export interface SubjectCourse {
  subject: string;
  course: string;
}

export interface MajorBlock extends Provenance {
  program: string;
  school: string;
  degree: string;
  audition: ReqLevel;
  prescreen?: boolean;
  portfolio: ReqLevel;
  admission: Admission;
  differsFromGeneral?: boolean;
  recommendedCourses?: SubjectCourse[];
}

export interface Deadline {
  round: string;
  typical: string;
  lens?: string;
  note?: string;
}

export interface College {
  id: string;
  name: string;
  shortName: string;
  tier: Tier;
  location: { city: string; state: string };
  type: 'public' | 'private';
  website: string;
  note?: string;
  /** Why this college is on the list, if known. Shown as a chip tooltip. */
  whyChosen?: string;
  profile: Provenance & {
    admitRate: number;
    dataYear?: string;
    gpaMid50?: Range;
    avgGpa?: number | null;
    satMid50?: Range;
    actMid50?: Range;
    top10Pct?: number | null;
  };
  coursework: CourseworkEntry[];
  testing: Provenance & { policy: TestPolicy; apIbNote?: string };
  application: Provenance & {
    platforms: string[];
    supplementalEssays: number;
    teacherRecs: number;
    counselorRec: boolean;
    interview: Interview;
    demonstratedInterest: Interest;
  };
  majors: Record<string, MajorBlock>;
  deadlines: Provenance & { items: Deadline[] };
}

export interface Baseline {
  id: string;
  name: string;
  shortName: string;
  source: string;
  checked: string;
  note?: string;
  totalCredits?: number;
  coursework: CourseworkEntry[];
  other?: { label: string; detail: string; source?: string }[];
}

export interface CourseworkKey {
  key: string;
  label: string;
  sequence?: string[];
  hasLabs?: boolean;
}

export interface Category {
  id: CategoryId;
  letter: string;
  label: string;
}
export type CategoryId =
  'coursework' | 'testing' | 'profile' | 'application' | 'major' | 'deadlines';

export interface RequirementKeys {
  categories: Category[];
  coursework: CourseworkKey[];
}

export interface Lens {
  id: string;
  label: string;
  icon: string;
  summary: string;
  recommendedCourses: SubjectCourse[];
  milestones: { grade: number; text: string }[];
}

export type CourseLevel = 'standard' | 'honors' | 'gt' | 'ap' | 'dual-enrollment';

export interface Catalog {
  label: string;
  checked: string;
  note?: string;
  subjects: Record<
    string,
    {
      note?: string;
      sequences: { name: string; steps: string[]; note?: string }[];
      courses?: { name: string; levels: CourseLevel[]; grades?: number[]; note?: string }[];
    }
  >;
}

export interface TimelineItem {
  grade: number;
  term?: 'fall' | 'winter' | 'spring' | 'summer' | 'year';
  text: string;
  lens?: string;
}

export type PlanStatus = 'required' | 'recommended' | 'optional';

export interface CoursePlan {
  checked: string;
  note?: string;
  tracks: { id: string; label: string; summary: string }[];
  rows: { id: string; label: string; subject?: string }[];
  entries: {
    row: string;
    grade: number;
    course: string;
    alt?: string;
    note?: string;
    track?: string;
    lens?: string;
    status?: PlanStatus;
  }[];
}
