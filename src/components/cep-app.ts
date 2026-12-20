import { LitElement, css, html, nothing } from 'lit';
import '@material/web/tabs/tabs.js';
import '@material/web/tabs/primary-tab.js';
import '@material/web/iconbutton/icon-button.js';
import '@material/web/icon/icon.js';
import './cep-controls.ts';
import './cep-matrix.ts';
import './cep-college-detail.ts';
import './cep-timeline.ts';
import './cep-course-plan.ts';
import { shared } from '../theme/shared.ts';
import { buildMatrix } from '../lib/merge.ts';
import { buildCoursePlan } from '../lib/course-plan.ts';
import { parseState, serializeState, type AppState, type Route } from '../lib/url-state.ts';
import { formatChecked } from '../lib/freshness.ts';
import * as data from '../data.ts';

type ThemePref = 'system' | 'light' | 'dark';
const THEME_KEY = 'cep-theme';
const NAV: { route: Route['name']; label: string; icon: string }[] = [
  { route: 'requirements', label: 'Requirements', icon: 'checklist' },
  { route: 'timeline', label: 'Timeline', icon: 'timeline' },
  { route: 'about', label: 'About', icon: 'info' },
];

/** App shell: top app bar, navigation, and routing between views. */
export class CepApp extends LitElement {
  static properties = {
    state: { state: true },
    theme: { state: true },
  };

  state: AppState = this.readUrl();
  theme: ThemePref = (localStorage.getItem(THEME_KEY) as ThemePref | null) ?? 'system';

  static styles = [
    shared,
    css`
      :host {
        display: block;
        min-height: 100vh;
      }
      .skip {
        position: absolute;
        left: -9999px;
      }
      .skip:focus {
        left: 16px;
        top: 8px;
        z-index: 10;
        background: var(--md-sys-color-surface);
        padding: 8px;
      }
      header.app-bar {
        position: sticky;
        top: 0;
        z-index: 5;
        background: var(--md-sys-color-surface-container);
        color: var(--md-sys-color-on-surface);
      }
      .bar {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 64px;
        padding: 0 8px 0 16px;
        max-width: 1600px;
        margin: 0 auto;
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 12px;
        flex: 1;
        min-width: 0;
        color: inherit;
        text-decoration: none;
      }
      .brand md-icon {
        color: var(--md-sys-color-primary);
      }
      .brand h1 {
        font: var(--cep-title-large);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      md-tabs {
        --md-primary-tab-container-color: var(--md-sys-color-surface-container);
        max-width: 1600px;
        margin: 0 auto;
      }
      main {
        max-width: 1600px;
        margin: 0 auto;
        padding: 16px;
        display: grid;
        grid-template-columns: minmax(0, 1fr);
        gap: 16px;
      }
      footer {
        max-width: 1600px;
        margin: 0 auto;
        padding: 24px 16px 40px;
        font: var(--cep-body-small);
        color: var(--md-sys-color-on-surface-variant);
      }
      .view-section {
        display: grid;
        gap: 12px;
      }
      .view-section > h2 {
        font: var(--cep-headline-small);
      }
      .about {
        max-width: 72ch;
        display: grid;
        gap: 16px;
        font: var(--cep-body-large);
      }
      .about h2 {
        font: var(--cep-headline-small);
      }
      .about h3 {
        font: var(--cep-title-medium);
        margin-top: 8px;
      }
      .about ul {
        margin: 0;
        padding-inline-start: 20px;
      }
      @media (max-width: 600px) {
        .brand h1 {
          font: var(--cep-title-medium);
        }
        main {
          padding: 12px 8px;
        }
      }
      @media print {
        header.app-bar,
        cep-controls,
        footer .no-print {
          display: none;
        }
        main {
          padding: 0;
        }
      }
    `,
  ];

  private readUrl(): AppState {
    return parseState(
      location.search,
      location.hash,
      data.colleges.map((c) => c.id),
      data.lenses.map((l) => l.id),
      data.coursePlan.tracks.map((t) => t.id),
    );
  }

  private onPop = (): void => {
    this.state = this.readUrl();
  };

