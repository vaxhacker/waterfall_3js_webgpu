/**
 * The controls of the TOASTER that work on the open A/B mix: the grid of
 * switches, the T-bar with its keys, and the dials of the chosen switch.
 */
import { html, nothing, type PropertyDeclarations } from 'lit'
import type { Crossfader } from '../sim/crossfader'
import {
  dialsOf, isLayer, videoWipes, videoMoves, videoLayers,
  type Switch, type Switcher,
} from '../sim/switcher'
import { opposite } from '../sim/crossfader'
import { videoFields } from './video-fields'
import { videoKeys, videoLength, videoTime } from './video-transport'
import { emit } from './events'
import { MixPart, refreshMix } from './mix-part'
import { rangeField } from './range-field'
import grid from './styles/switcher-grid.css'
import lever from './styles/switcher-lever.css'
import tbar from './styles/bash-tbar.css'
import trim from './styles/switcher-trim.css'
import { switchMark } from './switcher-marks'

const banks = [
  ['Wipes', videoWipes],
  ['Moves', videoMoves],
  ['Layers', videoLayers],
] as const

/** Every way from one scene to the other, one of them lit.
 *
 * @fires start-switcher the name of a switch, when no mix is open yet
 */
export class SwitcherGrid extends MixPart {
  static override properties: PropertyDeclarations = { locked: { type: Boolean } }
  declare locked?: boolean
  static override styles = [...super.styles, grid]

  private choose(name: Switch) {
    if (this.locked) return
    if (!this.mix) return emit(this, 'start-switcher', name)
    this.mix.switchTo({ name })
    this.changed()
  }
  protected reads(mix: Crossfader) {
    return [mix.switcher?.name]
  }
  protected override render() {
    const chosen = this.mix?.switcher?.name
    return html`<strong>Live controls</strong>${banks.map(([bank, names]) => html`<section aria-label=${bank}>
      <h3>${bank}</h3>
      <div role="group" aria-label=${bank}>${names.map((name) => html`<button type="button" ?disabled=${this.locked} aria-label=${name} title=${name}
        aria-pressed=${chosen === name} @click=${() => this.choose(name)}>${switchMark(name)}<span>${name}</span></button>`)}</div>
    </section>`)}`
  }
}
customElements.define('switcher-grid', SwitcherGrid)

const barHint = 'Push the bar up to go to scene B and pull it down to go back to A. Stop anywhere in between. Arrow keys move it a little.'

/** The T-bar, with keys for a cut and for a move by itself. */
export class SwitcherLever extends MixPart {
  static override styles = [...super.styles, tbar, lever]
  protected reads(mix: Crossfader) {
    return [mix.dial, mix.running, mix.loop, mix.seconds, mix.switcher, mix.near, mix.waiting, mix.moveTempo]
  }
  protected override render() {
    const { mix } = this
    if (!mix) return nothing
    const { dial, seconds } = mix, beats = mix.switcher?.beats ?? 0
    return html`<b data-near=${mix.near === 'B'}>B</b>
      <div class="travel" style=${`--mix:${dial}`}>
        <div class="sleeve" aria-hidden="true"></div>
        <div class="lever" aria-hidden="true"></div>
        <input type="range" min="0" max="1" step="0.01" .value=${String(dial)} aria-label="T-bar" aria-orientation="vertical"
          aria-valuetext=${`${Math.round(dial * 100)}% B`} data-tip=${barHint} aria-description=${barHint}
          @pointerdown=${() => { if (mix.running) { mix.stop(); this.changed() } }}
          @keydown=${(e: KeyboardEvent) => {
            const step = e.shiftKey ? .1 : .01
            const by = { ArrowUp: step, ArrowRight: step, ArrowLeft: -step, ArrowDown: -step }[e.key]
            if (by === undefined && e.key !== 'Home' && e.key !== 'End') return
            e.preventDefault()
            e.stopPropagation()
            mix.seek(by === undefined ? (e.key === 'End' ? 1 : 0) : mix.dial + by)
            this.changed()
          }}
          @input=${(e: Event) => {
            mix.follow((e.target as HTMLInputElement).valueAsNumber)
            refreshMix()
          }} />
      </div>
      <b data-near=${mix.near === 'A'}>A</b>
      <div class="keys">${videoKeys(mix, () => this.changed())}</div>
      ${videoLength(mix, () => this.changed())}
      ${beats ? videoTime(mix) : html`<div class="seconds">${rangeField({
        label: 'Seconds', name: 'Seconds of a move', value: seconds, min: 0.25, max: 30, step: 0.25, unit: 's',
        tip: 'How long Auto and Repeat take from one scene to the other.',
        change: (value) => {
          mix.seconds = value
          refreshMix()
        },
      })}</div>`}`
  }
}
customElements.define('switcher-lever', SwitcherLever)

/** What the chosen switch can change. */
export class SwitcherTrim extends MixPart {
  static override styles = [...super.styles, trim]

  private set(patch: Partial<Switcher>) {
    this.mix.switchTo(patch)
    this.changed()
  }
  protected reads(mix: Crossfader) {
    return [mix.switcher, mix.flipped, mix.holdBaseAudio]
  }
  protected override render() {
    const switcher = this.mix?.switcher
    if (!switcher) return html`<p>${this.mix ? 'Choose a wipe, a move or a layer.' : 'Choose a wipe, a move or a layer. The next scene of the library becomes B.'}</p>`
    const { name, invert } = switcher, dials = dialsOf(name), keyed = name.endsWith('key')
    return html`<h3>${name}</h3>
      ${isLayer(name) ? html`<p>Base ${this.mix.side} keeps the camera. ${opposite(this.mix.side)} stays over it at full travel.</p>
        <label class="check"><input type="checkbox" .checked=${this.mix.holdBaseAudio}
          @change=${() => { this.mix.holdBaseAudio = !this.mix.holdBaseAudio; this.changed() }}/>Hold base audio</label>` : nothing}
      ${dials.length ? html`<div class="dials">${videoFields(switcher, (key, next) => this.set({ [key]: next }))}
        ${keyed ? html`<label class="check"><input type="checkbox" .checked=${invert}
          @change=${(e: Event) => this.set({ invert: (e.currentTarget as HTMLInputElement).checked })}>Turn the key around</label>` : nothing}</div>`
        : html`<p>Nothing to set. Pull the T-bar.</p>`}`
  }
}
customElements.define('switcher-trim', SwitcherTrim)
