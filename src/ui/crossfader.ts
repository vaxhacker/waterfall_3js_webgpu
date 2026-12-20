import { html, LitElement, nothing } from 'lit'
import { opposite, type Crossfader, type MorphMode, type Side } from '../sim/crossfader'
import './zone-sends'
import { presets, type Settings } from '../sim/settings'
import { defaultSlides, type TransitionShape } from '../sim/slides'
import { rangeField } from './range-field'
import { emit } from './fields'
import { icon } from './icons'
import { foundation } from './foundation'
import type { ABSlider } from './ab-slider'
import './ab-slider'
import './thumbnail'
import './morph'
import crossfader from './styles/crossfader.css'

export type MixAction = 'cancel' | 'keep' | 'apply'

export class SceneCrossfader extends LitElement {
  static override styles = [...foundation, crossfader]
  static override properties = {
    mix: { attribute: false },
    expanded: { state: true },
    live: { attribute: false },
    notice: {},
  }
  declare mix: Crossfader
  declare live?: Settings
  declare private expanded: boolean
  declare notice?: string

  private changed(replace?: 'active') {
    this.requestUpdate()
    emit(this, 'crossfade', replace)
  }
  private name(side: Side) {
    return presets[this.mix.slot(side).index]?.name ?? ''
  }
  private capture(side: Side) {
    const replace = this.mix.side !== side
    this.mix.capture(side)
    this.changed(replace ? 'active' : undefined)
    this.closeOptions()
  }
  focusSlider() {
    this.renderRoot.querySelector<ABSlider>('ab-slider')?.focusSlider()
  }
  closeOptions() {
    if (!this.expanded) return false
    this.expanded = false
    this.renderRoot.querySelector<HTMLButtonElement>('.options')?.focus({ preventScroll: true })
    return true
  }
  private endpoint(side: Side) {
    const { index, settings } = this.mix.slot(side)
    const name = this.name(side)
    return html`<button
      class="slot slot-${side}"
      aria-label=${`Choose scene ${side} · ${name}`}
      title=${`Search the library to replace ${name} on ${side}.`}
      aria-haspopup="dialog"
      @click=${() => {
        this.expanded = false
        emit(this, 'choose-endpoint', side)
      }}
    >
      <scene-thumb .index=${index}></scene-thumb>
      <b>${side}</b>
      ${settings.lightning ? html`<small>Flashes</small>` : nothing}
      <span><strong>${name}</strong>${icon('up', 14)}</span>
    </button>`
  }
  private options() {
    const mix = this.mix
    return html`<aside class="glass" aria-label="Mix settings">
      <header>
        <h2>${icon('sliders', 17)}Mix settings</h2>
        <button class="square" aria-label="Close mix settings" @click=${this.closeOptions}>
          ${icon('close', 16)}
        </button>
      </header>
      <label class="row"
        >Blend
        <select
          aria-label="Morph style"
          @change=${(e: Event) => {
            const value = (e.currentTarget as HTMLSelectElement).value
            if (value === 'through' || value === 'zones') mix.coverage = value
            else {
              delete mix.coverage
              mix.mode = value as MorphMode
            }
            this.changed()
          }}
        >
          ${['Soft morph', 'Cascade morph', 'Match'].map((mode) => html`<option .selected=${!mix.coverage && mix.mode === mode}>${mode}</option>`)}
          <option value="through" .selected=${mix.coverage === 'through'}>Through water</option>
          <option value="zones" .selected=${mix.coverage === 'zones'}>Material zones</option>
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
            this.requestUpdate()
          },
        })}
      </div>
      <div class="row">
        ${rangeField({
          label: 'Sweep',
          name: 'Sweep duration',
          value: mix.seconds,
          min: 0.25,
          max: 30,
          step: 0.25,
          unit: 's',
          tip: 'Time for one full sweep between both scenes.',
          change: (seconds) => {
            mix.seconds = seconds
            this.requestUpdate()
          },
        })}
        <button
          aria-pressed=${mix.loop}
          title="Sweep back and forth until you grab the fader."
          @click=${() => {
            mix.loop = !mix.loop
            this.requestUpdate()
          }}
        >
          Loop
        </button>
      </div>
      ${
        mix.coverage
          ? html`<p>${mix.side} holds the camera. Move toward ${opposite(mix.side)} to reveal it.
        Select Keep mix to keep both scenes live. Copy URL saves the pair.</p>
        <zone-sends inline .settings=${this.live ?? mix.active.settings} .mode=${mix.coverage}></zone-sends>`
          : html`
      <morph-controls .flipped=${mix.flipped} pair
        .options=${{ ...defaultSlides, ...mix.shape, mode: mix.mode }}
        @shape-change=${(e: CustomEvent<Partial<TransitionShape>>) => {
          mix.shape = { ...mix.shape, ...e.detail }
          this.changed()
        }}
      ></morph-controls>
      <p>
        Simulation controls edit ${mix.side}. Capture the current settings with ${mix.side}’s landscape to
        either side.
      </p>
      <div class="row">
        ${(['A', 'B'] as const).map(
          (side) =>
            html`<button @click=${() => this.capture(side)} aria-label=${`Capture settings to ${side}`}>
              Capture to ${side}
            </button>`,
        )}
      </div>
      <button
        class="apply"
        @click=${() => emit(this, 'finish-mix', 'apply')}
        title="Use the blended settings on the nearer landscape and close the crossfader."
      >
        Apply as one scene
      </button>`
      }
    </aside>`
  }
  protected override render() {
    const mix = this.mix
    if (!mix) return nothing
    const next = opposite(mix.near)
    return html`<section class="glass" aria-label="A/B mix">
      ${this.endpoint('A')}
      <ab-slider
        .position=${mix.dial}
        @scrub=${(e: CustomEvent<number>) => mix.follow(e.detail)}
        .a=${this.name('A')}
        .b=${this.name('B')}
        @seek=${(e: CustomEvent<number>) => {
          mix.seek(e.detail)
          this.changed()
        }}
        @pointerdown=${() => {
          if (mix.running) {
            mix.stop()
            this.requestUpdate()
          }
        }}
      ></ab-slider>
      ${this.endpoint('B')}
      <footer>
        <button
          class="transport"
          aria-label=${mix.running ? 'Stop sweep' : `Sweep to ${next}`}
          title=${mix.running ? 'Hold the mix here.' : `Glide to scene ${next}. Drag the fader to take over.`}
          @click=${() => {
            if (mix.running) mix.stop()
            else mix.play()
            this.requestUpdate()
          }}
        >
          ${icon(mix.running ? 'pause' : 'play', 14)}<span>${mix.running ? 'Stop' : 'Sweep'}</span>
        </button>
        <button
          aria-label="Swap scenes"
          title="Reverse the fader and keep this view."
          @click=${() => {
            mix.swap()
            this.changed()
          }}
        >
          ${icon('swap', 17)}
        </button>
        <button
          class="options"
          aria-expanded=${!!this.expanded}
          title="Shape the morph, loop a sweep or capture the current settings."
          @click=${() => (this.expanded = !this.expanded)}
        >
          Settings${icon(this.expanded ? 'down' : 'up', 13)}
        </button>
        <button
          class="cancel"
          @click=${() => emit(this, 'finish-mix', 'cancel')}
          title="Return to the scene you started with (Esc)."
        >
          Cancel
        </button>
        <button
          class="keep"
          @click=${() => emit(this, 'finish-mix', 'keep')}
          title="Keep both scenes live and bring back the tools. Reopen with A/B."
        >
          Keep mix
        </button>
      </footer>
      ${this.expanded ? this.options() : this.notice ? html`<div class="notice" role="status">${this.notice}</div>` : nothing}
    </section>`
  }
}
customElements.define('scene-crossfader', SceneCrossfader)