  connectedCallback(): void {
    super.connectedCallback();
    window.addEventListener('popstate', this.onPop);
    window.addEventListener('hashchange', this.onPop);
    this.applyTheme();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    window.removeEventListener('popstate', this.onPop);
    window.removeEventListener('hashchange', this.onPop);
  }

  private setState(patch: Partial<AppState>, push = false): void {
    this.state = { ...this.state, ...patch };
    const url = serializeState(
      this.state,
      data.colleges.map((c) => c.id),
    );
    if (push) history.pushState(null, '', url || location.pathname);
    else history.replaceState(null, '', url || location.pathname);
    if (patch.route) window.scrollTo({ top: 0 });
  }

  private applyTheme(): void {
    const root = document.documentElement;
    root.classList.toggle('light', this.theme === 'light');
    root.classList.toggle('dark', this.theme === 'dark');
  }

  private cycleTheme(): void {
    const order: ThemePref[] = ['system', 'light', 'dark'];
    this.theme = order[(order.indexOf(this.theme) + 1) % order.length];
    if (this.theme === 'system') localStorage.removeItem(THEME_KEY);
    else localStorage.setItem(THEME_KEY, this.theme);
    this.applyTheme();
  }

  private get selectedIds(): string[] {
    return this.state.colleges ?? data.colleges.map((c) => c.id);
  }

  private get track(): string {
    return this.state.track ?? data.coursePlan.tracks[0].id;
  }

  private get search(): string {
    const s = serializeState(
      { ...this.state, route: { name: 'requirements' } },
      data.colleges.map((c) => c.id),
    );
    return s.split('#')[0];
  }

  private renderControls() {
    return html`<cep-controls
      .colleges=${data.colleges}
      .selected=${this.selectedIds}
      .lenses=${data.lenses}
      .selectedLenses=${this.state.lenses}
      @colleges-change=${(e: CustomEvent<string[]>) => this.setState({ colleges: e.detail })}
      @lenses-change=${(e: CustomEvent<string[]>) => this.setState({ lenses: e.detail })}
    ></cep-controls>`;
  }

