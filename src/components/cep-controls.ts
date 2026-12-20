import { LitElement, css, html, nothing } from 'lit';
import '@material/web/chips/chip-set.js';
import '@material/web/chips/filter-chip.js';
import '@material/web/button/text-button.js';
import '@material/web/switch/switch.js';
import '@material/web/icon/icon.js';
import { shared } from '../theme/shared.ts';
import { TIERS, type College, type Lens, type Tier } from '../lib/types.ts';

const TIER_LABEL: Record<Tier, string> = { safety: 'Safety', target: 'Target', stretch: 'Stretch' };

/**
 * College filter chips (grouped by tier) and the major-lens segmented button.
 *
 * Fires `colleges-change` (detail: string[]) and `lenses-change` (detail: string[]).
 */
export class CepControls extends LitElement {
  static properties = {
    colleges: { attribute: false },
    selected: { attribute: false },
    lenses: { attribute: false },
    selectedLenses: { attribute: false },
    compare: { state: true },
  };

  colleges: College[] = [];
  selected: string[] = [];
  lenses: Lens[] = [];
  selectedLenses: string[] = [];
  compare = false;

  static styles = [
    shared,
    css`
      :host {
        display: grid;
        gap: 16px;
      }
      .tiers {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 24px;
        align-items: flex-start;
      }
      .tier {
        display: flex;
        flex-direction: column;
        gap: 4px;
      }
      .tier-head {
        display: flex;
        align-items: center;
        gap: 4px;
      }
      .tier-head .label-medium {
        text-transform: uppercase;
        letter-spacing: 0.06em;
      }
      .tier-actions {
        display: flex;
        gap: 4px;
        align-items: center;
        align-self: center;
      }
      .lens-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 12px 20px;
      }
      /* M3 segmented button */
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
        justify-content: center;
        gap: 8px;
        min-height: 40px;
        padding: 0 16px;
        font: var(--cep-label-large);
        color: var(--md-sys-color-on-surface);
        cursor: pointer;
        position: relative;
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
      label.switch {
        display: inline-flex;
        align-items: center;
        gap: 12px;
        font: var(--cep-label-large);
      }
      .lens-summary {
        max-width: 72ch;
      }
      @media (max-width: 600px) {
        .segmented button {
          padding: 0 12px;
        }
        .segmented .seg-icon {
          display: none;
        }
      }
    `,
  ];

  private emit(name: string, detail: string[]): void {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }

  private toggleCollege(id: string, on: boolean): void {
    const next = new Set(this.selected);
    if (on) next.add(id);
    else next.delete(id);
    this.emit(
      'colleges-change',
      this.colleges.map((c) => c.id).filter((x) => next.has(x)),
    );
  }

  private toggleTier(tier: Tier): void {
    const ids = this.colleges.filter((c) => c.tier === tier).map((c) => c.id);
    const allOn = ids.every((id) => this.selected.includes(id));
    const next = new Set(this.selected);
    ids.forEach((id) => (allOn ? next.delete(id) : next.add(id)));
    this.emit(
      'colleges-change',
      this.colleges.map((c) => c.id).filter((x) => next.has(x)),
    );
  }

  private onlyTier(tier: Tier): void {
    this.emit(
      'colleges-change',
      this.colleges.filter((c) => c.tier === tier).map((c) => c.id),
    );
  }

  private pickLens(id: string | null): void {
    if (id === null) {
      this.emit('lenses-change', []);
      return;
    }
    if (this.compare) {
      const next = this.selectedLenses.includes(id)
        ? this.selectedLenses.filter((x) => x !== id)
        : [...this.selectedLenses, id];
      this.emit(
        'lenses-change',
        this.lenses.map((l) => l.id).filter((x) => next.includes(x)),
      );
    } else {
      this.emit('lenses-change', [id]);
    }
  }

