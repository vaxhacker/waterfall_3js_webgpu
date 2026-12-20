import { html, LitElement, nothing } from 'lit'
import type { SlideOptions } from '../sim/slides'
import {
  type TransitionShape,
  fadeRecipes,
  modeFields,
  transitionDefaults,
  transitionFields,
} from '../sim/transition'
import './recipes'
import './match-controls'
import morphStyles from './styles/morph.css'
import { emit } from './fields'

const fadeBase = Object.fromEntries(modeFields.Fade.map((key) => [key, transitionDefaults[key]]))

// The same controls edit a single cue, the looping slideshow or the quick preview.
export class MorphControls extends LitElement {
  static override properties = {
    options: { attribute: false },
    flipped: { type: Boolean },
    pair: { type: Boolean },
  }
  declare flipped: boolean
  declare pair: boolean
  declare options: SlideOptions
  static override styles = morphStyles
  protected override render() {
    const { mode } = this.options
    const fields = modeFields[mode]
    return html`<details ?open=${this.hasAttribute('expanded')}>
      <summary>${mode.endsWith('morph') ? 'Morph shape' : mode + ' controls'}</summary>
      ${
        mode === 'Fade'
          ? html`<recipe-buttons
              subject="fade treatment"
              .recipes=${fadeRecipes}
              .base=${fadeBase}
              .settings=${{ ...transitionDefaults, ...this.options }}
              @tune=${(e: CustomEvent<Partial<TransitionShape>>) => {
                e.stopPropagation()
                emit(this, 'shape-change', e.detail)
              }}
            ></recipe-buttons>`
          : nothing
      }
      ${
        mode === 'Match'
          ? html`<match-controls .settings=${{ ...transitionDefaults, ...this.options }}
          .pair=${this.pair} .flipped=${this.flipped}></match-controls>`
          : fields.map((key) => {
              const { label, initial, min, max, step, unit, hint } = transitionFields[key]
              const value = this.options[key] ?? initial
              return html`<label data-tip=${hint}>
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
            })
      }
      <button
        @click=${() =>
          emit(this, 'shape-change', Object.fromEntries(fields.map((k) => [k, transitionFields[k].initial])))}
      >
        Reset effect
      </button>
    </details>`
  }
}
customElements.define('morph-controls', MorphControls)
