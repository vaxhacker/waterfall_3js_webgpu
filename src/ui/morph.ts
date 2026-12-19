import { css, html, LitElement } from 'lit'
import { morphDefaults, type MorphShape } from '../sim/slides'
import { emit } from './fields'

const descriptions = {
  feather: 'Set how much of both scenes remains visible together.',
  warp: 'Distort the blend with a moving field of ripples.',
  swirl: 'Rotate the centre through the transition in either direction.',
}
export class MorphControls extends LitElement {
  static override properties = { options: { attribute: false } }
  declare options: Partial<MorphShape>
  static override styles = css`
    :host {
      display: block;
      margin-top: 10px;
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
      grid-template-columns: 55px 1fr 46px;
      gap: 7px;
      font-size: 12px;
      padding: 4px 0;
    }
    output {
      font-variant-numeric: tabular-nums;
      text-align: right;
    }
    input {
      accent-color: var(--aqua);
      width: 100%;
      min-width: 0;
    }
  `
  protected override render() {
    return html`<details>
      <summary>Morph shape</summary>
      ${(Object.keys(morphDefaults) as (keyof MorphShape)[]).map((key) => {
        const value = this.options[key] ?? morphDefaults[key]
        const label = key[0]!.toUpperCase() + key.slice(1)
        return html`<label title=${descriptions[key]}
          >${label}<input
            type="range"
            aria-label=${label}
            min=${key === 'swirl' ? -100 : 0}
            max="100"
            .value=${String(value)}
            @input=${(e: Event) => emit(this, 'shape-change', { [key]: (e.target as HTMLInputElement).valueAsNumber })}
          /><output>${value}%</output></label
        >`
      })}
    </details>`
  }
}
customElements.define('morph-controls', MorphControls)
