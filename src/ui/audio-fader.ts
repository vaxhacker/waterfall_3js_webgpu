import { LitElement, html } from 'lit'
import { emit } from './fields'
import { mixKey, mixerControls, type Strip } from '../sim/mixer'
import { foundation } from './foundation'
import style from './styles/audio-fader.css'

type FaderMode = 'Dry' | 'Pan' | 'Room'

function format(value: number, mode: FaderMode) {
  if (mode === 'Pan') {
    const distance = Math.round(Math.abs(value))
    return distance ? (value < 0 ? 'L ' : 'R ') + distance : 'C'
  }
  return value <= -60 ? '−∞' : (value > 0 ? '+' : '') + value.toFixed(1)
}

type Grab = { pointer: number; x: number; y: number; value: number }

/** Keyboard controls use the native input. The two rotary controls also
 * accept relative drags so the first click never jumps to a new value. */
export class AudioFader extends LitElement {
  static override styles = [...foundation, style]
  static override properties = {
    strip: { attribute: false },
    mode: { reflect: true },
    value: { type: Number },
  }
  declare strip: Strip
  declare mode: FaderMode
  declare value: number
  private grab: Grab | undefined

  private tune(value: number) {
    emit(this, 'tune', { [mixKey(this.strip.id, this.mode)]: value })
  }
  private start(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return
    event.preventDefault()
    const target = event.currentTarget as HTMLInputElement
    target.focus({ preventScroll: true })
    target.setPointerCapture(event.pointerId)
    this.grab = { pointer: event.pointerId, x: event.clientX, y: event.clientY, value: this.value }
  }
  private drag(event: PointerEvent) {
    const grab = this.grab
    if (!grab || event.pointerId !== grab.pointer) return
    const [, min, max, step] = mixerControls[mixKey(this.strip.id, this.mode)]
    const delta = (event.clientX - grab.x - event.clientY + grab.y) / (event.shiftKey ? 880 : 130)
    const tick = Math.round((grab.value + delta * (max - min)) / step)
    this.tune(Math.min(max, Math.max(min, Number((tick * step).toFixed(1)))))
  }
  protected override render() {
    const mode = this.mode
    const [label, min, max, step, unit] = mixerControls[mixKey(this.strip.id, mode)]
    const text = format(this.value, mode)
    const decibels = this.value <= -60 ? 'Off' : text + ' ' + unit
    const input = (e: Event) => this.tune((e.currentTarget as HTMLInputElement).valueAsNumber)
    if (mode !== 'Dry') {
      const pan = mode === 'Pan'
      const tip =
        (pan ? 'Move the channel left or right.' : 'Set reverb independently of the dry fader.') +
        ' Drag up or right. Hold Shift for fine changes. Double-click to reset.'
      const spoken =
        this.value === 0
          ? 'Center'
          : Math.round(Math.abs(this.value)) + '% ' + (this.value < 0 ? 'left' : 'right')
      const turn = (270 * (this.value - min)) / (max - min)
      return html`<label class="rotary" data-tip=${tip} style=${'--turn:' + turn + 'deg'}>
        <span class="dial"></span>
        <span class="caption">${pan ? 'Pan' : 'Send'}</span><span class="number">${text}</span>
        <input type="range" min=${min} max=${max} step=${step} .value=${String(this.value)}
          aria-label=${label} aria-valuetext=${pan ? spoken : decibels} aria-description=${tip}
          @input=${input} @dblclick=${() => this.tune(0)}
          @pointerdown=${this.start} @pointermove=${this.drag}
          @lostpointercapture=${() => {
            this.grab = undefined
          }} />
        </label>`
    }
    return html`
      <div class="track" style=${'--zero:' + (100 * max) / (max - min) + '%'}>
        <input
          type="range" min=${min} max=${max} step=${step} .value=${String(this.value)}
          aria-label=${label} aria-orientation="vertical" aria-valuetext=${decibels}
          aria-description="Set the direct sound. Double-click for 0 dB. Home turns it off and leaves the room send unchanged."
          @input=${input} @dblclick=${() => this.tune(0)} />
      </div>
      <span aria-hidden="true">${text}</span>`
  }
}
customElements.define('audio-fader', AudioFader)
