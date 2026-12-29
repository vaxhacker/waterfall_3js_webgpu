import { html, nothing } from 'lit'
import { opposite, type Crossfader, type MorphMode, type Side } from '@waterfallsim/studio/scene/crossfader'
import { defaultSlides, type TransitionShape } from '@waterfallsim/studio/scene/slides'
import { transitionOptions } from '@waterfallsim/studio/ui/transition-tools'
import { emit } from '@waterfallsim/studio/ui/events'
import { MixPiece, refreshMix } from '@waterfallsim/studio/ui/mix-part'
import '@waterfallsim/studio/ui/morph'
import { videoLayers } from '@waterfallsim/studio/scene/switcher'
import { rangeField } from '@waterfallsim/sdk/controls'
import styles from './styles/mix-blend.css'
import field from './styles/mix-field.css'
import button from './styles/mix-button.css'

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
    return [mix.coverage, mix.switcher, mix.mode, mix.shape, mix.seconds, mix.glideMs, mix.flipped, mix.side,
      mix.slot('A'), mix.slot('B'), mix.holdBaseAudio, mix.running, this.name(mix.side)]
  }
  private blend(e: Event) {
    const menu = e.currentTarget as HTMLSelectElement
    const { mix } = this
    const value = menu.value
    if (value === 'video') {
      menu.value = mix.videoLayer ? mix.switcher!.name : mix.switcher ? 'video' : mix.coverage ?? mix.mode
      return emit(this, 'show-toaster', true)
    }
    const layer = videoLayers.find(name => value === name)
    if (layer) mix.switchTo({ name: layer })
    else {
      mix.clearSwitcher()
      if (value === 'through' || value === 'zones') mix.coverage = value
      else {
        delete mix.coverage
        mix.mode = value as MorphMode
      }
    }
    this.changed()
  }
  protected override render() {
    const { mix } = this
    if (!mix) return nothing
    return html`<label class="row blend"
        >Blend
        <select
          aria-label="Blend · Morph style"
          @change=${this.blend}
        >
          ${transitionOptions('mix', mix.switcher ? mix.videoLayer ? mix.switcher.name : 'video' : mix.coverage ?? mix.mode,
            mix.videoLayer ? undefined : mix.switcher?.name)}
        </select>
      </label>
      ${mix.switcher ? html`<div class="row"><button @click=${() => emit(this, 'show-toaster', false)}>
        Edit ${mix.switcher.name}</button></div>` : nothing}
      ${mix.coverage ? html`<p>${mix.side} holds the camera. ${opposite(mix.side)} appears through the selected surfaces.</p>` : html`
      ${mix.switcher ? (mix.videoLayer ? html`<p>Base ${mix.side} keeps the camera. ${opposite(mix.side)} is the overlay.</p>
        <label class="audio"><input type="checkbox" .checked=${mix.holdBaseAudio}
          @change=${() => { mix.holdBaseAudio = !mix.holdBaseAudio; this.changed() }}/>Hold base audio</label>`
        : nothing) : html`<morph-controls .flipped=${mix.flipped} pair
        .options=${{ ...defaultSlides, ...mix.shape, mode: mix.mode, out: mix.seconds / 2, in: mix.seconds / 2 }}
        @shape-change=${(e: CustomEvent<Partial<TransitionShape>>) => {
          mix.shape = { ...mix.shape, ...e.detail }
          this.changed()
        }}
      ></morph-controls>`}
      <p>Editing ${mix.side} · ${this.name(mix.side)}</p>
      ${mix.switcher ? nothing : html`<div class="row">
        ${(['A', 'B'] as const).map(
          (side) =>
            html`<button @click=${() => this.capture(side)} aria-label=${`Capture settings to ${side}`}
              title=${`Save the current settings and ${mix.side}’s landscape to ${side}.`}>
              Capture to ${side}
            </button>`,
        )}
      </div>`}`}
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
      </div>`
  }
}
customElements.define('mix-blend', MixBlend)
