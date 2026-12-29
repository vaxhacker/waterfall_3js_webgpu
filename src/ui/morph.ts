import { html, LitElement, nothing } from 'lit'
import type { SlideOptions } from '@waterfallsim/studio/scene/slides'
import {
  type TransitionKey,
  type TransitionShape,
  fadeRecipes,
  morphRecipes,
  modeFields,
  transitionDefaults,
  transitionFields,
} from '@waterfallsim/studio/scene/transition'
import '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/match-controls'
import '@waterfallsim/studio/ui/morpheus'
import morphStyles from './styles/morph.css'
import { emit } from '@waterfallsim/studio/ui/events'

export const morphBase = Object.fromEntries(
  modeFields['Soft morph'].map((key) => [key, transitionDefaults[key]]),
)
const fadeBase = Object.fromEntries(modeFields.Fade.map((key) => [key, transitionDefaults[key]]))

// The owner supplies the shape and handles edits for a cue, an A/B pair or a quick preview.
export class MorphControls extends LitElement {
  static override properties = {
    options: { attribute: false },
    elapsed: { attribute: false },
    flipped: { type: Boolean },
    off: { type: Boolean },
    pair: { type: Boolean },
    quick: { type: Boolean },
    tour: { type: Boolean },
  }
  declare elapsed: number | undefined
  declare flipped: boolean
  declare off: boolean
  declare pair: boolean
  declare quick: boolean
  declare tour: boolean
  declare options: SlideOptions
  static override styles = morphStyles

  private slider(key: TransitionKey) {
    const { label, initial, min, max, step, unit, hint } = transitionFields[key]
    const value = this.options[key] ?? initial
    return html`<label data-tip=${hint}>
      ${label}
      <input
        type="range"
        aria-label=${label}
        aria-description=${hint}
        min=${min}
        max=${max}
        step=${step}
        .value=${String(value)}
        @input=${(e: Event) =>
          emit(this, 'shape-change', { [key]: (e.currentTarget as HTMLInputElement).valueAsNumber })}
      />
      <output>${value}${unit}</output>
    </label>`
  }

  private recipes(fade: boolean) {
    return html`<preset-picker
      instant
      slot="preset"
      .subject=${fade ? 'fade treatment' : 'Morph shape'}
      .recipes=${fade ? fadeRecipes : morphRecipes}
      .base=${fade ? fadeBase : morphBase}
      .settings=${{ ...transitionDefaults, ...this.options }}
      @tune=${(e: CustomEvent<Partial<TransitionShape>>) => {
        e.stopPropagation()
        emit(this, 'shape-change', e.detail)
      }}
    ></preset-picker>`
  }

  protected override render() {
    const { mode } = this.options
    const fields = modeFields[mode]
    const expanded = this.hasAttribute('expanded')
    const morph = mode.endsWith('morph')
    const fade = mode === 'Fade'
    const preset = fade || (morph && !this.quick) ? this.recipes(fade) : nothing
    const reset = () =>
      emit(this, 'shape-change', Object.fromEntries(fields.map((k) => [k, transitionFields[k].initial])))
    const controls =
      mode === 'Match'
        ? html`<match-controls
          .settings=${{ ...transitionDefaults, ...this.options }}
          .pair=${this.pair}
          .flipped=${this.flipped}
        ></match-controls>`
        : fields.map((key) => this.slider(key))
    if ((this.tour || this.pair) && morph) {
      return html`<morpheus-device ?flipped=${this.flipped} .options=${this.options} .elapsed=${this.elapsed} ?off=${this.off}>
        ${preset}
        <button
          slot="reset"
          type="button"
          @click=${reset}
          aria-label="Reset effect"
          data-tip="Reset the shape of this morph."
        >↺</button>
        ${controls}
      </morpheus-device>`
    }
    return html`<details ?open=${expanded}>
      <summary>${morph ? 'Morph shape' : mode + ' controls'}</summary>
      ${preset}${controls}
      <button type="button" @click=${reset}>Reset effect</button>
    </details>`
  }
}
customElements.define('morph-controls', MorphControls)
