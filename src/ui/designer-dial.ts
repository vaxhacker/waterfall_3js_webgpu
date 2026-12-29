import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { html, type PropertyValues } from 'lit'
import { controls, defaults } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import { controlAvailable } from '@waterfallsim/studio/ui/concealed'
import type { DesignerDial as Dial } from '@waterfallsim/studio/ui/designer-programs'
import { emit } from '@waterfallsim/studio/ui/events'
import '@waterfallsim/studio/ui/precise-value'
import { RotaryDrag, rotaryDraft } from '@waterfallsim/studio/ui/rotary'
import styles from './styles/designer-dial.css'

export function dialText(key: Dial, value: number) {
  const [, , , step, unit] = controls[key]
  const digits = String(step).split('.')[1]?.length ?? 0
  const gap = unit && !['%', '×', '°'].includes(unit) ? ' ' : ''
  return value.toFixed(digits) + gap + unit
}

const shortcuts: Partial<Record<Dial, string>> = {
  fallDirection: 'Direction',
  reach: 'Projection',
  fallFocus: 'Waist height',
  fallSpread: 'Spread',
  fallBands: 'Ribbons',
  fallGap: 'Gap',
  fallGather: 'Gather',
  fallIrregularity: 'Unevenness',
  fallNotch: 'Notch',
  fallTrickle: 'Threads',
  fallTwist: 'Twist',
  fallSmoothing: 'Smoothing',
  fallFlutter: 'Flutter',
  pulse: 'Depth',
  laminar: 'Laminar',
  laminarRipple: 'Ripple',
  jetSpray: 'Spray',
  jetRelease: 'Release',
  jetSpeed: 'Speed',
  slideRun: 'Slope',
  slideRound: 'Rounding',
  slideGather: 'Gather',
}

/** Native range, keyboard and precision semantics. The needle is the
 * authored value and the illuminated arc follows the effective setting. */
export class DesignerDial extends ScenePart {
  static override styles = styles
  static override properties = {
    param: {},
    value: { type: Number },
    live: { type: Number },
    count: { type: Number },
    inactive: { reflect: true },
    mapped: { type: Boolean, reflect: true },
    selected: { type: Boolean, reflect: true },
  }
  declare param: Dial
  declare value: number
  declare live: number
  declare count: number
  declare inactive?: string
  declare selected: boolean
  declare mapped: boolean
  private readonly drag = new RotaryDrag()
  private start?: { id: number; key: Dial; axis: GestureAxis }

  protected override willUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('param')
    if (previous && previous !== this.param) {
      this.gestures.retire()
      this.hands.end(previous)
    }
  }
  private set(value: number) {
    if (this.inert) return
    if (this.start) value = this.start.axis.move(value, this.value)
    this.hands.move(this.param, value)
    if (value !== this.value) emit(this, 'tune', { [this.param]: value })
  }
  private finish(event?: Event) {
    if (!this.start || (event instanceof PointerEvent && this.start.id !== event.pointerId)) return
    if (event instanceof KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
    }
    const { axis, key } = this.start
    delete this.start
    this.drag.end()
    this.hands.end(key)
    if (key === this.param && (event?.type === 'pointercancel' || event?.type === 'keydown'))
      this.set(axis.cancel(this.value))
  }
  override disconnectedCallback() {
    this.finish()
    super.disconnectedCallback()
  }

  protected override render() {
    const key = this.param
    const [label, min, max, step] = controls[key]
    const base = this.value
    const angle = (value: number) => (272 * (value - min)) / (max - min)
    const text = key === 'fallBands' && !base ? `Auto · ${this.count}` : dialText(key, base)
    const display = this.live === base ? text : `${text} · Live ${dialText(key, this.live)}`
    const tip = [
      this.inactive,
      advice[key],
      'Drag up or right. Shift for fine control. Double-click to reset.',
    ]
      .filter(Boolean)
      .join(' ')
    const zero = angle(Math.max(min, 0))
    const amount = angle(this.live)
    return html`<label for="value" data-tip=${tip}>${shortcuts[key] ?? label}</label>
      <div class="dial" style=${`--needle:${angle(base) - 136}deg;--lo:${Math.min(amount, zero)}deg;--hi:${Math.max(amount, zero)}deg`}>
        <small aria-hidden="true">${min}</small><small aria-hidden="true">${max}</small>
        <span class="arc"></span><span class="knurl"><i></i></span>
        <input id="value" type="range" ?disabled=${this.inert} data-setting=${key} aria-label=${label}
          aria-valuetext=${display} aria-description=${tip} data-tip=${tip}
          min=${min} max=${max} step=${step} .value=${String(base)}
          @input=${(e: Event) => this.set((e.currentTarget as HTMLInputElement).valueAsNumber)}
          @pointerdown=${(e: PointerEvent) => {
            if (this.start || !e.isPrimary || !controlAvailable(e.currentTarget as HTMLInputElement) ||
                !this.hands.begin(e, key, base)) return e.preventDefault()
            this.gestures.watch(e, () => this.finish())
            const start = { id: e.pointerId, key, axis: new GestureAxis(base) }
            this.start = start
            const handoff = rotaryDraft(this, key)
            this.drag.start(e, base, handoff && (() => {
              const origin = handoff()
              if (origin === undefined || this.start !== start) return
              start.axis = new GestureAxis(origin)
              this.hands.move(key, origin)
              return origin
            }))
          }}
          @pointermove=${(e: PointerEvent) => this.drag.move(e)}
          @pointerup=${this.finish} @pointercancel=${this.finish} @lostpointercapture=${this.finish}
          @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
            this.hands.begin(e, key, base)
            this.finish(e)
          })} @blur=${this.finish}
          @dblclick=${() => this.set(defaults[key])}>
      </div>
      <precise-value .scene=${this.scene} .param=${key} .label=${label} .text=${text} .value=${base}></precise-value>`
  }
}
customElements.define('designer-dial', DesignerDial)
