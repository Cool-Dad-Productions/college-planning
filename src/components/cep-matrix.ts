import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import '@material/web/icon/icon.js';
import '@material/web/iconbutton/icon-button.js';
import '@material/web/switch/switch.js';
import { shared } from '../theme/shared.ts';
import { cellStyles, renderCell } from './cell.ts';
import { doorsOpenHeadline, type Group, type Row } from '../lib/merge.ts';
import { LEVEL_LABEL, suggestionsFor, type Suggestion } from '../lib/catalog.ts';
import type { Catalog, College } from '../lib/types.ts';

const HEADLINE_SUBJECTS = [
  'english',
  'math',
  'science',
  'social-studies',
  'world-language',
  'arts',
];

/**
 * The requirements matrix: rows grouped by category, one column per selected
 * college, with the "keep all doors open" column pinned first. On narrow
 * screens it renders one card per requirement instead.
 */
export class CepMatrix extends LitElement {
  static properties = {
    groups: { attribute: false },
    colleges: { attribute: false },
    catalog: { attribute: false },
    baselineName: { attribute: false },
    linkSearch: { attribute: false },
    collapsed: { state: true },
    showSequences: { state: true },
    narrow: { state: true },
  };

  groups: Group[] = [];
  colleges: College[] = [];
  catalog?: Catalog;
  baselineName = 'MD grad';
  /** Query string to keep on college links. */
  linkSearch = '';
  collapsed = new Set<string>();
  showSequences = true;
  narrow = false;

  private mq = window.matchMedia('(max-width: 760px)');
  private onMq = (): void => {
    this.narrow = this.mq.matches;
  };

  connectedCallback(): void {
    super.connectedCallback();
    this.narrow = this.mq.matches;
    this.mq.addEventListener('change', this.onMq);
    window.addEventListener('beforeprint', this.expandForPrint);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.mq.removeEventListener('change', this.onMq);
    window.removeEventListener('beforeprint', this.expandForPrint);
  }

  private expandForPrint = (): void => {
    this.collapsed = new Set();
    this.narrow = false;
  };

