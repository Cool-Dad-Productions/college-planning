import type { Baseline, College, Lens, RequirementKeys } from '../../src/lib/types.ts';

const p = { source: 'https://example.edu/', checked: '2026-12-20' };

export const keys: RequirementKeys = {
  categories: [
    { id: 'coursework', letter: 'A', label: 'High-school coursework' },
    { id: 'testing', letter: 'B', label: 'Testing' },
    { id: 'profile', letter: 'C', label: 'Admitted-student profile' },
    { id: 'application', letter: 'D', label: 'Application' },
    { id: 'major', letter: 'E', label: 'Major lens' },
    { id: 'deadlines', letter: 'F', label: 'Deadlines' },
  ],
  coursework: [
    { key: 'english', label: 'English' },
    {
      key: 'math',
      label: 'Math',
      sequence: ['Algebra I', 'Geometry', 'Algebra II', 'Precalculus', 'Calculus'],
    },
    { key: 'science', label: 'Science', hasLabs: true },
    { key: 'world-language', label: 'World language' },
    { key: 'arts', label: 'Fine arts' },
  ],
};

export const baseline: Baseline = {
  id: 'md-baseline',
  name: 'Maryland high-school graduation',
  shortName: 'MD grad',
  ...p,
  coursework: [
    { key: 'english', requiredYears: 4, ...p },
    { key: 'math', requiredYears: 3, courses: ['Algebra I', 'Geometry'], ...p },
    { key: 'science', requiredYears: 3, labYears: 2, ...p },
    { key: 'arts', requiredYears: 1, ...p },
  ],
};

export const drama: Lens = {
  id: 'drama',
  label: 'Drama',
  icon: 'theater_comedy',
  summary: '',
  recommendedCourses: [{ subject: 'arts', course: 'Theatre' }],
  milestones: [],
};
export const psych: Lens = {
  id: 'psychology',
  label: 'Psychology',
  icon: 'psychology',
  summary: '',
  recommendedCourses: [{ subject: 'math', course: 'AP Statistics' }],
  milestones: [],
};

function college(over: Partial<College> & Pick<College, 'id' | 'shortName'>): College {
  return {
    name: over.shortName,
    tier: 'target',
    location: { city: 'X', state: 'MD' },
    type: 'public',
    website: 'https://example.edu/',
    profile: { admitRate: 0.5, satMid50: [1200, 1400], actMid50: null, ...p },
    coursework: [],
    testing: { policy: 'optional', ...p },
    application: {
      platforms: ['Common App'],
      supplementalEssays: 1,
      teacherRecs: 1,
      counselorRec: true,
      interview: 'none',
      demonstratedInterest: 'not-considered',
      ...p,
    },
    majors: {
      drama: {
        program: 'Theatre',
        school: 'Arts',
        degree: 'BA',
        audition: 'none',
        portfolio: 'none',
        admission: 'declare-later',
        ...p,
      },
      psychology: {
        program: 'Psychology',
        school: 'A&S',
        degree: 'BA',
        audition: 'none',
        portfolio: 'none',
        admission: 'declare-later',
        ...p,
      },
    },
    deadlines: { items: [{ round: 'RD', typical: 'Jan 15' }], ...p },
    ...over,
  };
}

export const pub = college({
  id: 'pub',
  shortName: 'Pub',
  tier: 'safety',
  coursework: [
    { key: 'english', requiredYears: 4, ...p },
    { key: 'math', requiredYears: 3, courses: ['Algebra I', 'Geometry', 'Algebra II'], ...p },
    { key: 'science', requiredYears: 3, labYears: 2, ...p },
    { key: 'world-language', requiredYears: 2, ...p },
  ],
  deadlines: {
    items: [
      { round: 'EA', typical: 'Nov 1' },
      { round: 'RD', typical: 'Feb 1' },
    ],
    ...p,
  },
});

export const elite = college({
  id: 'elite',
  shortName: 'Elite',
  tier: 'stretch',
  type: 'private',
  profile: { admitRate: 0.07, satMid50: [1500, 1560], actMid50: [34, 35], ...p },
  coursework: [
    { key: 'english', recommendedYears: 4, ...p },
    { key: 'math', recommendedYears: 4, recommendedCourses: ['Precalculus'], ...p },
    { key: 'science', recommendedYears: 4, labYears: 3, ...p },
    { key: 'world-language', recommendedYears: 4, sameLanguage: true, ...p },
  ],
  testing: { policy: 'required', ...p },
  application: {
    platforms: ['Common App', 'Coalition'],
    supplementalEssays: 3,
    teacherRecs: 2,
    counselorRec: true,
    interview: 'optional',
    demonstratedInterest: 'considered',
    ...p,
  },
  majors: {
    drama: {
      program: 'Drama',
      school: 'School of the Arts',
      degree: 'BFA',
      audition: 'required',
      prescreen: true,
      portfolio: 'none',
      admission: 'separate-school',
      differsFromGeneral: true,
      recommendedCourses: [{ subject: 'english', course: 'AP Literature' }],
      ...p,
    },
    psychology: {
      program: 'Psychology',
      school: 'A&S',
      degree: 'BA',
      audition: 'none',
      portfolio: 'none',
      admission: 'declare-later',
      recommendedCourses: [{ subject: 'math', course: 'AP Statistics' }],
      ...p,
    },
  },
  deadlines: {
    items: [
      { round: 'ED', typical: 'Nov 1' },
      { round: 'RD', typical: 'Jan 1' },
      { round: 'Prescreen', typical: 'Dec 1', lens: 'drama' },
    ],
    ...p,
  },
});
