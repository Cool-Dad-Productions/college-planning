# College Entrance Planner: Project Plan

> **Status:** ✅ **APPROVED** on 2026-12-20
> This is the approved build plan. If something needs to change during the build, update this doc and record the change in §15 (Change log).

---

## 1. Goal

**College Entrance Planner** is a static website at **https://college.cooldad.computer**, hosted on GitHub Pages with no backend. It shows the **high-school coursework, testing, and application pieces a set of colleges expect**, so a student can choose classes from 9th grade onward in a way that keeps her options open.

- The view can be toggled and filtered by college.
- A **"keep all doors open" summary** shows the strictest requirement across the selected colleges. For example: "4 years math through Precalculus, 3 lab sciences, 3 years of one world language."
- **Major lenses** for **Drama** and **Psychology** show where those paths add or change requirements, without hiding the general path.
- Adding a college later means adding one JSON file.
- The site follows **Material Design 3** (m3.material.io).

**Timeline:** She starts 9th grade in fall 2027, applies in fall 2030, and enters college in fall 2031. Requirements change every year, so the site shows when each fact was last checked, and the data is refreshed every year (§9).

---

## 2. Approved decisions

| # | Decision | Answer |
|---|----------|--------|
| D1 | Residency | **Maryland.** UMD and Towson are in-state. |
| D2 | 4-year course planner | **Phase 2.** v1 is the requirements view. |
| D3 | Hosting | **Public repo** with GitHub Pages. No personal information about the student goes in the repo or on the site. |
| D4 | High-school courses | Use the **district course catalog** for her school, **labeled generically as "Her high school"**. The school and district are never named in the repo or on the site. The Maryland state graduation requirements are the baseline. |
| D5 | Tech stack | Vite + TypeScript + Lit + `@material/web` (Google's official M3 components). See §7. |
| D6 | Colleges | UMD, Goucher, NYU, plus the recommended **Towson** (safety), **Muhlenberg** (target), and **Northwestern** (stretch). |
| D7 | Cost data | **Not in v1.** Logged as a future enhancement (§14). |
| D8 | Major lenses | **Drama** and **Psychology**. The data model allows more to be added later. |
| D9 | Site name and domain | **"College Entrance Planner"** at **`college.cooldad.computer`**. |
| D10 | Primary audience | **Both** parent and student. Copy is written for the student. |
| D11 | Theme | M3 color scheme from a pink/purple seed (originally teal/purple; primary switched to pink 2026-12-20). |

---

## 3. Colleges (initial set)

The safety, target, and stretch tiers are **provisional**. They are based on overall admit rates for an in-state Maryland applicant and should be revisited in 11th grade, once she has a GPA and test scores. All numbers and program details are approximate and **will be checked against each college's Common Data Set and department pages in M1.**

| College | Location / type | Tier | Approx. admit rate | Drama path (to verify) | Psychology path (to verify) |
|---|---|---|---|---|---|
| University of Maryland, College Park | MD, public flagship | **Target** | ~45% | School of Theatre, Dance & Performance Studies: BA Theatre | Dept. of Psychology (College of Behavioral & Social Sciences): BS. Check whether it is a limited-enrollment major. |
| Goucher College | Towson, MD, small private liberal arts | **Safety** | ~80%+ | Theatre major. Confirm the program is healthy; Goucher cut several majors in 2018. | Psychology BA |
| New York University | NYC, private | **Stretch** | ~8–9% | Tisch School of the Arts: Drama BFA, with an artistic review (audition) required | College of Arts & Science: Psychology BA |
| Towson University | Towson, MD, public | **Safety** | ~80% | Theatre Arts: BFA Acting (audition) or BA/BS Theatre Studies | Psychology BA/BS, one of Towson's largest majors |
| Muhlenberg College | Allentown, PA, private liberal arts | **Target** | ~65% | Theatre & Dance. No audition to declare the major. | Psychology BA/BS |
| Northwestern University | Evanston, IL, private | **Stretch** | ~7% | School of Communication: Theatre BS. The arts supplement is optional. | Weinberg College of Arts & Sciences: Psychology BA |

That gives 2 safeties, 2 targets, and 2 stretches.

**Alternates for later:**
- *Safety:* Salisbury, Frostburg State
- *Target:* James Madison, Ithaca, Emerson
- *Stretch:* Michigan, Carnegie Mellon, Yale

---

## 4. What "requirements" means (data scope)

Each college is described in the categories below. Every fact carries a **source URL** and a **date checked**.

| Category | Examples | v1? |
|---|---|---|
| **A. High-school coursework** | Years required and recommended per subject (English, math, lab science, social studies, world language, arts). Specific courses, such as "Algebra II required". Rigor expectations (honors/AP). | ✅ |
| **B. Testing** | Whether tests are required, optional, or not considered (test-blind). Middle-50% SAT/ACT scores. Notes on AP/IB. | ✅ |
| **C. Admitted-student profile** | Admit rate, middle-50% GPA where published, share of admits in the top 10% of their class | ✅ |
| **D. Application components** | Application platform, supplemental essays, recommendations, interviews, whether demonstrated interest counts | ✅ |
| **E. Major lenses: Drama, Psychology** | Which school within the university, degree type (BFA/BA/BS), audition/prescreen/portfolio, direct admit vs. declare later, limited-enrollment rules, recommended high-school courses (e.g. statistics or AP Psychology, biology, and strong math for psychology) | ✅ |
| **F. Timeline / deadlines** | ED/EA/RD dates and audition windows, shown as "typical" because dates shift each year | ✅ |
| **G. Cost** | Cost of attendance and net price calculator links | ❌ Future (§14) |

The **Maryland graduation requirements** act as a baseline "college" that is always included. That way the summary never shows less than she needs to graduate.

---

## 5. v1 features

1. **College selector.** One chip per college, grouped by tier, with *Select all* and *Select by tier*. The selection is stored in the URL, so a filtered view can be bookmarked or shared.
2. **Requirements matrix.** Rows are requirements and columns are the selected colleges. Each cell shows *Required*, *Recommended*, or *—*, with notes. Rows are grouped by category (A–F) and the groups can be collapsed.
3. **"Keep all doors open" column.** Pinned as the first column. It shows the strictest value across the selected colleges plus the Maryland graduation minimum.
4. **Major lens selector.** A segmented button with **General / Drama / Psychology**.
   - The lens shows category E for that major.
   - It highlights where the major path differs from general admission, such as NYU Tisch vs. NYU's College of Arts & Science.
   - It folds major-specific course recommendations into the "keep all doors open" column.
   - Lenses can be compared side by side.
5. **Course suggestions from "Her high school".** For each subject row, the site shows the course sequence from the district catalog that meets the requirement (e.g. Algebra I → Geometry → Algebra II → Precalculus), with honors and AP options marked. The school is labeled generically.
6. **College detail page.** Everything about one college, with sources and last-checked dates.
7. **High-school timeline.** A 9th–12th grade view of milestones:
   - Keep doing theatre every year.
   - Take the PSAT in 10th and 11th grade.
   - Start an audition and portfolio file.
   - Consider AP Psychology and Statistics.
   - Record prescreen videos in the fall of 12th grade.
   - Application deadlines.
   - **Recommended courses by year:** a subject × grade grid from her high school's catalog (`data/school/course-plan.json`). It has an "Algebra I in 9th / in 8th" track toggle, adds courses for the selected major lenses, and badges each year as Required, Recommended (naming the colleges that recommend it) or Optional for the selected colleges.
8. **Data freshness flag.** Any fact checked more than 12 months ago is marked "may be out of date".
9. **M3 polish.** Responsive layouts for phone, tablet, and desktop. Light and dark themes from one M3 scheme. Accessible contrast. A print-friendly layout.

### Phase 2: 4-year course planner

- Pick catalog courses into grades 9–12.
- Live check against the selected colleges, the active major lens, and the Maryland graduation requirements: ✅ met, ⚠️ short, or ❌ missing.
- Plans are saved in the browser (`localStorage`) and can be exported and imported as JSON. Nothing is uploaded.

### Out of scope for v1

Cost data (see §14), GPA calculator, scholarship search, essay help, extracurricular tracking, and user accounts.

---

## 6. UX sketch

```
┌──────────────────────────────────────────────────────────────┐
│  College Entrance Planner    [Requirements] [Timeline] [⋮]  │  ← M3 top app bar + nav
├──────────────────────────────────────────────────────────────┤
│  Safety: (Goucher)(Towson)   Target: (UMD)(Muhlenberg)       │  ← filter chips
│  Stretch: (NYU)(Northwestern)                                │
│  Lens: [ General | 🎭 Drama | 🧠 Psychology ]                 │  ← segmented button
├──────────────────────────────────────────────────────────────┤
│  Requirement      │ ★ Keep doors open │ UMD  │ NYU  │ …      │
│  ▾ Coursework                                                │
│  Math             │ 4 yrs thru Precalc│ 3 req│ 4 rec│        │
│                   │ ↳ Alg I→Geo→Alg II→Precalc (Hon/AP avail)│
│  Lab science      │ 3 yrs             │ …                    │
│  ▾ Drama                                                     │
│  Audition         │ Needed for 3 of 6 │ No   │ Yes  │        │
└──────────────────────────────────────────────────────────────┘
```

On phones, the matrix turns into one card per requirement, each listing every college's value.

---

## 7. Technical architecture

| Concern | Choice | Notes |
|---|---|---|
| Build tool | **Vite + TypeScript** | Outputs plain static files. |
| UI components | **`@material/web`** (Lit web components) | Google's official M3 components. The library is in maintenance mode, so missing pieces (data table, navigation rail) will be small custom Lit components built on M3 tokens. |
| Theming | **Material Theme Builder** export as CSS custom properties, plus the M3 type and shape tokens | Light and dark themes come from one seed color. |
| Framework | **Lit** | `@material/web` already depends on it. |
| Data | Static JSON in `data/`, loaded at build time with `import.meta.glob` | One file per college and no manifest to maintain. |
| Validation | **JSON Schema + Ajv** in CI | An invalid data file fails the build, and the live site is left untouched. |
| Tests | **Vitest** for the merge logic and data loading. **Playwright** smoke test against the built site. | |
| CI/CD | **GitHub Actions**: validate → typecheck → test → build → deploy to Pages on push to `main`. Pull requests run everything except the deploy. | |
| Domain | **`college.cooldad.computer`** | Set as the custom domain in the Pages settings, with HTTPS enforced. Vite `base` is `/`. |

### Repo layout

```
college-planning/
├── data/
│   ├── colleges/
│   │   ├── _template.json          ← copy this to add a college
│   │   ├── umd.json  goucher.json  nyu.json
│   │   └── towson.json  muhlenberg.json  northwestern.json
│   ├── majors.json                 ← lens definitions: drama, psychology
│   ├── baseline/maryland-grad-reqs.json
│   ├── school/catalog.json         ← "Her high school" course catalog (school never named)
│   ├── requirement-keys.json       ← canonical row list (math, lab-science, …)
│   └── schema/college.schema.json
├── public/CNAME                    ← college.cooldad.computer
├── src/
│   ├── components/                 ← Lit components (matrix, chips, lens, detail, timeline)
│   ├── lib/merge.ts                ← "keep all doors open" logic
│   ├── theme/                      ← M3 tokens
│   └── main.ts
├── tests/
├── docs/
│   ├── PLAN.md                     ← this file
│   └── ADDING_A_COLLEGE.md
└── .github/workflows/deploy.yml
```

### College data shape (abridged)

```jsonc
{
  "id": "umd",
  "name": "University of Maryland, College Park",
  "tier": "target",                       // safety | target | stretch
  "location": { "city": "College Park", "state": "MD" },
  "type": "public",
  "profile": { "admitRate": 0.45, "gpaMid50": null, "satMid50": [1360, 1510] },
  "coursework": [
    { "key": "math", "level": "required", "years": 3,
      "courses": ["Algebra I", "Geometry", "Algebra II"],
      "note": "4 years recommended",
      "source": "https://…", "checked": "2027-01-10" }
  ],
  "testing": { "policy": "optional", "source": "…", "checked": "…" },
  "application": { "platform": ["Common App"], "essays": 1, "recs": 1, "interview": false },
  "majors": {
    "drama":      { "school": "…", "degree": "BA", "audition": false, "portfolio": false,
                    "admission": "declare-later", "note": "…", "source": "…", "checked": "…" },
    "psychology": { "school": "…", "degree": "BS", "audition": false,
                    "admission": "limited-enrollment?", "recommendedCourses": ["Statistics", "Biology"],
                    "note": "…", "source": "…", "checked": "…" }
  },
  "deadlines": [{ "round": "EA", "typical": "Nov 1" }]
}
```

Adding a major lens later (for example English or Biology) takes one entry in `majors.json` plus the matching `majors.<key>` block in each college file. No code changes are needed.

---

## 8. Adding a college later

1. Copy `data/colleges/_template.json` to `data/colleges/<short-name>.json`.
2. Fill it in. Every requirement needs a `source` link and a `checked` date.
3. Commit the file, either locally or with the GitHub web editor.
4. CI validates the file. If it passes, the site updates in about 2 minutes. If it fails, the error names the bad field and the live site does not change.

You can also ask Claude: *"Add Ithaca College to the College Entrance Planner."* Claude researches the college, writes the file, and opens a PR.

---

## 9. Research method and data quality

- **Primary sources only:** admissions pages, department pages (theatre and psychology), and each college's **Common Data Set**. The useful CDS sections are C1 (admit rates), C5 (high-school units), C7 (admission factors), and C9 (test scores).
- Each fact is stored with its source URL and the date it was checked, and the UI shows both.
- When sources conflict, the note says so instead of guessing.
- **Yearly refresh:** every summer from 2027 to 2030, re-check every college. A scheduled GitHub Actions job opens a reminder issue each June.

---

## 10. Privacy

The site and repo are public, so:
- The student's name, grades, test scores, and photos never go into the repo or onto the site.
- **Her high school is labeled generically as "Her high school".** The school and district names never appear in code, data, commits, or docs. Catalog data uses generic course names (e.g. "Algebra II Honors", "AP Psychology") and leaves out school-specific course codes.
- Phase 2 planner data stays in her browser.

---

## 11. Milestones and task checklist

### M0: Setup
- [x] Make `Cool-Dad-Productions/college-planning` public *(already public on 2026-12-20)*
- [x] Enable Pages with the "GitHub Actions" source
- [ ] **You:** add a DNS `CNAME` record `college` → `cool-dad-productions.github.io` at the `cooldad.computer` DNS provider
- [x] Set the custom domain in Pages and add `public/CNAME`
- [ ] Enforce HTTPS and verify the domain in GitHub settings (recommended, to prevent takeover). Both need the DNS record first.
- [x] Scaffold Vite + TypeScript + Lit + `@material/web`, plus ESLint and Prettier
- [x] Generate the M3 theme (teal/purple seed) and wire up light and dark modes
- [x] CI workflow: validate → typecheck → test → build → deploy
- [ ] Deploy a "hello world" page to `college.cooldad.computer` to confirm the pipeline works end to end

### M1: Data
- [x] `requirement-keys.json`, `majors.json` (drama, psychology), `college.schema.json`, and `_template.json`
- [x] Research and write all 6 college files, including the drama and psychology blocks
- [x] Maryland graduation requirements baseline
- [x] District course catalog → `catalog.json`, labeled "Her high school"
- [x] Re-check every tier label against current admit rates

### M2: UI
- [x] App shell with the M3 top app bar and navigation (Requirements, Timeline, About)
- [x] College selector chips grouped by tier, with the selection stored in the URL
- [x] Requirements matrix with collapsible category groups
- [x] "Keep all doors open" merge logic, including lens-aware course recommendations, with unit tests
- [x] Major lens segmented button (General, Drama, Psychology), with its state stored in the URL
- [x] Catalog course-sequence suggestions under each subject row
- [x] College detail page with sources and last-checked dates
- [x] 9th–12th grade timeline
- [x] Recommended courses by year on the Timeline tab, with a track toggle and lens courses
- [x] Phone card layout and print stylesheet
- [x] Data-freshness flags

### M3: QA and launch
- [x] Playwright smoke test
- [ ] Accessibility pass (keyboard, screen-reader labels, M3 contrast) *(basics built in: skip link, labelled controls and links, focus rings, M3 contrast pairs; a full screen-reader pass is still to do)*
- [x] README and `docs/ADDING_A_COLLEGE.md`
- [x] Yearly refresh reminder workflow
- [ ] Walkthrough with parent and student, then collect feedback

### Phase 2: Course planner
- [ ] Planner data model, `localStorage`, and JSON export/import
- [ ] Grade 9–12 board built from catalog courses
- [ ] Live requirement check against selected colleges, the active lens, and the Maryland baseline
- [ ] Tests

---

## 12. Resolved questions

| # | Question | Resolution |
|---|---|---|
| Q1 | High school and catalog | Use the district catalog, labeled generically as "Her high school". Never name the school or district publicly. |
| Q2 | Recommended colleges | Approved: Towson, Muhlenberg, Northwestern. |
| Q3 | Cost data | Not in v1. Future enhancement. |
| Q4 | Additional major lens | Psychology. |
| Q5 | Title and domain | "College Entrance Planner" at `college.cooldad.computer`. |
| Q6 | Audience and theme | Defaults: both parent and student, copy written for the student, pink/purple seed. |

---

## 13. Definition of done (v1)

- [ ] The site is live at **https://college.cooldad.computer** over HTTPS and builds on every push to `main`.
- [ ] All 6 colleges and the Maryland baseline are present, and every fact has a source and a date.
- [ ] Toggling colleges updates the matrix and the "keep all doors open" column immediately, and the view can be shared by URL.
- [ ] The **Drama** and **Psychology** lenses each show their major-specific requirements for every college.
- [ ] Course sequences from "Her high school" appear for each subject, with no school or district name anywhere.
- [ ] A new college can be added with a single JSON file and no code changes, and CI rejects invalid files.
- [ ] The site works on phone and desktop, in light and dark modes.

---

## 14. Future enhancements (backlog)

- **Cost:** sticker cost of attendance (in-state and out-of-state) and links to each college's net price calculator.
- Phase 2 course planner (§5).
- More major lenses (e.g. English, Biology, Communications).
- More colleges from the alternates list (§3).
- Re-tiering against her real GPA and test scores in 11th grade.

---

## 15. Change log

| Date | Change |
|---|---|
| 2026-12-20 | Draft written. |
| 2026-12-20 | **Approved.** Added the Psychology lens, deferred cost, set the title and domain, and set the high school to be labeled generically. |
| 2026-12-20 | **v1 built** (branch `feat/v1`). Notes from the build and the M1 research: |
| 2026-12-20 | **Goucher has no theatre major.** It was cut; only a Theatre minor remains (Dance is still a major). The Drama lens for Goucher shows Integrative Arts Studies with a theatre focus plus the Theatre minor. Goucher stays in the list as a safety, but it is weak for Drama. Consider an alternate (§3). |
| 2026-12-20 | Muhlenberg Psychology is **BA only** (the plan said BA/BS). No audition to enter or declare Theatre is confirmed; an optional talent-scholarship audition exists. Its newest posted Common Data Set is 2023-24. |
| 2026-12-20 | Northwestern Theatre is a **BA or BS** in the School of Communication (the plan said BS). The arts supplement is optional and only matters for the Music Theatre Certificate. Northwestern no longer requires the Common App personal essay. |
| 2026-12-20 | UMD Psychology is a **Limited Enrollment Program** (confirmed). UMD and NYU are test-optional only through fall 2027 / 2027-28 entry, so testing must be re-checked before she applies. UMD's "target" tier is generous: 76% of admits were in the top 10%. |
| 2026-12-20 | **Maryland math is changing.** State policy replaces Algebra I → Geometry → Algebra II with Integrated Algebra 1 and 2 plus pathway courses; districts may start in 2027-28 and must by 2028-29. COMAR has not been rewritten yet. Her district's 2027-28 catalog still lists the old sequence. Re-check in the 2027 refresh. |
| 2026-12-20 | M3 theme generated with `@material/material-color-utilities` (the library behind Material Theme Builder): primary seed `#00838F` (teal), tertiary `#7E57C2` (purple). `scripts/generate-theme.ts` regenerates it. |
| 2026-12-20 | Primary seed changed from teal `#00838F` to pink `#D63A92`; tertiary purple unchanged. Favicon and `theme-color` follow the new primary `#8d4769`. |
| 2026-12-20 | `@material/web` has no stable segmented button, top app bar or data table, so these are small custom Lit components on M3 tokens. Added `npm run privacy`, a CI check that fails if her school or district name appears anywhere in the repo (it matches hashed terms, so the names never appear in the repo). |
| 2026-12-20 | The repo moved from `colestrode` to the **`Cool-Dad-Productions`** organization. The DNS `CNAME` target is now `cool-dad-productions.github.io`. v1 merged and deployed to Pages. |
| 2026-12-20 | **Added recommended courses by year** to the Timeline tab. The plan lives in `data/school/course-plan.json` and is schema-validated in CI. Two tracks, "Algebra I in 9th" and "Algebra I in 8th", are stored in the URL as `track`. This is a fixed recommendation, not the Phase 2 planner: she can't pick her own courses yet. |

**Approved by:** Cole **Date:** 2026-12-20
