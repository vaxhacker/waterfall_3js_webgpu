import { LitElement, html } from 'lit'
import { emit } from './fields'
import { mixKey, type Strip } from '../sim/mixer'
import { auxKey, type TapeReturn } from '../sim/tape-design'
import { controls, defaults } from '../sim/settings'
import { RotaryDrag } from './rotary'
import { foundation } from './foundation'
import style from './styles/audio-fader.css'

type FaderMode = 'Dry' | 'Pan' | 'Room' | TapeReturn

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
    strip: { attribute: false },
    returnId: {},
    mode: { reflect: true },
    value: { type: Number },
  }
  declare strip?: Strip
  declare returnId?: TapeReturn
  declare mode: FaderMode
  declare value: number
  private readonly drag = new RotaryDrag()

  private get key() {
    if (this.returnId) {
      const field = this.mode === 'Pan' || this.mode === 'Room' ? this.mode : 'Level'
      return auxKey(this.returnId, field)
    }
    return mixKey(this.strip!.id, this.mode)
  }
  private tune(value: number) {
    emit(this, 'tune', { [this.key]: value })
  }
  protected override render() {
    const mode = this.mode
    const [label, min, max, step, unit] = controls[this.key]
    const reset = () => this.tune(defaults[this.key])
    const text = format(this.value, mode)
    const decibels = this.value <= -60 ? 'Off' : text + ' ' + unit
    const input = (e: Event) => this.tune(Number((e.currentTarget as HTMLInputElement).valueAsNumber.toFixed(1)))
    if (mode !== 'Dry') {
      const pan = mode === 'Pan'
      const caption = { Pan: 'Pan', Room: 'Room', TapeA: 'Tape A', TapeB: 'Tape B' }[mode]
      const tip = (pan ? 'Move the channel left or right.'
        : mode !== 'Room' ? 'Send to ' + caption + ' independently of dry gain.'
        : this.returnId ? 'Send this return to reverb after the fader.'
        : 'Set reverb independently of the dry fader.') +
        ' Drag up or right. Hold Shift for fine changes. Double-click to reset.'
      const spoken =
        this.value === 0
          ? 'Center'
          : Math.round(Math.abs(this.value)) + '% ' + (this.value < 0 ? 'left' : 'right')
      const turn = (270 * (this.value - min)) / (max - min)
      return html`<label class="rotary" data-tip=${tip} style=${'--turn:' + turn + 'deg'}>
        <span class="dial"></span>
        <span class="caption">${caption}</span><span class="number">${text}</span>
        <input type="range" min=${min} max=${max} step=${step} .value=${String(this.value)}
          aria-label=${label} aria-valuetext=${pan ? spoken : decibels} aria-description=${tip}
          @input=${input} @dblclick=${reset}
          @pointerdown=${(e: PointerEvent) => this.drag.start(e, this.value)}
          @pointermove=${(e: PointerEvent) => this.drag.move(e)}
          @lostpointercapture=${() => this.drag.end()} />
        </label>`
    }
    return html`
      <div class="track" style=${'--zero:' + (100 * max) / (max - min) + '%'}>
        <input
          type="range" min=${min} max=${max} step=${step} .value=${String(this.value)}
          aria-label=${label} aria-orientation="vertical" aria-valuetext=${decibels}
          aria-description=${this.returnId ? 'Set the tape return level. Double-click for −9 dB. Home silences the return and its room send.'
            : 'Set the direct sound. Double-click for 0 dB. Home turns it off and leaves all three sends unchanged.'}
          @input=${input} @dblclick=${reset} />
      </div>
      <span aria-hidden="true">${text}</span>`
  }
}
customElements.define('audio-fader', AudioFader)
