import { LitElement, css, html, nothing } from 'lit';
import '@material/web/icon/icon.js';
import { shared } from '../theme/shared.ts';
import { seasonOrder } from '../lib/merge.ts';
import type { College, Lens, TimelineItem } from '../lib/types.ts';

const TERM_ORDER = { fall: 0, winter: 1, year: 2, spring: 3, summer: 4 } as const;
const TERM_LABEL = {
  fall: 'Fall',
  winter: 'Winter',
  spring: 'Spring',
  summer: 'Summer',
  year: 'All year',
};

interface Entry {
  term: keyof typeof TERM_ORDER;
  text: string;
  lens?: Lens;
  deadline?: boolean;
}

/** 9th–12th grade milestones, plus lens milestones and application deadlines. */
export class CepTimeline extends LitElement {
  static properties = {
    items: { attribute: false },
    lenses: { attribute: false },
    colleges: { attribute: false },
  };

  items: TimelineItem[] = [];
  /** Selected lenses. */
  lenses: Lens[] = [];
  colleges: College[] = [];

  static styles = [
    shared,
    css`
      :host {
        display: block;
      }
      .intro {
        margin-bottom: 16px;
        max-width: 72ch;
      }
      .grades {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
        gap: 16px;
      }
      .grade h2 {
        display: flex;
        align-items: center;
        gap: 8px;
        font: var(--cep-title-large);
        margin-bottom: 12px;
      }
      .num {
        display: inline-grid;
        place-items: center;
        width: 40px;
        height: 40px;
        border-radius: var(--md-sys-shape-corner-full);
        background: var(--md-sys-color-primary);
        color: var(--md-sys-color-on-primary);
        font: var(--cep-title-medium);
      }
      ol {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 10px;
      }
      li {
        display: grid;
        grid-template-columns: 24px 1fr;
        gap: 8px;
        font: var(--cep-body-medium);
      }
      li md-icon {
        --md-icon-size: 20px;
        color: var(--md-sys-color-primary);
      }
      li.lens md-icon {
        color: var(--md-sys-color-tertiary);
      }
      li.deadline md-icon {
        color: var(--md-sys-color-error);
      }
      .term {
        display: block;
        font: var(--cep-label-medium);
        color: var(--md-sys-color-on-surface-variant);
      }
      .tag {
        font: var(--cep-label-small);
        color: var(--md-sys-color-tertiary);
      }
      @media print {
        .grade {
          break-inside: avoid;
        }
      }
    `,
  ];

  private entriesFor(grade: number): Entry[] {
    const out: Entry[] = this.items
      .filter((i) => i.grade === grade)
      .map((i) => ({ term: i.term ?? 'year', text: i.text }));
    for (const l of this.lenses) {
      for (const m of l.milestones.filter((m) => m.grade === grade)) {
        out.push({
          term: /fall/i.test(m.text) ? 'fall' : 'year',
          text: m.text.replace(/^Fall:\s*/, ''),
          lens: l,
        });
      }
    }
    if (grade === 12) {
      const lensIds = new Set(this.lenses.map((l) => l.id));
      const ds = this.colleges.flatMap((c) =>
        c.deadlines.items.filter((d) => !d.lens || lensIds.has(d.lens)).map((d) => ({ c, d })),
      );
      ds.sort((a, b) => seasonOrder(a.d.typical) - seasonOrder(b.d.typical));
      for (const { c, d } of ds) {
        const order = seasonOrder(d.typical);
        const term: Entry['term'] = order < 500 ? 'fall' : order < 700 ? 'winter' : 'spring';
        const lens = d.lens ? this.lenses.find((l) => l.id === d.lens) : undefined;
        out.push({
          term,
          text: `${c.shortName} ${lens ? `${lens.label} ` : ''}${d.round}: ${d.typical} (typical)`,
          lens,
          deadline: true,
        });
      }
    }
    return out.sort((a, b) => TERM_ORDER[a.term] - TERM_ORDER[b.term]);
  }

  render() {
    return html`
      <p class="intro body-medium muted">
        What to do each year of high school.
        ${
          this.lenses.length
            ? `Includes ${this.lenses.map((l) => l.label).join(' and ')} milestones.`
            : 'Pick a major lens above to add its milestones.'
        }
        12th grade lists typical deadlines for the colleges you selected.
      </p>
      <div class="grades">
        ${[9, 10, 11, 12].map(
          (g) =>
            html`<section class="grade card" aria-labelledby=${`grade-${g}`}>
              <h2 id=${`grade-${g}`}>
                <span class="num" aria-hidden="true">${g}</span>${g}th grade
              </h2>
              <ol>
                ${this.entriesFor(g).map(
                  (e) =>
                    html`<li class=${e.deadline ? 'deadline' : e.lens ? 'lens' : ''}>
                      <md-icon aria-hidden="true"
                        >${e.deadline ? 'event' : e.lens ? e.lens.icon : 'check_circle'}</md-icon
                      >
                      <span>
                        <span class="term">${TERM_LABEL[e.term]}</span>
                        ${e.text}
                        ${e.lens && !e.deadline ? html` <span class="tag">${e.lens.label}</span>` : nothing}
                      </span>
                    </li>`,
                )}
              </ol>
            </section>`,
        )}
      </div>
    `;
  }
}

customElements.define('cep-timeline', CepTimeline);

declare global {
  interface HTMLElementTagNameMap {
    'cep-timeline': CepTimeline;
  }
}
