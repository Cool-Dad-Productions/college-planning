import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import '@material/web/icon/icon.js';
import { shared } from '../theme/shared.ts';
import { formatChecked } from '../lib/freshness.ts';
import { GRADES, type PlanCell, type PlanCourse, type PlanRow } from '../lib/course-plan.ts';
import type { CoursePlan, PlanStatus } from '../lib/types.ts';

const STATUS_LABEL: Record<PlanStatus, string> = {
  required: 'Required',
  recommended: 'Recommended',
  optional: 'Optional',
};

/**
 * Recommended courses for each year of high school, as a subject × grade grid
 * (one card per grade on phones), with a track toggle.
 */
export class CepCoursePlan extends LitElement {
  static properties = {
    plan: { attribute: false },
    rows: { attribute: false },
    track: {},
    catalogLabel: { attribute: false },
  };

  plan?: CoursePlan;
  rows: PlanRow[] = [];
  track = '';
  catalogLabel = 'Her high school';

  static styles = [
    shared,
    css`
      :host {
        display: block;
      }
      .head {
        display: grid;
        gap: 12px;
        margin-bottom: 16px;
      }
      .head p {
        max-width: 72ch;
      }
      .track-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px 16px;
      }
      .segmented {
        display: inline-flex;
        border: 1px solid var(--md-sys-color-outline);
        border-radius: var(--md-sys-shape-corner-full);
        overflow: hidden;
      }
      .segmented button {
        all: unset;
        box-sizing: border-box;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 40px;
        padding: 0 16px;
        font: var(--cep-label-large);
        color: var(--md-sys-color-on-surface);
        cursor: pointer;
      }
      .segmented button + button {
        border-inline-start: 1px solid var(--md-sys-color-outline);
      }
      .segmented button:hover {
        background: color-mix(in srgb, var(--md-sys-color-on-surface) 8%, transparent);
      }
      .segmented button:focus-visible {
        outline: 2px solid var(--md-sys-color-primary);
        outline-offset: -3px;
      }
      .segmented button[aria-pressed='true'] {
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
      }
      .segmented md-icon {
        --md-icon-size: 18px;
      }

      /* Wide: subject × grade table */
      .table-wrap {
        overflow-x: auto;
        border: 1px solid var(--md-sys-color-outline-variant);
        border-radius: var(--md-sys-shape-corner-medium);
      }
      table {
        width: 100%;
        border-collapse: collapse;
        table-layout: fixed;
        min-width: 860px;
      }
      th,
      td {
        text-align: start;
        vertical-align: top;
        padding: 12px;
        border-bottom: 1px solid var(--md-sys-color-outline-variant);
      }
      tbody tr:last-child > * {
        border-bottom: none;
      }
      thead th {
        background: var(--md-sys-color-surface-container);
        font: var(--cep-title-small);
      }
      th[scope='row'] {
        width: 150px;
        font: var(--cep-title-small);
        background: var(--md-sys-color-surface-container-low);
      }
      thead th:first-child {
        width: 150px;
      }
      td + td,
      th + td,
      thead th + th {
        border-inline-start: 1px solid var(--md-sys-color-outline-variant);
      }
      td.empty {
        color: var(--md-sys-color-on-surface-variant);
      }

      /* Narrow: one card per grade */
      .grades {
        display: none;
        gap: 16px;
      }
      .grade h3 {
        font: var(--cep-title-large);
        margin-bottom: 8px;
      }
      .grade dl {
        margin: 0;
        display: grid;
        gap: 12px;
      }
      .grade dt {
        font: var(--cep-label-large);
        color: var(--md-sys-color-on-surface-variant);
      }
      .grade dd {
        margin: 4px 0 0;
      }
      @media (max-width: 760px) {
        .table-wrap {
          display: none;
        }
        .grades {
          display: grid;
        }
      }

      /* Cell content */
      .status {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px 6px;
        margin-bottom: 8px;
      }
      .drivers {
        font: var(--cep-label-small);
        color: var(--md-sys-color-on-surface-variant);
      }
      .course {
        display: grid;
        gap: 2px;
      }
      .course + .course {
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1px dashed var(--md-sys-color-outline-variant);
      }
      .name {
        font: var(--cep-body-medium);
        font-weight: 500;
        color: var(--md-sys-color-on-surface);
      }
      .alt,
      .note {
        font: var(--cep-body-small);
        color: var(--md-sys-color-on-surface-variant);
      }
      .tag {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        width: fit-content;
        font: var(--cep-label-small);
        color: var(--md-sys-color-tertiary);
      }
      .tag md-icon {
        --md-icon-size: 14px;
      }
      .foot {
        margin-top: 12px;
        max-width: 72ch;
      }
      @media print {
        .segmented button[aria-pressed='false'] {
          display: none;
        }
        .table-wrap {
          display: block;
          overflow: visible;
        }
        .grades {
          display: none;
        }
        table {
          min-width: 0;
          font-size: 10pt;
        }
      }
    `,
  ];

