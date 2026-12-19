import { css, html, LitElement } from 'lit'
import type { SlideOptions } from '../sim/slides'
import { modeFields, transitionFields } from '../sim/transition'
import { emit } from './fields'

// The same controls edit a single cue, the looping slideshow or the quick preview.
export class MorphControls extends LitElement {
  static override properties = { options: { attribute: false } }
  declare options: SlideOptions
  static override styles = css`
    :host {
      display: block;
      margin-top: 6px;
    }
    summary {
      color: var(--aqua);
      cursor: pointer;
      font-size: 13px;
      padding: 6px 0;
    }
    label {
      display: grid;
      align-items: center;
      grid-template-columns: minmax(64px, 92px) minmax(40px, 1fr) 63px;
      gap: 6px;
      font-size: 12px;
      padding: 4px 0;
    }
    output {
      font-variant-numeric: tabular-nums;
      text-align: right;
      color: var(--aqua);
    }
    input {
      accent-color: var(--aqua);
      width: 100%;
      min-width: 0;
      margin: 0;
      cursor: pointer;
    }
    button {
      background: transparent;
      border: none;
      cursor: pointer;
      color: #c6dbdf;
      font-size: 11px;
      padding: 6px 0;
    }
    button:hover {
      color: var(--aqua);
    }
  `
  protected override render() {
    const { mode } = this.options
    const fields = modeFields[mode]
    return html`<details ?open=${this.hasAttribute('expanded')}>
      <summary>${mode.endsWith('morph') ? 'Morph shape' : mode + ' controls'}</summary>
      ${fields.map((key) => {
        const { label, initial, min, max, step, unit, hint } = transitionFields[key]
        const value = this.options[key] ?? initial
        return html`<label title=${hint}>
          ${label}<input
            type="range"
            aria-label=${label}
            aria-description=${hint}
            min=${min}
            max=${max}
            step=${step}
            .value=${String(value)}
            @input=${(e: Event) => emit(this, 'shape-change', { [key]: (e.target as HTMLInputElement).valueAsNumber })}
          /><output>${value}${unit}</output></label
        >`
      })}
      <button
        @click=${() =>
          emit(
            this,
            'shape-change',
            Object.fromEntries(fields.map((k) => [k, transitionFields[k].initial])),
          )}
      >
        Reset effect
      </button>
    </details>`
  }
}
customElements.define('morph-controls', MorphControls)
