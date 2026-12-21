import { LitElement, css, html, nothing, type TemplateResult } from 'lit';
import '@material/web/icon/icon.js';
import '@material/web/button/text-button.js';
import { shared } from '../theme/shared.ts';
import { cellStyles, provenance } from './cell.ts';
import { ADMISSION_TEXT, courseworkCell } from '../lib/merge.ts';
import { formatChecked } from '../lib/freshness.ts';
import type { College, Lens, RequirementKeys } from '../lib/types.ts';

const POLICY: Record<College['testing']['policy'], string> = {
  required: 'SAT or ACT required',
  flexible: 'Test-flexible (some test required; AP/IB may count)',
  optional: 'Test-optional',
  blind: 'Test-blind (scores not considered)',
};
const REQ: Record<string, string> = {
  required: 'Required',
  optional: 'Optional',
  none: 'Not needed',
};
const INTEREST: Record<College['application']['demonstratedInterest'], string> = {
  'very-important': 'Very important',
  important: 'Important',
  considered: 'Considered',
  'not-considered': 'Not considered',
};

/** Everything about one college, with sources and last-checked dates. */
export class CepCollegeDetail extends LitElement {
  static properties = {
    college: { attribute: false },
    lenses: { attribute: false },
    keys: { attribute: false },
    backHref: { attribute: false },
  };

  college?: College;
  lenses: Lens[] = [];
  keys?: RequirementKeys;
  backHref = '#/requirements';

  static styles = [
    shared,
    cellStyles,
    css`
      :host {
        display: block;
        max-width: 960px;
      }
      header {
        display: grid;
        gap: 4px;
        margin-bottom: 16px;
      }
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 8px;
      }
      .chip {
        border: 1px solid var(--md-sys-color-outline-variant);
        border-radius: var(--md-sys-shape-corner-small);
        padding: 4px 10px;
        font: var(--cep-label-large);
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 16px;
      }
      section.card h2 {
        display: flex;
        align-items: center;
        gap: 8px;
        font: var(--cep-title-medium);
        margin-bottom: 12px;
      }
      dl {
        margin: 0;
        display: grid;
        grid-template-columns: max-content 1fr;
        gap: 6px 16px;
        font: var(--cep-body-medium);
      }
      dt {
        color: var(--md-sys-color-on-surface-variant);
      }
      dd {
        margin: 0;
      }
      .foot {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
        margin-top: 12px;
        font: var(--cep-body-small);
        color: var(--md-sys-color-on-surface-variant);
      }
      .why {
        max-width: 72ch;
        margin: 12px 0 0;
      }
      .note {
        margin-top: 8px;
        font: var(--cep-body-small);
        color: var(--md-sys-color-on-surface-variant);
      }
      .wide {
        grid-column: 1 / -1;
      }
      .highlight {
        border-inline-start: 3px solid var(--md-sys-color-tertiary);
      }
    `,
  ];

  private foot(p: { source?: string; checked?: string }, ctx: string): TemplateResult {
    return html`<div class="foot">
      ${p.checked ? html`<span>Checked ${formatChecked(p.checked)}</span>` : nothing}
      ${
        p.source
          ? html`<a
              href=${p.source}
              target="_blank"
              rel="noopener"
              aria-label=${`Source for ${ctx}`}
              >Source</a
            >`
          : nothing
      }
      ${provenance({ checked: p.checked }, ctx)}
    </div>`;
  }