  private setCompare(on: boolean): void {
    this.compare = on;
    if (on && this.selectedLenses.length <= 1) {
      this.emit(
        'lenses-change',
        this.lenses.map((l) => l.id),
      );
    } else if (!on && this.selectedLenses.length > 1) {
      this.emit('lenses-change', [this.selectedLenses[0]]);
    }
  }

  willUpdate(): void {
    if (this.selectedLenses.length > 1) this.compare = true;
  }

  render() {
    const all = this.colleges.length > 0 && this.selected.length === this.colleges.length;
    const lensObjs = this.selectedLenses
      .map((id) => this.lenses.find((l) => l.id === id))
      .filter((l): l is Lens => !!l);
    return html`
      <section aria-labelledby="colleges-label">
        <h2 id="colleges-label" class="visually-hidden">Colleges</h2>
        <div class="tiers">
          ${TIERS.map((tier) => {
            const cs = this.colleges.filter((c) => c.tier === tier);
            if (!cs.length) return nothing;
            return html`<div class="tier">
              <div class="tier-head">
                <md-text-button
                  @click=${() => this.toggleTier(tier)}
                  aria-label=${`Toggle all ${TIER_LABEL[tier].toLowerCase()} colleges`}
                  title="Toggle this tier"
                >
                  <span class="label-medium">${TIER_LABEL[tier]}</span>
                </md-text-button>
                <md-text-button
                  @click=${() => this.onlyTier(tier)}
                  aria-label=${`Show only ${TIER_LABEL[tier].toLowerCase()} colleges`}
                  title="Only this tier"
                  >Only</md-text-button
                >
              </div>
              <md-chip-set aria-label=${`${TIER_LABEL[tier]} colleges`}>
                ${cs.map(
                  (c) =>
                    html`<md-filter-chip
                      label=${c.shortName}
                      title=${c.name}
                      data-college=${c.id}
                      ?selected=${this.selected.includes(c.id)}
                      @click=${() => this.toggleCollege(c.id, !this.selected.includes(c.id))}
                    ></md-filter-chip>`,
                )}
              </md-chip-set>
            </div>`;
          })}
          <div class="tier-actions">
            <md-text-button
              @click=${() => this.emit('colleges-change', all ? [] : this.colleges.map((c) => c.id))}
            >
              <md-icon slot="icon">${all ? 'deselect' : 'select_all'}</md-icon>
              ${all ? 'Clear' : 'Select all'}
            </md-text-button>
          </div>
        </div>
      </section>

      <section class="lens-row" aria-label="Major lens">
        <div class="segmented" role="group" aria-label="Major lens">
          <button
            type="button"
            aria-pressed=${this.selectedLenses.length === 0 ? 'true' : 'false'}
            @click=${() => this.pickLens(null)}
          >
            ${this.selectedLenses.length === 0 ? html`<md-icon aria-hidden="true">check</md-icon>` : nothing}
            General
          </button>
          ${this.lenses.map((l) => {
            const on = this.selectedLenses.includes(l.id);
            return html`<button
              type="button"
              data-lens=${l.id}
              aria-pressed=${on ? 'true' : 'false'}
              @click=${() => this.pickLens(l.id)}
            >
              <md-icon aria-hidden="true" class=${on ? '' : 'seg-icon'}
                >${on ? 'check' : l.icon}</md-icon
              >
              ${l.label}
            </button>`;
          })}
        </div>
        <label class="switch">
          <md-switch
            ?selected=${this.compare}
            @change=${(e: Event) => this.setCompare((e.target as HTMLElement & { selected: boolean }).selected)}
          ></md-switch>
          Compare lenses
        </label>
      </section>
      ${
        lensObjs.length
          ? html`<div class="lens-summary body-medium muted">
              ${lensObjs.map((l) => html`<p><strong>${l.label}:</strong> ${l.summary}</p>`)}
            </div>`
          : nothing
      }
    `;
  }
}

customElements.define('cep-controls', CepControls);

declare global {
  interface HTMLElementTagNameMap {
    'cep-controls': CepControls;
  }
}