  static styles = [
    shared,
    cellStyles,
    css`
      :host {
        display: block;
      }
      .summary {
        background: var(--md-sys-color-primary-container);
        color: var(--md-sys-color-on-primary-container);
        border-radius: var(--md-sys-shape-corner-large);
        padding: 16px 20px;
        margin-bottom: 16px;
      }
      .summary h2 {
        display: flex;
        align-items: center;
        gap: 8px;
        font: var(--cep-title-medium);
        margin-bottom: 8px;
      }
      .summary ul {
        margin: 0;
        padding-inline-start: 20px;
        font: var(--cep-body-medium);
      }
      .summary .muted {
        color: inherit;
        opacity: 0.8;
      }
      .toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 8px;
        flex-wrap: wrap;
      }
      label.switch {
        display: inline-flex;
        align-items: center;
        gap: 12px;
        font: var(--cep-label-large);
      }
      .scroller {
        overflow: auto;
        max-height: calc(100vh - 120px);
        border: 1px solid var(--md-sys-color-outline-variant);
        border-radius: var(--md-sys-shape-corner-medium);
        background: var(--md-sys-color-surface);
      }
      table {
        border-collapse: separate;
        border-spacing: 0;
        width: 100%;
        font: var(--cep-body-medium);
      }
      th,
      td {
        text-align: start;
        vertical-align: top;
        padding: 10px 12px;
        border-bottom: 1px solid var(--md-sys-color-outline-variant);
        min-width: 130px;
      }
      thead th {
        position: sticky;
        top: 0;
        z-index: 2;
        background: var(--md-sys-color-surface-container);
        font: var(--cep-title-small);
        white-space: nowrap;
      }
      thead th a {
        color: inherit;
        text-decoration: none;
      }
      thead th a:hover {
        text-decoration: underline;
      }
      .tier-tag {
        display: block;
        font: var(--cep-label-small);
        color: var(--md-sys-color-on-surface-variant);
        text-transform: uppercase;
        letter-spacing: 0.05em;
      }
      th.rowhead,
      td.rowhead {
        position: sticky;
        left: 0;
        z-index: 1;
        background: var(--md-sys-color-surface);
        width: 170px;
        min-width: 170px;
        max-width: 170px;
        font: var(--cep-title-small);
      }
      thead th.rowhead {
        z-index: 3;
        background: var(--md-sys-color-surface-container);
      }
      .doors {
        background: color-mix(
          in srgb,
          var(--md-sys-color-primary-container) 45%,
          var(--md-sys-color-surface)
        );
        min-width: 200px;
      }
      th.doors,
      td.doors {
        position: sticky;
        left: 170px;
        z-index: 1;
        box-shadow: 2px 0 0 var(--md-sys-color-outline-variant);
      }
      thead th.doors {
        z-index: 3;
      }
      thead th.doors {
        background: var(--md-sys-color-primary-container);
        color: var(--md-sys-color-on-primary-container);
      }
      .baseline {
        background: var(--md-sys-color-surface-container-low);
      }
      .drivers {
        margin-top: 4px;
        font: var(--cep-body-small);
        color: var(--md-sys-color-on-surface-variant);
      }
      tr.group-row th {
        position: sticky;
        left: 0;
        background: var(--md-sys-color-surface-container-high);
        padding: 0;
        z-index: 1;
      }
      .group-toggle {
        all: unset;
        box-sizing: border-box;
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;
        padding: 8px 12px;
        cursor: pointer;
        font: var(--cep-title-small);
        color: var(--md-sys-color-on-surface);
      }
      .group-toggle:focus-visible {
        outline: 2px solid var(--md-sys-color-primary);
        outline-offset: -2px;
      }
      .group-toggle md-icon.chev {
        transition: transform 150ms;
      }
      .group-toggle[aria-expanded='false'] md-icon.chev {
        transform: rotate(-90deg);
      }
      .letter {
        display: inline-grid;
        place-items: center;
        width: 24px;
        height: 24px;
        border-radius: var(--md-sys-shape-corner-full);
        background: var(--md-sys-color-secondary-container);
        color: var(--md-sys-color-on-secondary-container);
        font: var(--cep-label-medium);
      }
      .lens-group .letter {
        background: var(--md-sys-color-tertiary-container);
        color: var(--md-sys-color-on-tertiary-container);
      }
      tr.seq td {
        padding-top: 0;
        background: var(--md-sys-color-surface);
      }
      tr.has-seq td,
      tr.has-seq th {
        border-bottom: none;
      }
      .seq-box {
        position: sticky;
        left: 0;
        display: flex;
        flex-direction: column;
        gap: 4px;
        max-width: min(100%, 900px);
        padding: 8px 12px;
        border-radius: var(--md-sys-shape-corner-small);
        background: var(--md-sys-color-surface-container-low);
      }
      .seq-title {
        display: flex;
        align-items: center;
        gap: 6px;
        font: var(--cep-label-medium);
        color: var(--md-sys-color-on-surface-variant);
      }
      .seq-line {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 4px;
        font: var(--cep-body-small);
      }
      .seq-name {
        font-weight: 500;
        margin-inline-end: 4px;
      }
      .step-levels {
        color: var(--md-sys-color-tertiary);
        font-size: 11px;
      }
      .arrow {
        color: var(--md-sys-color-outline);
      }
      .empty {
        padding: 24px;
        text-align: center;
      }

      /* Narrow screens: one card per requirement */
      .cards {
        display: grid;
        gap: 12px;
      }
      .card-group > .group-toggle {
        padding: 8px 4px;
      }
      .req-card {
        border: 1px solid var(--md-sys-color-outline-variant);
        border-radius: var(--md-sys-shape-corner-medium);
        overflow: hidden;
        margin-bottom: 8px;
      }
      .req-card h4 {
        font: var(--cep-title-small);
        padding: 12px 16px 0;
      }
      .req-card .doors {
        margin: 8px 12px;
        padding: 10px 12px;
        border-radius: var(--md-sys-shape-corner-small);
      }
      .req-card .doors-label {
        display: flex;
        align-items: center;
        gap: 4px;
        font: var(--cep-label-medium);
        margin-bottom: 4px;
      }
      .req-card .seq-box {
        position: static;
        margin: 0 12px 8px;
      }
      .req-card dl {
        margin: 0;
        padding: 0 16px 12px;
        display: grid;
        grid-template-columns: minmax(80px, max-content) 1fr;
        gap: 8px 12px;
      }
      .req-card dt {
        font: var(--cep-label-large);
        color: var(--md-sys-color-on-surface-variant);
      }
      .req-card dd {
        margin: 0;
      }

      @media print {
        .toolbar,
        .group-toggle md-icon.chev {
          display: none;
        }
        .scroller {
          max-height: none;
          overflow: visible;
          border: none;
        }
        thead th,
        th.rowhead,
        td.rowhead,
        th.doors,
        td.doors,
        tr.group-row th,
        .seq-box {
          position: static;
        }
        th,
        td {
          min-width: 0;
          padding: 4px 6px;
        }
        table {
          font-size: 10px;
        }
        tr {
          break-inside: avoid;
        }
      }
    `,
  ];

