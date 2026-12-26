import { emit } from '../controls/events'
import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { mixKey, type Strip } from '../../simulation/sound/mixer/mixer'
import { auxKey, type TapeReturn } from '../../simulation/effects/tape/tape-design'
import { controls, defaults } from '../../simulation/settings/settings'
import '../controls/precise-value'
import { HeldValue } from '../settings/held-value'
import { RotaryDrag } from '../controls/rotary'
import { foundation } from '../controls/foundation'
import style from './audio-fader.css'

type FaderMode = 'Dry' | 'Pan' | TapeReturn

const decibelMarks = [0, -12, -24, -36, -48, -60]
const volumeMarks = [100, 75, 50, 25, 0]

function format(value: number, mode: FaderMode) {
  if (mode === 'Pan') {
    const distance = Math.round(Math.abs(value))
    return distance ? (value < 0 ? 'L ' : 'R ') + distance : 'C'
  }
  return value <= -60 ? '−∞' : (value > 0 ? '+' : '') + value.toFixed(1)
}

/** Keyboard controls use the native input. The rotary controls also
 * accept relative drags so the first click never jumps to a new value. */
export class AudioFader extends LitElement {
  static override styles = [...foundation, style]
  static override properties = {
    master: {type:Boolean},
    destination: {},
    strip: { attribute: false },
    returnId: {},
    horizontal: {type:Boolean, reflect:true}, mode: { reflect: true },
    value: { type: Number },
  }
  declare horizontal?:boolean
  declare master?: boolean
  declare destination?: 'speakers' | 'stream'
  declare strip?: Strip
  declare returnId?: TapeReturn
  declare mode: FaderMode
  declare value: number
  private readonly drag = new RotaryDrag()
  private readonly hand = new HeldValue(this)

  get key() {
    if (this.master) return 'audioLevel'
    if (this.returnId) {
      const field = this.mode === 'Pan' ? this.mode : 'Level'
      return auxKey(this.returnId, field)
    }
    return mixKey(this.strip!.id, this.mode)
  }
  private tune(value: number) {
    emit(this, 'tune', { [this.key]: value })
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if ((['master', 'strip', 'returnId', 'mode'] as const).some(name => changed.has(name))) this.hand.end()
  }
  protected override render() {
    const mode = this.mode, value = this.hand.value ?? this.value
    const [name, min, max, step, unit] = controls[this.key]
    const label = this.destination === 'stream' ? 'Stream volume' : this.destination === 'speakers' ? 'Speaker volume' : name
    const reset = () => this.tune(defaults[this.key])
    const text = this.master ? Math.round(value) + '%' : format(value, mode)
    const decibels = this.master ? text : value <= -60 ? 'Off' : text + ' ' + unit
    const input = (e: Event) => {
      const next = Number((e.currentTarget as HTMLInputElement).valueAsNumber.toFixed(1))
      this.hand.move(next)
      this.tune(next)
    }
    const press = (e: PointerEvent) => this.hand.press(e, value)
    const key = (e: KeyboardEvent) => this.hand.key(e, value)
    if (mode !== 'Dry') {
      const pan = mode === 'Pan'
      const caption = { Pan: 'Pan', TapeA: 'A Echo', TapeB: 'B Reverb' }[mode]
      const tip = (pan ? 'Move the channel left or right.'
        : 'Send to ' + (mode === 'TapeA' ? 'Return A (Echo)' : 'Return B (Reverb)') + ' after pan. The dry fader stays independent.') +
        ' Drag up or right. Hold Shift for fine changes. Double-click to reset.'
      const spoken =
        value === 0
          ? 'Center'
          : Math.round(Math.abs(value)) + '% ' + (value < 0 ? 'left' : 'right')
      const turn = (270 * (value - min)) / (max - min)
      return html`<div class="rotary" data-tip=${tip} style=${'--turn:' + turn + 'deg'}>
        <span class="dial" aria-hidden="true"><i></i></span>
        <span class="caption">${caption}</span>
        <precise-value .param=${this.key} .value=${value} .label=${label} .text=${text}></precise-value>
        <input type="range" data-setting=${this.key} min=${min} max=${max} step=${step} .value=${String(value)}
          aria-label=${label} aria-valuetext=${pan ? spoken : decibels} aria-description=${tip}
          @input=${input} @dblclick=${reset} @keydown=${key} @blur=${this.hand.end}
          @pointerdown=${(e: PointerEvent) => { press(e); this.drag.start(e, value) }}
          @pointermove=${(e: PointerEvent) => this.drag.move(e)}
          @lostpointercapture=${() => this.drag.end()} />
        </div>`
    }
    if (this.horizontal) return html`<input type="range" data-setting=${this.key}
      min=${min} max=${max} step=${step} .value=${String(value)}
      aria-label=${label} aria-valuetext=${decibels} @input=${input} @dblclick=${reset}
      @pointerdown=${press} @keydown=${key} @blur=${this.hand.end} />
      <precise-value .param=${this.key} .value=${value} .label=${label} .text=${text}></precise-value>`
    return html`
      <div class="track" style=${`--interval:${100 * (this.master ? 25 : 12) / (max - min)}%`}>
        <div class="marks" ?data-percent=${this.master} aria-hidden="true">
          ${(this.master ? volumeMarks : decibelMarks).map(db => html`<span
            class=${!this.master && db === 0 ? 'unity' : ''}
            style=${`top:${100 * (max - db) / (max - min)}%`}
          >${db === -60 ? '−∞' : db}</span>`)}
        </div>
        <input
          type="range" data-setting=${this.destination === 'stream' ? nothing : this.key} min=${min} max=${max} step=${step} .value=${String(value)}
          aria-label=${label} aria-orientation="vertical" aria-valuetext=${decibels}
          aria-description=${this.destination === 'stream' ? 'Volume for viewers. Double-click to reset.'
            : this.master ? 'Master volume for playback and recording. Double-click to reset.' : this.returnId ? 'Set the wet return level. Double-click for −9 dB. Home silences the return.'
            : 'Set the direct sound. Double-click for 0 dB. Home turns it off and leaves both sends unchanged.'}
          @input=${input} @dblclick=${reset} @pointerdown=${press} @keydown=${key} @blur=${this.hand.end} />
      </div>
      <precise-value .param=${this.key} .value=${value} .label=${label} .text=${text}></precise-value>`
  }
}
customElements.define('audio-fader', AudioFader)
