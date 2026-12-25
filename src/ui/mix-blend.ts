import { html, nothing } from 'lit'
import { opposite, type Crossfader, type MorphMode, type Side } from '../sim/crossfader'
import { defaultSlides, type TransitionShape } from '../sim/slides'
import type { Coverage } from '../sim/zone-effects'
import { emit } from './events'
import { MixPiece, refreshMix } from './mix-part'
import './morph'
import { rangeField } from './range-field'
import styles from './styles/mix-blend.css'
import field from './styles/mix-field.css'
import button from './styles/mix-button.css'

export const blends: Record<Coverage, string> = { through: 'Through water', zones: 'Material zones' }

/** How the two scenes blend, the glide of the fader, the shape of a morph and
 * capture. The settings of a second scene that shows through surfaces are
 * scene settings, so the owner puts those below.
 *
 * @fires capture-side the side that took the current settings
 */
export class MixBlend extends MixPiece {
  static override styles = [...super.styles, field, button, styles]

  /** The choice of blend. */
  get choice() {
    return this.renderRoot.querySelector<HTMLSelectElement>('.blend select') ?? undefined
  }
  private capture(side: Side) {
    const replace = this.mix.side !== side
    this.mix.capture(side)
    this.changed(replace ? 'active' : 'kept')
    emit(this, 'capture-side', side)
  }
  protected reads(mix: Crossfader) {
    return [mix.coverage, mix.switcher?.name, mix.mode, mix.shape, mix.glideMs, mix.flipped, mix.side, this.name(mix.side)]
  }
  protected override render() {
    const { mix } = this
    if (!mix) return nothing
    return html`<label class="row blend"
        >Blend
        <select
          aria-label="Morph style"
          @change=${(e: Event) => {
            const value = (e.currentTarget as HTMLSelectElement).value
            if (value === 'switcher') return
            delete mix.switcher
            if (value === 'through' || value === 'zones') mix.coverage = value
            else {
              delete mix.coverage
              mix.mode = value as MorphMode
            }
            this.changed()
          }}
        >
          ${['Soft morph', 'Cascade morph', 'Match'].map((mode) => html`<option .selected=${!mix.coverage && !mix.switcher && mix.mode === mode}>${mode}</option>`)}
          <option value="through" .selected=${mix.coverage === 'through'}>${blends.through}</option>
          <option value="zones" .selected=${mix.coverage === 'zones'}>${blends.zones}</option>
          ${mix.switcher ? html`<option value="switcher" .selected=${true}>TOASTER · ${mix.switcher.name}</option>` : nothing}
        </select>
      </label>
      <div class="row">
        ${rangeField({
          label: 'Glide',
          name: 'Fader glide',
          value: mix.glideMs,
          min: 0,
          max: 500,
          step: 5,
          unit: 'ms',
          tip: 'Time for a drag to travel 95% of the way. Zero tracks your hand directly. Keys always land exactly.',
          change: (ms) => {
            mix.glideMs = ms
            refreshMix()
          },
        })}
      </div>
      ${mix.coverage ? html`<p>${mix.side} holds the camera. ${opposite(mix.side)} appears through the selected surfaces.</p>` : html`
      ${mix.switcher ? html`<p>Set in Apps → TOASTER.</p>` : html`<morph-controls .flipped=${mix.flipped} pair
        .options=${{ ...defaultSlides, ...mix.shape, mode: mix.mode }}
        @shape-change=${(e: CustomEvent<Partial<TransitionShape>>) => {
          mix.shape = { ...mix.shape, ...e.detail }
          this.changed()
        }}
      ></morph-controls>`}
      <p>Editing ${mix.side} · ${this.name(mix.side)}</p>
      <div class="row">
        ${(['A', 'B'] as const).map(
          (side) =>
            html`<button @click=${() => this.capture(side)} aria-label=${`Capture settings to ${side}`}
              title=${`Save the current settings and ${mix.side}’s landscape to ${side}.`}>
              Capture to ${side}
            </button>`,
        )}
      </div>`}`
  }
}
customElements.define('mix-blend', MixBlend)