  private toggle(id: string): void {
    const next = new Set(this.collapsed);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.collapsed = next;
  }

  private groupToggle(g: Group, controls: string): TemplateResult {
    const open = !this.collapsed.has(g.id);
    return html`<button
      class="group-toggle"
      aria-expanded=${open ? 'true' : 'false'}
      aria-controls=${controls}
      @click=${() => this.toggle(g.id)}
    >
      <md-icon class="chev" aria-hidden="true">expand_more</md-icon>
      <span class="letter" aria-hidden="true">${g.letter}</span>
      ${g.icon ? html`<md-icon aria-hidden="true">${g.icon}</md-icon>` : nothing} ${g.label}
      <span class="body-small muted">(${g.rows.length})</span>
    </button>`;
  }

  private sequences(row: Row): Suggestion[] {
    if (!this.showSequences || !row.subject || !this.catalog) return [];
    return suggestionsFor(row.subject, this.catalog);
  }

  private renderSequences(sugs: Suggestion[]): TemplateResult {
    return html`<div class="seq-box">
      <div class="seq-title">
        <md-icon class="small" aria-hidden="true">school</md-icon>At
        ${this.catalog!.label.toLowerCase()}
      </div>
      ${sugs.map(
        (s) =>
          html`<div class="seq-line">
            <span class="seq-name">${s.name}:</span>
            ${s.steps.map(
              (st, i) =>
                html`${i ? html`<span class="arrow" aria-hidden="true">→</span>` : nothing}
                  <span
                    >${st.name}${
                      st.levels.filter((l) => l !== 'standard').length
                        ? html` <span class="step-levels"
                            >(${st.levels
                              .filter((l) => l !== 'standard')
                              .map((l) => LEVEL_LABEL[l])
                              .join('/')})</span
                          >`
                        : nothing
                    }</span
                  >`,
            )}
            ${s.note ? html`<span class="muted">— ${s.note}</span>` : nothing}
          </div>`,
      )}
    </div>`;
  }

  private doorsCell(row: Row): TemplateResult {
    return html`${renderCell(row.doorsOpen, `${row.label}, keep all doors open`)}
    ${
      row.doorsOpen.drivers.length
        ? html`<div class="drivers">Set by ${row.doorsOpen.drivers.join(', ')}</div>`
        : nothing
    }`;
  }

  private collegeHref(id: string): string {
    return `${this.linkSearch}#/college/${id}`;
  }

  private renderHeadline(): TemplateResult | typeof nothing {
    const lines = doorsOpenHeadline(this.groups, HEADLINE_SUBJECTS);
    const testing = this.groups
      .find((g) => g.id === 'testing')
      ?.rows.find((r) => r.id === 'testing:policy');
    const extras = this.groups
      .find((g) => g.id === 'coursework')
      ?.rows.flatMap((r) => r.doorsOpen.extras ?? []);
    if (!lines.length) return nothing;
    return html`<section class="summary" aria-labelledby="summary-h">
      <h2 id="summary-h"><md-icon aria-hidden="true">star</md-icon>Keep all doors open</h2>
      <ul>
        ${lines.map((l) => html`<li>${l}</li>`)}
        ${testing ? html`<li>${testing.doorsOpen.text}</li>` : nothing}
        ${extras?.length ? html`<li>Add for your major: ${extras.join(', ')}</li>` : nothing}
      </ul>
      <p class="body-small muted" style="margin-top:8px">
        Meets the strictest requirement or recommendation across
        ${
          this.colleges.length
            ? `${this.colleges.length} selected college${this.colleges.length === 1 ? '' : 's'} and `
            : ''
        }Maryland
        graduation.
      </p>
    </section>`;
  }

