import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { defaults, type Parameter } from '@waterfallsim/studio/scene/settings'
import { DialGesture } from '@waterfallsim/studio/ui/dial-gesture'
import { emit } from '@waterfallsim/studio/ui/events'
import { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'
import styles from './styles/beat-dial.css'

// The label at each stop is short enough to sit around the knob. Keep
// the full name for assistive technology and the panel's help bubble.
function mark(name: string) {
  return name.replace(/ (triplet|T)$/, 'T').replace(/^Dotted (.*)$/, '$1·')
    .replace(/ dotted$/, '·').replace(/ bars?$/, 'b').replace('In ms', 'ms')
}

const label = (name: string) => name.replace(/ T$/, ' triplet')
const duration = (ms: number) => ms >= 10000 ? `${+(ms / 1000).toFixed(2)} s` : `${Math.round(ms)} ms`

/** Every integer remains playable, including the less usual counts
 * between the printed note divisions on Return A. */
export const thirtySeconds = Array.from({ length: 17 }, (_, n) => {
  if (!n) return '0'
  let beats = n, base = 32
  while (!(beats % 2)) { beats /= 2; base /= 2 }
  return `${beats}/${base}`
})

/** An indexed rotary control. The range owns the gesture, the legends
 * provide direct entry, and a separate dot indicates a modulated value. */
class BeatDial extends LitElement {
  static override styles = styles
  static override properties = {
    scene: { attribute: false }, param: {}, label: {}, names: { attribute: false },
    value: { type: Number }, live: { type: Number }, ms: { type: Number }, hint: {}, idle: {},
  }
  declare scene?: object
  declare param?: Parameter
  declare label: string
  declare names: readonly string[]
  declare value: number
  declare live?: number
  declare ms?: number
  declare hint?: string
  declare idle?: string
  private readonly gestures = new SceneGesture(this)
  private readonly hand = new DialGesture(this, this.gestures, () => this.param)

  protected override willUpdate(changes: PropertyValues<this>) {
    if (!changes.has('param') && changes.has('scene') && this.scene && this.hand.follows(this.scene)) return
    if (changes.has('param') || changes.has('scene')) {
      this.gestures.retire()
      this.hand.reset()
    }
  }

  private set(index: number) {
    this.hand.move(index)
    if (this.param) emit(this, 'tune', { [this.param]: index })
    else emit(this, 'dial-input', index)
  }

  protected override render() {
    const key = this.param
    const max = this.names.length - 1
    const stop = (v: number) => Math.max(0, Math.min(max, Math.round(v)))
    const value = stop(this.hand.value ?? this.value)
    const live = this.hand.value === undefined && this.live !== undefined ? stop(this.live) : value
    const turning = value !== live
    const name = this.names[value] ?? ''
    const current = this.names[live] ?? name
    const time = this.ms === undefined ? '' : duration(this.ms)
    const reading = [label(name), turning ? `Live ${label(current)}` : '', time].filter(Boolean).join(' · ')
    const hint = [this.idle, this.hint, 'Click a division or drag the dial. T means triplet. A dot means dotted.'].filter(Boolean).join(' ')
    const angle = (i: number) => `--turn:${(i / max - .5) * (max === 2 ? 196 : 266)}deg`
    return html`<div class="instrument" ?data-idle=${!!this.idle}>
      <label for="dial" data-tip=${hint}>${this.label}</label>
      <div class="face">
        <div class="rotor" style=${angle(value)}>
          <input id="dial" type="range" min="0" max=${max} step="1" .value=${String(value)}
            aria-label=${this.label} aria-valuetext=${reading} aria-description=${hint} data-tip=${hint}
            data-setting=${key ?? nothing} data-entry
            @input=${(e: Event) => this.set((e.currentTarget as HTMLInputElement).valueAsNumber)}
            @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.hand.key(e, value))}
            @pointerdown=${(e: PointerEvent) => this.hand.press(e, value, value)}
            @pointermove=${(e: PointerEvent) => this.hand.turn(e)}
            @lostpointercapture=${this.hand.end}
            @wheel=${(e: WheelEvent) => this.hand.wheel(e)}
            @dblclick=${key ? () => this.set(defaults[key]) : nothing}>
        </div>
        <div class="stops">
          ${this.names.map((choice, i) => {
            const title = label(choice)
            if (max > 8 && i % 2 === 1)
              return html`<i style=${angle(i)} ?data-live=${i === live && turning} aria-hidden="true"></i>`
            return html`<button type="button" tabindex="-1" style=${angle(i)} data-tip=${title}
              aria-label=${`${this.label} · ${title}`} aria-pressed=${i === value}
              ?data-live=${i === live && turning} @click=${() => this.set(i)}><span>${mark(choice)}</span></button>`
          })}
        </div>
      </div>
      <div class="beat-value" part="readout" ?data-live=${turning}>${turning ? 'Live ' : ''}${mark(current)}${time ? ` · ${time}` : ''}</div>
    </div><slot></slot>`
  }
}
customElements.define('beat-dial', BeatDial)
