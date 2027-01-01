import { knobHost, rangeKey } from '@waterfallsim/studio/ui/knob-response'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { emit } from '@waterfallsim/studio/ui/events'
import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { live as liveValue } from 'lit/directives/live.js'
import { mixKey, type Strip } from '@waterfallsim/studio/scene/mixer'
import { auxKey, type TapeReturn } from '@waterfallsim/studio/scene/tape-design'
import { controls, defaults } from '@waterfallsim/studio/scene/settings'
import '@waterfallsim/studio/ui/precise-value'
import { DialGesture } from '@waterfallsim/studio/ui/dial-gesture'
import { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import style from './styles/audio-fader.css'

type FaderMode = 'Dry' | 'Pan' | TapeReturn

// Each 12 dB step down multiplies amplitude by 10^(−12/20) ≈ 0.251. The last mark
// is a hard mute. One tenth up from it, −59.9 dB still passes about 0.1%
// amplitude.
const decibelMarks = [0, -12, -24, -36, -48, -60]
// Local monitor outputs can share the console scale without creating scene settings.
export { style as faderStyle, decibelMarks }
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
    scene: { attribute: false },
    master: {type:Boolean},
    destination: {},
    channelName: {}, strip: { attribute: false },
    returnId: {}, wet: { type: Boolean }, caption: {},
    horizontal: {type:Boolean, reflect:true}, mode: { reflect: true },
    value: { type: Number }, saved: { type: Number },
  }
  declare horizontal?:boolean
  declare scene?: object | undefined
  declare master?: boolean
  declare destination?: 'speakers' | 'stream'
  declare channelName?: string
  declare strip?: Strip
  declare returnId?: TapeReturn
  /** This strip works as a return, so its level is not a dry one. */
  declare wet?: boolean
  /** The name of the return behind a send, once the user can change it. */
  declare caption?: string | undefined
  declare mode: FaderMode
  declare value: number
  declare saved?: number
  private readonly gestures = new SceneGesture(this)
  private readonly hand = new DialGesture(this, this.gestures, () => this.master ? undefined : this.key)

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
  private drawnHold: number | undefined
  protected override shouldUpdate(changed: PropertyValues<this>) {
    // The desk can acknowledge a move or send an automation sample after
    // we drew it. Keep both properties for release, without drawing twice.
    if (!changed.size || this.hand.value === undefined || this.hand.value !== this.drawnHold) return true
    return changed.size !== Number(changed.has('value')) + Number(changed.has('saved'))
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if ((['scene', 'master', 'strip', 'returnId', 'mode'] as const).some(name => changed.has(name))) {
      this.gestures.retire()
      this.hand.end()
    }
  }
  protected override render() {
    this.drawnHold = this.hand.value
    const mode = this.mode, value = this.drawnHold ?? this.saved ?? this.value
    const [name, min, max, step, unit] = controls[this.key]
    const label = this.destination === 'stream' ? 'Stream volume' : this.destination === 'speakers' ? 'Speaker volume' : this.channelName ? this.channelName + ' ' + (this.master ? 'volume' : mode === 'Dry' && (this.wet || this.returnId) ? 'Level' : mode) : name
    const reset = () => this.tune(defaults[this.key])
    // Between drags the thumb can show the saved setting while automation moves
    // the signal. A stored mute can therefore read “Off · Live -18.0 dB”.
    const text = this.master ? Math.round(value) + '%' : format(value, mode)
    const decibels = this.master ? text : value <= -60 ? 'Off' : text + ' ' + unit
    const live = !this.master && this.hand.value === undefined && this.value !== value
      ? format(this.value, mode) : undefined
    const spokenLevel = live === undefined ? decibels : decibels + ' · Live ' + live + ' ' + unit
    const input = (e: Event) => {
      const next = Number((e.currentTarget as HTMLInputElement).valueAsNumber.toFixed(1))
      this.hand.move(next)
      // Draw the held readout, rotation and accessible value in this Lit
      // batch, even when no live mixer snapshot is due yet.
      if (this.hand.value !== undefined) this.requestUpdate()
      this.tune(next)
    }
    const press = (e: PointerEvent) => {
      const relative = mode === 'Dry' && !!knobHost(this)?.response?.slider
      this.hand.press(e, value, mode !== 'Dry' || relative ? value : undefined, relative)
    }
    const key = (e: KeyboardEvent) => { if (this.hand.key(e, value)) rangeKey(e) }
    if (mode !== 'Dry') {
      const pan = mode === 'Pan'
      const caption = this.caption ?? { Pan: 'Pan', TapeA: 'A Echo', TapeB: 'B Reverb' }[mode]
      const tip = (pan ? 'Move the channel left or right.'
        : this.caption ? 'Send to Return ' + this.caption + '.'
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
        <precise-value .scene=${this.scene} .param=${this.key} .value=${value} .label=${label} .text=${text} .live=${live}></precise-value>
        <input type="range" data-setting=${this.key} min=${min} max=${max} step=${step} .value=${liveValue(String(value))}
          aria-label=${label} aria-valuetext=${pan ? spoken + (live ? ' · Live ' + live : '') : spokenLevel} aria-description=${tip}
          @input=${input} @dblclick=${reset} @keydown=${inputDispatcher.focused(key)}
          @pointerdown=${press}
          @pointermove=${(e: PointerEvent) => this.hand.turn(e)}
          @lostpointercapture=${this.hand.end} />
        </div>`
    }
    if (this.horizontal) return html`<input type="range" data-setting=${this.key}
      min=${min} max=${max} step=${step} .value=${liveValue(String(value))}
      aria-label=${label} aria-valuetext=${spokenLevel} @input=${input} @dblclick=${reset}
      @pointerdown=${press} @keydown=${inputDispatcher.focused(key)}
      @pointermove=${(e: PointerEvent) => this.hand.turn(e)} @lostpointercapture=${this.hand.end} />
      <precise-value .scene=${this.scene} .param=${this.key} .value=${value} .label=${label} .text=${text} .live=${live}></precise-value>`
    return html`
      <div class="track" style=${`--interval:${100 * (this.master ? 25 : 12) / (max - min)}%`}>
        <div class="marks" ?data-percent=${this.master} aria-hidden="true">
          ${guard([this.master, min, max], () => (this.master ? volumeMarks : decibelMarks).map(db => html`<span
            class=${!this.master && db === 0 ? 'unity' : ''}
            style=${`top:${100 * (max - db) / (max - min)}%`}
          >${db === -60 ? '−∞' : db}</span>`))}
        </div>
        <input
          type="range" data-setting=${this.destination === 'stream' ? nothing : this.key} min=${min} max=${max} step=${step} .value=${liveValue(String(value))}
          aria-label=${label} aria-orientation="vertical" aria-valuetext=${spokenLevel}
          aria-description=${this.destination === 'stream' ? 'Volume for viewers. Double-click to reset.'
            : this.master ? 'Master volume for playback and recording. Double-click to reset.' : this.returnId ? 'Set the wet return level. Double-click for −9 dB. Home silences the return.'
            : this.wet ? 'Set the wet return level. Double-click for 0 dB. Home silences the return.'
            : 'Set the direct sound. Double-click for 0 dB. Home turns it off and leaves both sends unchanged.'}
          @input=${input} @dblclick=${reset} @pointerdown=${press} @keydown=${inputDispatcher.focused(key)}
      @pointermove=${(e: PointerEvent) => this.hand.turn(e)} @lostpointercapture=${this.hand.end} />
      </div>
      <precise-value .scene=${this.scene} .param=${this.key} .value=${value} .label=${label} .text=${text} .live=${live}></precise-value>`
  }
}
customElements.define('audio-fader', AudioFader)