  private renderTable(): TemplateResult {
    const cols = this.colleges;
    const span = 3 + cols.length;
    return html`<div class="scroller" tabindex="0" role="region" aria-label="Requirements table">
      <table>
        <caption class="visually-hidden">
          Requirements by college, with the keep-all-doors-open summary first
        </caption>
        <thead>
          <tr>
            <th class="rowhead" scope="col">Requirement</th>
            <th class="doors" scope="col">★ Keep doors open</th>
            <th class="baseline" scope="col">${this.baselineName}</th>
            ${cols.map(
              (c) =>
                html`<th scope="col" data-college=${c.id}>
                  <a href=${this.collegeHref(c.id)} title=${c.name}>${c.shortName}</a>
                  <span class="tier-tag">${c.tier}</span>
                </th>`,
            )}
          </tr>
        </thead>
        ${this.groups.map((g) => {
          const open = !this.collapsed.has(g.id);
          const bodyId = `g-${g.id.replace(/[^a-z0-9-]/gi, '-')}`;
          return html`<tbody class=${g.lens ? 'lens-group' : ''} data-group=${g.id}>
              <tr class="group-row">
                <th colspan=${span} scope="rowgroup">${this.groupToggle(g, bodyId)}</th>
              </tr>
            </tbody>
            <tbody id=${bodyId} ?hidden=${!open}>
              ${g.rows.map((r) => {
                const sugs = this.sequences(r);
                return html`<tr class=${sugs.length ? 'has-seq' : ''} data-row=${r.id}>
                    <th class="rowhead" scope="row">${r.label}</th>
                    <td class="doors">${this.doorsCell(r)}</td>
                    <td class="baseline">
                      ${
                        r.baseline
                          ? renderCell(r.baseline, `${r.label}, ${this.baselineName}`)
                          : html`<span class="muted" aria-label="Not applicable">·</span>`
                      }
                    </td>
                    ${cols.map(
                      (c) =>
                        html`<td>${renderCell(r.cells[c.id], `${r.label}, ${c.shortName}`)}</td>`,
                    )}
                  </tr>
                  ${
                    sugs.length
                      ? html`<tr class="seq">
                          <td colspan=${span}>${this.renderSequences(sugs)}</td>
                        </tr>`
                      : nothing
                  }`;
              })}
            </tbody>`;
        })}
      </table>
    </div>`;
  }

  private renderCards(): TemplateResult {
    return html`<div class="cards">
      ${this.groups.map((g) => {
        const open = !this.collapsed.has(g.id);
        const bodyId = `cg-${g.id.replace(/[^a-z0-9-]/gi, '-')}`;
        return html`<section class="card-group ${g.lens ? 'lens-group' : ''}" data-group=${g.id}>
          ${this.groupToggle(g, bodyId)}
          <div id=${bodyId} ?hidden=${!open}>
            ${g.rows.map((r) => {
              const sugs = this.sequences(r);
              return html`<article class="req-card" data-row=${r.id}>
                <h4>${r.label}</h4>
                <div class="doors">
                  <div class="doors-label">
                    <md-icon class="small" aria-hidden="true">star</md-icon>Keep doors open
                  </div>
                  ${this.doorsCell(r)}
                </div>
                ${sugs.length ? this.renderSequences(sugs) : nothing}
                <dl>
                  ${
                    r.baseline
                      ? html`<dt>${this.baselineName}</dt>
                          <dd>${renderCell(r.baseline, `${r.label}, ${this.baselineName}`)}</dd>`
                      : nothing
                  }
                  ${this.colleges.map(
                    (c) =>
                      html`<dt><a href=${this.collegeHref(c.id)}>${c.shortName}</a></dt>
                        <dd>${renderCell(r.cells[c.id], `${r.label}, ${c.shortName}`)}</dd>`,
                  )}
                </dl>
              </article>`;
            })}
          </div>
        </section>`;
      })}
    </div>`;
  }

  render() {
    return html`
      ${this.renderHeadline()}
      <div class="toolbar">
        <label class="switch">
          <md-switch
            ?selected=${this.showSequences}
            @change=${(e: Event) =>
              (this.showSequences = (e.target as HTMLElement & { selected: boolean }).selected)}
          ></md-switch>
          Show course sequences at ${this.catalog?.label.toLowerCase() ?? 'her high school'}
        </label>
        <span class="body-small muted">
          ${
            this.colleges.length
              ? nothing
              : 'No colleges selected: showing Maryland graduation requirements only.'
          }
        </span>
      </div>
      ${this.narrow ? this.renderCards() : this.renderTable()}
    `;
  }
}

customElements.define('cep-matrix', CepMatrix);

declare global {
  interface HTMLElementTagNameMap {
    'cep-matrix': CepMatrix;
  }
}
