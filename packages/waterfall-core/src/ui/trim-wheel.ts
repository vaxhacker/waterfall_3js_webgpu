import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing, type PropertyValues } from 'lit'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { emit } from '@waterfallsim/studio/ui/events'
import { oneWay, PressDrag, snap, wheelStep } from '@waterfallsim/studio/ui/press-drag'
import styles from './styles/trim-wheel.css'

/** A knurled thumbwheel for one value. Roll it sideways or turn the mouse
 * wheel. A press without movement asks for the exact value. Inside is a
 * native range, so it is also a slider for the keyboard.
 *
 * Colors come from --wheel-mark and --wheel-ink.
 * @fires adjust with the new value
 * @fires press */
export class TrimWheel extends ScenePart {
  static override styles = styles
  static override properties = {
    label: {}, value: { type: Number }, min: { type: Number }, max: { type: Number }, step: { type: Number }, text: {}, hint: {},
    low: {}, high: {}, param: {},
  }
  declare param?: Parameter
  declare label: string
  declare value: number
  declare min: number
  declare max: number
  declare step: number
  declare text: string
  declare hint: string
  /** Names for the two ends, for a value that runs between opposites. */
  declare low: string
  declare high: string
  private readonly gesture = new PressDrag()

  constructor() {
    super()
    this.label = this.text = this.hint = this.low = this.high = ''
    this.value = this.min = 0
    this.max = 1
    this.step = .01
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    // The strip reuses one wheel for every trim, including trims with
    // identical ranges. A captured press belongs to the original setting.
    if (this.hasUpdated && (changed.has('param') || changed.has('min') || changed.has('max') || changed.has('step'))) {
      this.gestures.retire()
      this.hands.endAll()
    }
  }
  private set(value: number) {
    const next = snap(value, this.min, this.max, this.step)
    if (next === this.value) return
    if (this.param) this.hands.move(this.param, next)
    emit(this, 'adjust', next)
  }
  private readonly start = (event: PointerEvent) => {
    if (this.gesture.active || event.button || event.ctrlKey || !event.isPrimary) return
    const width = (event.currentTarget as HTMLElement).getBoundingClientRect().width
    const { param, value: from } = this, travel = oneWay()
    if (!width || (param && !this.hands.begin(event, param, from))) return
    this.toggleAttribute('data-pointer', true)
    this.gesture.start(event, {
      press: () => emit(this, 'press', undefined),
      move: (across, down) => this.set(from + travel(across, down) / width * (this.max - this.min)),
    })
    this.gestures.watch(event, () => {
      this.gesture.drop()
      if (param) this.hands.end(param)
    })
  }
  private readonly wheel = (event: WheelEvent) => {
    const step = wheelStep(event)
    if (!step) return
    event.preventDefault()
    this.set(this.value + step * this.step)
  }
  protected override render() {
    const turn = (this.value - this.min) / (this.max - this.min || 1)
    return html`<div class="drum" part="drum" style=${`--at:${turn}`} aria-hidden="true"><i></i></div>
      ${this.low || this.high ? html`<span class="ends" aria-hidden="true"><b>${this.low}</b><b>${this.high}</b></span>` : nothing}
      <input type="range" .min=${String(this.min)} .max=${String(this.max)} .step=${String(this.step)} .value=${String(this.value)}
        aria-label=${this.label} aria-valuetext=${this.text} aria-description=${this.hint || nothing} data-tip=${this.hint || nothing}
        @input=${(e: Event) => this.set((e.currentTarget as HTMLInputElement).valueAsNumber)}
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
          this.removeAttribute('data-pointer')
          if (this.param) this.hands.begin(e, this.param, this.value)
          if (e.key === 'Enter' && !e.repeat) emit(this, 'press', undefined)
        })}
        @wheel=${this.wheel} @touchstart=${(e: TouchEvent) => e.preventDefault()} @pointerdown=${this.start} @pointermove=${this.gesture.move} @pointerup=${this.gesture.end}
        @pointercancel=${this.gesture.cancel} @lostpointercapture=${this.gesture.cancel} />`
  }
}
customElements.define('trim-wheel', TrimWheel)
