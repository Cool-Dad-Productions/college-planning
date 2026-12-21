# Adding a college

Adding a college takes one JSON file. No code changes are needed.

## Steps

1. Copy `data/colleges/_template.json` to `data/colleges/<short-name>.json`, for example
   `data/colleges/ithaca.json`. The file name (without `.json`) must match the `id` field.
2. Fill it in. The schema in `data/schema/college.schema.json` documents every field. In short:
   - `tier`: `safety`, `target` or `stretch`.
   - `whyChosen` (optional): a sentence or two on why the college is on the list, written for
     the student. It shows as a tooltip on the college's chip and on its detail page. Leave it
     out if the reason isn't known.
   - `coursework`: one entry per subject. Keys must come from `data/requirement-keys.json`.
     Use `requiredYears` for what the college requires and `recommendedYears` for what it
     recommends. Math course names must match the math sequence in `requirement-keys.json`
     (`Algebra I`, `Geometry`, `Algebra II`, `Precalculus`, `Calculus`).
   - `testing.policy`: `required`, `flexible`, `optional` or `blind`.
   - `majors`: one block for **every** lens in `data/majors.json` (currently `drama` and
     `psychology`).
   - `deadlines.items`: typical dates like `"Nov 1"`. Add `"lens": "drama"` to audition or
     prescreen dates.
   - **Every fact group needs a `source` URL and a `checked` date** (`YYYY-MM-DD`).
3. Check it locally:

   ```bash
   npm run validate
   ```

4. Commit the file, locally or with the GitHub web editor, and open a pull request.

CI validates the file. If it passes, merging to `main` updates the site in about two minutes.
If it fails, the error names the file and the field, and the live site does not change.

## Where to find the facts

Use primary sources only (see `docs/PLAN.md` §9):

- **Admissions pages**: required and recommended high-school courses, testing policy,
  application pieces, deadlines.
- **Common Data Set** (search "<college> common data set"): C1 admit rate, C5 high-school units,
  C7 admission factors (including demonstrated interest), C9 SAT/ACT ranges and top-10% share.
- **Department pages** for theatre and psychology: degree type, audition/prescreen/portfolio,
  whether the major is open or limited.

When sources disagree, prefer the admissions page and say so in `note`. Use `null` when a value
is not published: never guess.

## Or ask Claude

> Add Ithaca College to the College Entrance Planner.

Claude researches the college, writes the file, runs `npm run validate`, and opens a pull request.

## Adding a major lens

1. Add an entry to `data/majors.json` (`id`, `label`, a Material Symbols `icon`, `summary`,
   `recommendedCourses`, `milestones`).
2. Add a matching `majors.<id>` block to every college file.

`npm run validate` fails until every college has the new block.