  private setTrack(id: string): void {
    if (id === this.track) return;
    this.dispatchEvent(
      new CustomEvent('track-change', { detail: id, bubbles: true, composed: true }),
    );
  }

  private renderCourse(c: PlanCourse): TemplateResult {
    return html`<div class="course">
      ${
        c.lens
          ? html`<span class="tag"
              ><md-icon aria-hidden="true">${c.lens.icon}</md-icon>${c.lens.label}</span
            >`
          : nothing
      }
      <span class="name">${c.course}</span>
      ${c.alt ? html`<span class="alt">${c.alt}</span>` : nothing}
      ${c.note ? html`<span class="note">${c.note}</span>` : nothing}
    </div>`;
  }

  private renderCell(cell: PlanCell): TemplateResult {
    return html`${
      cell.status
        ? html`<div class="status">
            <span class="badge ${cell.status}">${STATUS_LABEL[cell.status]}</span>
            ${
              cell.drivers.length
                ? html`<span class="drivers">${cell.drivers.join(', ')}</span>`
                : nothing
            }
          </div>`
        : nothing
    }
    ${cell.courses.map((c) => this.renderCourse(c))}`;
  }

  private renderTable(): TemplateResult {
    return html`<div class="table-wrap">
      <table>
        <caption class="visually-hidden">
          Recommended courses by subject and grade
        </caption>
        <thead>
          <tr>
            <th scope="col">Subject</th>
            ${GRADES.map((g) => html`<th scope="col">${g}th grade</th>`)}
          </tr>
        </thead>
        <tbody>
          ${this.rows.map(
            (r) =>
              html`<tr data-row=${r.id}>
                <th scope="row">${r.label}</th>
                ${r.cells.map((c) =>
                  c.courses.length
                    ? html`<td>${this.renderCell(c)}</td>`
                    : html`<td class="empty"><span aria-label="Nothing planned">—</span></td>`,
                )}
              </tr>`,
          )}
        </tbody>
      </table>
    </div>`;
  }

  private renderCards(): TemplateResult {
    return html`<div class="grades">
      ${GRADES.map(
        (g, i) =>
          html`<section class="grade card" aria-labelledby=${`courses-${g}`}>
            <h3 id=${`courses-${g}`}>${g}th grade courses</h3>
            <dl>
              ${this.rows
                .filter((r) => r.cells[i].courses.length)
                .map(
                  (r) =>
                    html`<div>
                      <dt>${r.label}</dt>
                      <dd>${this.renderCell(r.cells[i])}</dd>
                    </div>`,
                )}
            </dl>
          </section>`,
      )}
    </div>`;
  }

  render() {
    const plan = this.plan;
    if (!plan) return nothing;
    const track = plan.tracks.find((t) => t.id === this.track) ?? plan.tracks[0];
    return html`
      <div class="head">
        <p class="body-medium muted">
          A suggested path through ${this.catalogLabel.toLowerCase()}’s catalog. Each year shows
          whether the colleges you selected (plus Maryland graduation) <strong>require</strong>,
          <strong>recommend</strong> or don’t ask for it. Pick a major lens above to add its
          courses.
        </p>
        <div class="track-row">
          <div class="segmented" role="group" aria-label="Math track">
            ${plan.tracks.map((t) => {
              const on = t.id === track.id;
              return html`<button
                type="button"
                data-track=${t.id}
                aria-pressed=${on ? 'true' : 'false'}
                @click=${() => this.setTrack(t.id)}
              >
                ${on ? html`<md-icon aria-hidden="true">check</md-icon>` : nothing}${t.label}
              </button>`;
            })}
          </div>
          <span class="body-small muted">${track.summary}</span>
        </div>
      </div>
      ${this.renderTable()} ${this.renderCards()}
      <p class="foot body-small muted">
        ${plan.note} Courses come from ${this.catalogLabel.toLowerCase()}’s catalog, checked
        ${formatChecked(plan.checked)}.
      </p>
    `;
  }
}

customElements.define('cep-course-plan', CepCoursePlan);

declare global {
  interface HTMLElementTagNameMap {
    'cep-course-plan': CepCoursePlan;
  }
}
