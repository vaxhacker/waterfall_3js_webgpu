/**
 * The controls of the TOASTER that work on the open A/B mix: the grid of
 * switches, the T-bar with its keys, and the dials of the chosen switch.
 */
import { html, nothing, type PropertyDeclarations } from 'lit'
import type { Crossfader } from '../sim/crossfader'
import {
  beatLengths, dialsOf, isLayer, switcherDials, switches, switchSeconds,
  type Switch, type Switcher, type SwitcherDial,
} from '../sim/switcher'
import { emit } from './events'
import { MixPart, refreshMix } from './mix-part'
import { rangeField } from './range-field'
import grid from './styles/switcher-grid.css'
import lever from './styles/switcher-lever.css'
import tbar from './styles/bash-tbar.css'
import trim from './styles/switcher-trim.css'
import { switchMark } from './switcher-marks'

const banks = [
  ['Wipes', switches.slice(0, 14)],
  ['Moves', switches.slice(14, 22)],
  ['Layers', switches.slice(22)],
] as const

/** Every way from one scene to the other, one of them lit.
 *
 * @fires start-switcher the name of a switch, when no mix is open yet
 */
export class SwitcherGrid extends MixPart {
  static override styles = [...super.styles, grid]

  private choose(name: Switch) {
    if (!this.mix) return emit(this, 'start-switcher', name)
    this.mix.switchTo({ name })
    this.changed()
  }
  protected reads(mix: Crossfader) {
    return [mix.switcher?.name]
  }
  protected override render() {
    const chosen = this.mix?.switcher?.name
    return banks.map(([bank, names]) => html`<section aria-label=${bank}>
      <h3>${bank}</h3>
      <div role="group" aria-label=${bank}>${names.map((name) => html`<button type="button" aria-label=${name} title=${name}
        aria-pressed=${chosen === name} @click=${() => this.choose(name)}>${switchMark(name)}<span>${name}</span></button>`)}</div>
    </section>`)
  }
}
customElements.define('switcher-grid', SwitcherGrid)

/** Where the music stands, in sixteenths, and its tempo. */
export type ReadBeat = () => { tick: number; tempo: number }
const barHint = 'Push the bar up to go to scene B and pull it down to go back to A. Stop anywhere in between. Arrow keys move it a little.'

/** The T-bar, with keys for a cut and for a move by itself. */
export class SwitcherLever extends MixPart {
  static override properties: PropertyDeclarations = { readBeat: { attribute: false }, waiting: { state: true } }
  static override styles = [...super.styles, tbar, lever]
  declare readBeat?: ReadBeat | undefined
  private declare waiting: boolean
  private timer: ReturnType<typeof setTimeout> | undefined

  override disconnectedCallback() {
    this.settle()
    super.disconnectedCallback()
  }
  private settle() {
    clearTimeout(this.timer)
    this.waiting = false
  }
  private take() {
    const { mix } = this
    this.settle()
    mix.seek(mix.dial < 0.5 ? 1 : 0)
    this.changed()
  }
  /** With a length in beats the move begins on the next beat. */
  private play(loop: boolean) {
    const { mix } = this, stops = mix.running || this.waiting
    this.settle()
    if (stops) {
      mix.stop()
      mix.loop = false
      return this.changed()
    }
    const { tick, tempo } = this.readBeat?.() ?? { tick: 0, tempo: 0 }
    const beats = mix.switcher?.beats ?? 0
    const start = () => {
      this.waiting = false
      if (this.mix !== mix) return
      if (mix.switcher) mix.seconds = switchSeconds(mix.switcher, mix.seconds, tempo)
      mix.loop = loop
      mix.play()
      this.changed()
    }
    if (!beats || !(tempo > 0)) return start()
    this.waiting = true
    this.timer = setTimeout(start, ((4 - (tick % 4)) % 4) * (15000 / tempo))
  }
  private setBeats(beats: number) {
    this.mix.switchTo({ beats })
    this.changed()
  }
  protected reads(mix: Crossfader) {
    return [mix.dial, mix.running, mix.loop, mix.seconds, !!mix.switcher, mix.switcher?.beats, mix.near]
  }
  protected override render() {
    const { mix } = this
    if (!mix) return nothing
    const { dial, running, loop, seconds } = mix, beats = mix.switcher?.beats ?? 0, busy = running || this.waiting
    return html`<b data-near=${mix.near === 'B'}>B</b>
      <div class="travel" style=${`--mix:${dial}`}>
        <div class="sleeve" aria-hidden="true"></div>
        <div class="lever" aria-hidden="true"></div>
        <input type="range" min="0" max="1" step="0.01" .value=${String(dial)} aria-label="T-bar" aria-orientation="vertical"
          aria-valuetext=${`${Math.round(dial * 100)}% B`} data-tip=${barHint} aria-description=${barHint}
          @input=${(e: Event) => {
            this.settle()
            mix.follow((e.currentTarget as HTMLInputElement).valueAsNumber)
            refreshMix()
          }} />
      </div>
      <b data-near=${mix.near === 'A'}>A</b>
      <div class="keys">
        <button type="button" title="Cut to the other scene at once." @click=${this.take}>Take</button>
        <button type="button" aria-pressed=${busy && !loop} title="Go to the other scene by itself. With a length in beats it starts on the beat."
          @click=${() => this.play(false)}>${busy && !loop ? 'Stop' : 'Auto'}</button>
        <button type="button" aria-pressed=${busy && loop} title="Go back and forth until you stop it." @click=${() => this.play(true)}>Repeat</button>
      </div>
      ${mix.switcher ? html`<label class="length">Length
        <select aria-label="Length of a move" @change=${(e: Event) => this.setBeats(Number((e.currentTarget as HTMLSelectElement).value))}>
          ${beatLengths.map((n) => html`<option value=${n} .selected=${n === beats}>${n ? `${n} ${n === 1 ? 'beat' : 'beats'}` : 'In seconds'}</option>`)}
        </select></label>` : nothing}
      ${beats ? nothing : html`<div class="seconds">${rangeField({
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
  private dial(key: SwitcherDial, switcher: Switcher) {
    const [, label, min, max, unit, tip] = switcherDials[key]
    return rangeField({ label, value: switcher[key], min, max, step: 1, unit, tip, change: (value) => this.set({ [key]: value }) })
  }
  protected reads(mix: Crossfader) {
    return [mix.switcher]
  }
  protected override render() {
    const switcher = this.mix?.switcher
    if (!switcher) return html`<p>${this.mix ? 'Choose a wipe, a move or a layer.' : 'Choose a wipe, a move or a layer. The next scene of the library becomes B.'}</p>`
    const { name, invert } = switcher, dials = dialsOf(name), keyed = name.endsWith('key')
    return html`<h3>${name}</h3>
      ${isLayer(name) ? html`<p>B lies over A, which keeps the camera. The T-bar brings it in, and it stays.</p>` : nothing}
      ${dials.length ? html`<div class="dials">${dials.map((key) => this.dial(key, switcher))}
        ${keyed ? html`<label class="check"><input type="checkbox" .checked=${invert}
          @change=${(e: Event) => this.set({ invert: (e.currentTarget as HTMLInputElement).checked })}>Turn the key around</label>` : nothing}</div>`
        : html`<p>Nothing to set. Pull the T-bar.</p>`}`
  }
}
customElements.define('switcher-trim', SwitcherTrim)
