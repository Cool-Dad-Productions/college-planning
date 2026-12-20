import { css, html, nothing, type TemplateResult } from 'lit';
import type { Cell } from '../lib/merge.ts';
import { formatChecked, isStale } from '../lib/freshness.ts';

const LEVEL_LABEL: Record<Cell['level'], string> = {
  required: 'Required',
  recommended: 'Recommended',
  optional: 'Optional',
  none: 'Not needed',
  info: '',
  missing: 'Not stated',
};

/** Source link + last-checked date + stale flag. */
export function provenance(
  p: { source?: string; checked?: string },
  context: string,
  now?: Date,
): TemplateResult | typeof nothing {
  if (!p.source && !p.checked) return nothing;
  const stale = isStale(p.checked, now);
  return html`<span class="prov">
    ${
      p.source
        ? html`<a
            class="src"
            href=${p.source}
            target="_blank"
            rel="noopener"
            title=${`Source${p.checked ? `, checked ${formatChecked(p.checked)}` : ''}`}
            aria-label=${`Source for ${context}${p.checked ? `, checked ${formatChecked(p.checked)}` : ''}`}
            ><md-icon class="small" aria-hidden="true">link</md-icon></a
          >`
        : nothing
    }
    ${
      stale
        ? html`<span class="stale" title="Checked more than 12 months ago"
            ><md-icon class="small" aria-hidden="true">warning</md-icon>May be out of date</span
          >`
        : nothing
    }
  </span>`;
}

/** One cell's content: level badge, value, detail, lens extras, note, source. */
export function renderCell(cell: Cell, context: string, opts: { now?: Date } = {}): TemplateResult {
  const showBadge = cell.level !== 'info' && cell.level !== 'missing' && cell.level !== 'none';
  return html`<div class="cell ${cell.highlight ? 'highlight' : ''}" data-level=${cell.level}>
    <div class="value">
      ${
        showBadge && LEVEL_LABEL[cell.level] && cell.text !== LEVEL_LABEL[cell.level]
          ? html`<span class="badge ${cell.level}">${LEVEL_LABEL[cell.level]}</span>`
          : nothing
      }
      <span class="text ${cell.level === 'missing' || cell.level === 'none' ? 'muted' : ''}"
        >${cell.text}</span
      >
    </div>
    ${cell.detail ? html`<div class="detail body-small muted">${cell.detail}</div>` : nothing}
    ${
      cell.extras?.length
        ? html`<ul class="extras body-small">
            ${cell.extras.map((e) => html`<li><md-icon class="small" aria-hidden="true">add</md-icon>${e}</li>`)}
          </ul>`
        : nothing
    }
    ${
      cell.highlightLabel
        ? html`<div class="body-small highlight-label">
            <md-icon class="small" aria-hidden="true">alt_route</md-icon>Different from general
            admission
          </div>`
        : nothing
    }
    <div class="meta">
      ${
        cell.note
          ? html`<details class="note">
              <summary aria-label=${`Note for ${context}`}>
                <md-icon class="small" aria-hidden="true">info</md-icon
                ><span class="label-medium">Note</span>
              </summary>
              <p class="body-small">${cell.note}</p>
            </details>`
          : nothing
      }
      ${provenance(cell, context, opts.now)}
    </div>
  </div>`;
}

export const cellStyles = css`
  .cell {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }
  .cell .value {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font: var(--cep-body-medium);
  }
  .cell .text {
    font-weight: 500;
  }
  .cell.highlight {
    border-inline-start: 3px solid var(--md-sys-color-tertiary);
    padding-inline-start: 8px;
  }
  .highlight-label {
    display: flex;
    align-items: center;
    gap: 4px;
    color: var(--md-sys-color-tertiary);
  }
  .extras {
    list-style: none;
    margin: 0;
    padding: 0;
    color: var(--md-sys-color-tertiary);
  }
  .extras li {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .meta {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 8px;
  }
  .meta:empty {
    display: none;
  }
  .prov {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .src {
    display: inline-flex;
    color: var(--md-sys-color-on-surface-variant);
    border-radius: var(--md-sys-shape-corner-full);
  }
  .src:hover {
    color: var(--md-sys-color-primary);
  }
  details.note summary {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    cursor: pointer;
    color: var(--md-sys-color-on-surface-variant);
    list-style: none;
  }
  details.note summary::-webkit-details-marker {
    display: none;
  }
  details.note[open] summary {
    color: var(--md-sys-color-primary);
  }
  details.note p {
    margin-top: 4px;
    max-width: 36ch;
  }
  @media print {
    details.note p {
      display: block;
    }
    .src {
      display: none;
    }
  }
`;
