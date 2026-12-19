import { css, html } from 'lit'
import { icon, type Icon } from './icons'

export const shared = css`
  :host {
    color: #f3fbfc;
    font:
      14px/1.4 Inter,
      'Segoe UI',
      Arial,
      sans-serif;
    letter-spacing: 0.005em;
  }
  * {
    box-sizing: border-box;
  }
  button,
  select {
    color: inherit;
    font: inherit;
    cursor: pointer;
    background: transparent;
    border: 0;
  }
  button {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 9px;
    border-radius: 9px;
    padding: 0;
    transition:
      color 0.16s,
      background 0.16s;
  }
  button:hover {
    background: #ffffff13;
    color: white;
  }
  :focus-visible {
    outline: 2px solid var(--aqua);
    outline-offset: 2px;
  }
  [aria-pressed='true'] {
    color: var(--aqua);
    background: color-mix(in srgb, var(--aqua) 10%, transparent);
  }
  button.square {
    width: 34px;
    height: 34px;
    flex: none;
  }
  svg {
    flex: none;
    vertical-align: middle;
  }
  .glass {
    background:
      linear-gradient(
        155deg,
        hsl(var(--tint) 92% / calc(0.45 * var(--sheen))),
        transparent 23%,
        hsl(var(--tint) 90% / calc(0.17 * var(--sheen))) 38%,
        transparent 38.4%
      ),
      linear-gradient(115deg, hsl(var(--tint) 14% / var(--opacity)), hsl(var(--tint) 6% / var(--opacity)));
    backdrop-filter: blur(var(--blur)) saturate(125%);
    border: 1px solid hsl(var(--tint) 92% / var(--rim));
    box-shadow:
      0 5px 32px #020a0c36,
      inset 0 1px 0 #fffffe05;
    border-radius: var(--radius);
  }
  .line {
    background: #efffff26;
    height: 21px;
    width: 1px;
    margin: 0 4px;
  }
  .muted {
    color: #aec0c1;
  }
  h2 {
    font-weight: 600;
    font-size: 17px;
    letter-spacing: -0.025em;
    margin: 0;
    display: flex;
    gap: 10px;
    align-items: center;
    flex: 1;
  }
  h2,
  .brand,
  .scene span,
  .caption strong,
  h4 {
    font-family: var(--display, inherit);
    font-variant-caps: var(--caps, normal);
    text-shadow: var(--title-shadow, inherit);
  }
  h2 svg {
    color: var(--aqua);
  }
  @media (prefers-reduced-motion: reduce) {
    * {
      transition: none !important;
    }
  }
`
export function action(name: Icon, label: string, fn: () => void, size = 19) {
  return html`<button title=${label} aria-label=${label} class="square" @click=${fn}>
    ${icon(name, size)}
  </button>`
}