  private renderView() {
    const selected = data.colleges.filter((c) => this.selectedIds.includes(c.id));
    const lenses = data.lenses.filter((l) => this.state.lenses.includes(l.id));
    const r = this.state.route;
    switch (r.name) {
      case 'college':
        return html`<cep-college-detail
          .college=${data.collegeById.get(r.id)}
          .lenses=${data.lenses}
          .keys=${data.keys}
          .backHref=${`${this.search}#/requirements`}
        ></cep-college-detail>`;
      case 'timeline':
        return html`${this.renderControls()}
          <section class="view-section" aria-labelledby="courses-heading">
            <h2 id="courses-heading">Recommended courses by year</h2>
            <cep-course-plan
              .plan=${data.coursePlan}
              .rows=${buildCoursePlan({
                plan: data.coursePlan,
                track: this.track,
                lenses,
                colleges: selected,
                baseline: data.baseline,
              })}
              .track=${this.track}
              .catalogLabel=${data.catalog.label}
              @track-change=${(e: CustomEvent<string>) =>
                this.setState({
                  track: e.detail === data.coursePlan.tracks[0].id ? null : e.detail,
                })}
            ></cep-course-plan>
          </section>
          <section class="view-section" aria-labelledby="milestones-heading">
            <h2 id="milestones-heading">Milestones by year</h2>
            <cep-timeline
              .items=${data.timeline}
              .lenses=${lenses}
              .colleges=${selected}
            ></cep-timeline>
          </section>`;
      case 'about':
        return this.renderAbout();
      default:
        return html`${this.renderControls()}
          <cep-matrix
            .groups=${buildMatrix({ colleges: selected, baseline: data.baseline, keys: data.keys, lenses })}
            .colleges=${selected}
            .catalog=${data.catalog}
            .baselineName=${data.baseline.shortName}
            .linkSearch=${this.search}
          ></cep-matrix>`;
    }
  }

  private renderAbout() {
    const checked = [
      ...data.colleges.flatMap((c) => [
        c.profile.checked,
        c.testing.checked,
        c.application.checked,
      ]),
      data.baseline.checked,
      data.catalog.checked,
    ].sort();
    return html`<article class="about">
      <h2>About this planner</h2>
      <p>
        This site shows the high-school courses, tests and application pieces that a set of colleges
        expect, so you can pick classes from 9th grade on that keep your options open.
      </p>
      <h3>How “keep all doors open” works</h3>
      <p>
        For each requirement it takes the strictest value across the colleges you selected and the
        Maryland graduation requirements. If a college <em>recommends</em> 4 years and another
        <em>requires</em> 3, you’ll see 4: selective colleges treat recommendations as expected.
      </p>
      <h3>Where the data comes from</h3>
      <ul>
        <li>Each college’s admissions pages, department pages and Common Data Set.</li>
        <li>Maryland graduation requirements from COMAR and MSDE.</li>
        <li>Course sequences from the district catalog for her high school.</li>
      </ul>
      <p>
        Every fact links to its source and shows when it was last checked. Anything checked more
        than 12 months ago is flagged “may be out of date”. Requirements change every year: always
        confirm on the college’s own site before applying.
      </p>
      <p class="body-medium muted">
        Data last checked between ${formatChecked(checked[0])} and
        ${formatChecked(checked[checked.length - 1])}.
      </p>
      <h3>Safety, target, stretch</h3>
      <p>
        Tiers are provisional, based on overall admit rates for a Maryland applicant. Revisit them
        in 11th grade with a real GPA and test scores.
      </p>
      <h3>Privacy</h3>
      <p>Nothing you click here is uploaded. Your theme choice is saved only in this browser.</p>
      <p>
        <a href="https://github.com/Cool-Dad-Productions/college-planning" target="_blank" rel="noopener"
          >Source code and data on GitHub</a
        >
      </p>
    </article>`;
  }

  render() {
    const route = this.state.route.name === 'college' ? 'requirements' : this.state.route.name;
    const themeIcon = { system: 'brightness_auto', light: 'light_mode', dark: 'dark_mode' }[
      this.theme
    ];
    return html`
      <a
        class="skip"
        href="#main"
        @click=${(e: Event) => {
          e.preventDefault();
          this.renderRoot.querySelector<HTMLElement>('main')?.focus();
        }}
        >Skip to content</a
      >
      <header class="app-bar">
        <div class="bar">
          <a class="brand" href=${`${this.search}#/requirements`}>
            <md-icon aria-hidden="true">school</md-icon>
            <h1>College Entrance Planner</h1>
          </a>
          <md-icon-button @click=${() => window.print()} aria-label="Print this view" title="Print">
            <md-icon>print</md-icon>
          </md-icon-button>
          <md-icon-button
            @click=${() => this.cycleTheme()}
            aria-label=${`Theme: ${this.theme}. Change theme`}
            title=${`Theme: ${this.theme}`}
          >
            <md-icon>${themeIcon}</md-icon>
          </md-icon-button>
        </div>
        <md-tabs
          aria-label="Sections"
          .activeTabIndex=${NAV.findIndex((n) => n.route === route)}
          @change=${(e: Event) => {
            const idx = (e.target as HTMLElement & { activeTabIndex: number }).activeTabIndex;
            const next = NAV[idx]?.route;
            if (next && next !== this.state.route.name)
              this.setState({ route: { name: next } as Route }, true);
          }}
        >
          ${NAV.map(
            (n) =>
              html`<md-primary-tab inline-icon data-route=${n.route}>
                <md-icon slot="icon" aria-hidden="true">${n.icon}</md-icon>${n.label}
              </md-primary-tab>`,
          )}
        </md-tabs>
      </header>
      <main id="main" tabindex="-1">${this.renderView()}</main>
      <footer>
        College Entrance Planner · Requirements change every year; confirm with each college.
        ${
          this.state.route.name !== 'about'
            ? html`<span class="no-print">
                · <a href=${`${this.search}#/about`}>About the data</a></span
              >`
            : nothing
        }
      </footer>
    `;
  }
}

customElements.define('cep-app', CepApp);

declare global {
  interface HTMLElementTagNameMap {
    'cep-app': CepApp;
  }
}
