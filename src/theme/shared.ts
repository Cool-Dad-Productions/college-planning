import { css } from 'lit';

/** Styles shared by components (shadow DOM does not inherit global classes). */
export const shared = css`
  :host {
    box-sizing: border-box;
  }
  *,
  *::before,
  *::after {
    box-sizing: inherit;
  }
  h1,
  h2,
  h3,
  h4,
  p {
    margin: 0;
  }
  a {
    color: var(--md-sys-color-primary);
  }
  .headline-small {
    font: var(--cep-headline-small);
  }
  .title-large {
    font: var(--cep-title-large);
  }
  .title-medium {
    font: var(--cep-title-medium);
  }
  .title-small {
    font: var(--cep-title-small);
  }
  .body-medium {
    font: var(--cep-body-medium);
  }
  .body-small {
    font: var(--cep-body-small);
  }
  .label-large {
    font: var(--cep-label-large);
  }
  .label-medium {
    font: var(--cep-label-medium);
  }
  .muted {
    color: var(--md-sys-color-on-surface-variant);
  }
  .card {
    background: var(--md-sys-color-surface-container-low);
    border-radius: var(--md-sys-shape-corner-medium);
    padding: 16px;
  }
  .card.outlined {
    background: var(--md-sys-color-surface);
    border: 1px solid var(--md-sys-color-outline-variant);
  }
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
  .badge {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    border-radius: var(--md-sys-shape-corner-small);
    padding: 2px 8px;
    font: var(--cep-label-medium);
    white-space: nowrap;
  }
  .badge.required {
    background: var(--md-sys-color-primary-container);
    color: var(--md-sys-color-on-primary-container);
  }
  .badge.recommended {
    background: var(--md-sys-color-tertiary-container);
    color: var(--md-sys-color-on-tertiary-container);
  }
  .badge.optional {
    background: var(--md-sys-color-secondary-container);
    color: var(--md-sys-color-on-secondary-container);
  }
  .badge.none,
  .badge.missing,
  .badge.info {
    background: var(--md-sys-color-surface-container-highest);
    color: var(--md-sys-color-on-surface-variant);
  }
  .stale {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    color: var(--md-sys-color-error);
    font: var(--cep-label-small);
  }
  md-icon.small {
    --md-icon-size: 16px;
  }
`;