  render() {
    const c = this.college;
    if (!c) {
      return html`<p>College not found. <a href=${this.backHref}>Back to requirements</a></p>`;
    }
    const pct = (n: number): string => `${Math.round(n * 100)}%`;
    const range = (r?: [number, number] | null): string => (r ? `${r[0]}–${r[1]}` : '—');
    return html`
      <md-text-button href=${this.backHref}>
        <md-icon slot="icon">arrow_back</md-icon>Back to requirements
      </md-text-button>
      <header>
        <h1 class="headline-small">${c.name}</h1>
        <p class="body-medium muted">
          ${c.location.city}, ${c.location.state} · ${c.type === 'public' ? 'Public' : 'Private'}
          ${c.location.state === 'MD' && c.type === 'public' ? ' · In-state' : ''}
        </p>
        <div class="chips">
          <span class="chip">Tier: ${c.tier} (provisional)</span>
          <span class="chip">Admit rate ${pct(c.profile.admitRate)}</span>
          <a class="chip" href=${c.website} target="_blank" rel="noopener">Admissions site</a>
        </div>
        ${c.whyChosen ? html`<p class="body-medium why"><strong>Why it's on the list:</strong> ${c.whyChosen}</p>` : nothing}
        ${c.note ? html`<p class="note">${c.note}</p>` : nothing}
      </header>

      <div class="grid">
        <section class="card wide" aria-labelledby="cw">
          <h2 id="cw"><md-icon aria-hidden="true">menu_book</md-icon>High-school coursework</h2>
          <dl>
            ${c.coursework.map((e) => {
              const key = this.keys?.coursework.find((k) => k.key === e.key) ?? {
                key: e.key,
                label: e.key,
              };
              const cell = courseworkCell(e, key);
              return html`<dt>${key.label}</dt>
                <dd>
                  <strong>${cell.text}</strong>${cell.detail ? html` · ${cell.detail}` : nothing}
                  ${e.note ? html`<div class="note">${e.note}</div>` : nothing}
                  ${provenance(e, `${key.label}, ${c.shortName}`)}
                </dd>`;
            })}
          </dl>
        </section>

        <section class="card" aria-labelledby="tst">
          <h2 id="tst"><md-icon aria-hidden="true">quiz</md-icon>Testing</h2>
          <dl>
            <dt>Policy</dt>
            <dd>${POLICY[c.testing.policy]}</dd>
            <dt>SAT middle 50%</dt>
            <dd>${range(c.profile.satMid50)}</dd>
            <dt>ACT middle 50%</dt>
            <dd>${range(c.profile.actMid50)}</dd>
          </dl>
          ${c.testing.apIbNote ? html`<p class="note">${c.testing.apIbNote}</p>` : nothing}
          ${c.testing.note ? html`<p class="note">${c.testing.note}</p>` : nothing}
          ${this.foot(c.testing, `testing, ${c.shortName}`)}
        </section>

        <section class="card" aria-labelledby="prof">
          <h2 id="prof"><md-icon aria-hidden="true">groups</md-icon>Admitted students</h2>
          <dl>
            <dt>Admit rate</dt>
            <dd>${pct(c.profile.admitRate)}</dd>
            <dt>GPA</dt>
            <dd>
              ${
                c.profile.gpaMid50
                  ? range(c.profile.gpaMid50)
                  : c.profile.avgGpa != null
                    ? `${c.profile.avgGpa} average`
                    : '—'
              }
            </dd>
            <dt>Top 10% of class</dt>
            <dd>${c.profile.top10Pct != null ? pct(c.profile.top10Pct) : '—'}</dd>
            ${
              c.profile.dataYear
                ? html`<dt>Data</dt>
                    <dd>${c.profile.dataYear}</dd>`
                : nothing
            }
          </dl>
          ${c.profile.note ? html`<p class="note">${c.profile.note}</p>` : nothing}
          ${this.foot(c.profile, `profile, ${c.shortName}`)}
        </section>

        <section class="card" aria-labelledby="app">
          <h2 id="app"><md-icon aria-hidden="true">edit_note</md-icon>Application</h2>
          <dl>
            <dt>Platform</dt>
            <dd>${c.application.platforms.join(', ')}</dd>
            <dt>Supplemental essays</dt>
            <dd>${c.application.supplementalEssays}</dd>
            <dt>Recommendations</dt>
            <dd>
              ${c.application.teacherRecs}
              teacher${c.application.teacherRecs === 1 ? '' : 's'}${
                c.application.counselorRec ? ' + counselor' : ''
              }
            </dd>
            <dt>Interview</dt>
            <dd>${c.application.interview}</dd>
            <dt>Demonstrated interest</dt>
            <dd>${INTEREST[c.application.demonstratedInterest]}</dd>
          </dl>
          ${c.application.note ? html`<p class="note">${c.application.note}</p>` : nothing}
          ${this.foot(c.application, `application, ${c.shortName}`)}
        </section>

        <section class="card" aria-labelledby="dl">
          <h2 id="dl"><md-icon aria-hidden="true">event</md-icon>Typical deadlines</h2>
          <dl>
            ${c.deadlines.items.map(
              (d) =>
                html`<dt>
                    ${d.lens ? `${this.lenses.find((l) => l.id === d.lens)?.label ?? d.lens}: ` : ''}${d.round}
                  </dt>
                  <dd>
                    ${d.typical}${d.note ? html`<div class="note">${d.note}</div>` : nothing}
                  </dd>`,
            )}
          </dl>
          <p class="note">
            Dates shift a little every year. Check the college’s site in 12th grade.
          </p>
          ${c.deadlines.note ? html`<p class="note">${c.deadlines.note}</p>` : nothing}
          ${this.foot(c.deadlines, `deadlines, ${c.shortName}`)}
        </section>

        ${this.lenses.map((l) => {
          const m = c.majors[l.id];
          if (!m) return nothing;
          return html`<section
            class="card ${m.differsFromGeneral ? 'highlight' : ''}"
            aria-labelledby=${`lens-${l.id}`}
            data-lens=${l.id}
          >
            <h2 id=${`lens-${l.id}`}><md-icon aria-hidden="true">${l.icon}</md-icon>${l.label}</h2>
            <dl>
              <dt>Program</dt>
              <dd>${m.degree} ${m.program}</dd>
              <dt>School</dt>
              <dd>${m.school}</dd>
              <dt>Audition</dt>
              <dd>${REQ[m.audition]}${m.prescreen ? ' (prescreen video first)' : ''}</dd>
              <dt>Portfolio</dt>
              <dd>${REQ[m.portfolio]}</dd>
              <dt>Getting in</dt>
              <dd>${ADMISSION_TEXT[m.admission]}</dd>
              ${
                m.recommendedCourses?.length
                  ? html`<dt>Recommended courses</dt>
                      <dd>${m.recommendedCourses.map((r) => r.course).join(', ')}</dd>`
                  : nothing
              }
            </dl>
            ${
              m.differsFromGeneral
                ? html`<p class="note"><strong>This path changes how you apply.</strong></p>`
                : nothing
            }
            ${m.note ? html`<p class="note">${m.note}</p>` : nothing}
            ${this.foot(m, `${l.label}, ${c.shortName}`)}
          </section>`;
        })}
      </div>
    `;
  }
}

customElements.define('cep-college-detail', CepCollegeDetail);

declare global {
  interface HTMLElementTagNameMap {
    'cep-college-detail': CepCollegeDetail;
  }
}
