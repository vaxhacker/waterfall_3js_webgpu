import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, svg, type PropertyValues } from 'lit'
import { defaults, type Parameter } from '@waterfallsim/studio/scene/settings'
import type { BeatScale } from '@waterfallsim/studio/ui/beat-scale'
import { DialGesture } from '@waterfallsim/studio/ui/dial-gesture'
import { emit } from '@waterfallsim/studio/ui/events'
import { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'
import '@waterfallsim/studio/ui/precise-value'
import styles from './styles/beat-strip.css'

const duration = (ms: number) => ms >= 10000 ? `${+(ms / 1000).toFixed(2)} s` : `${Math.round(ms)} ms`

// The upper display shows evenly spaced hits against actual beats. A
// dotted rhythm repeats over three beats. The scrubber below simply
// gives every stop equal space, including the ones close together.
function pattern(interval: number) {
  if (!interval) return svg`<path class="free" d="M0 12H18C26 12 28 5 36 5S47 19 57 19S66 9 75 9S83 12 90 12H180"/>`
  const span = interval === .75 || interval === 1.5 ? 3 : Math.max(2, interval)
  const groups = span >= 4 ? span / 4 : span
  const width = 180 / groups
  const marks = span >= 4 ? 4 : 8
  const spacing = width / marks
  const period = 180 * interval / span
  return svg`
    ${Array.from({ length: groups }, (_, i) => svg`
      <rect class="cell" x=${i * width + 1} y="1" width=${width - 2} height="22" rx="2"/>
      <path class="ruler" d=${Array.from({ length: marks }, (_, j) =>
        `M${i * width + j * spacing + 3} 22v-${j ? 2 : 5}`).join('')}/>
    `)}
    <path class="line" d="M3 14H177"/>
    ${Array.from({ length: Math.ceil(span / interval) }, (_, i) => {
      const x = 3 + period * i
      const tail = Math.min(period * .82, 32)
      return svg`<path class="hit" d=${`M${x} 14v-10q${tail * .11} 10 ${tail} 10Z`}/>`
    })}
  `
}

/** A native range holds the authored value in scene units during a
 * gesture. The screen and the smaller marker follow the sounding time. */
class BeatStrip extends LitElement {
  static override styles = styles
  static override properties = {
    scene: { attribute: false }, param: {}, label: {}, scale: { attribute: false },
    value: { type: Number }, live: { type: Number }, ms: { type: Number }, hint: {}, idle: {},
  }
  declare scene?: object
  declare param?: Parameter
  declare label: string
  declare scale: BeatScale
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
    else emit(this, 'beat-input', index)
  }

  protected override render() {
    const key = this.param
    const { names, beats, position, stepsPerBeat } = this.scale
    const max = names.length - 1
    const stop = (v: number) => Math.max(0, Math.min(max, Math.round(stepsPerBeat ? v * stepsPerBeat - 1 : v)))
    const saved = (index: number) => stepsPerBeat ? (index + 1) / stepsPerBeat : index
    const choose = (i: number) => this.set(saved(position(i)))
    const value = stop(this.hand.value ?? this.value)
    const live = this.hand.value === undefined && this.live !== undefined ? stop(this.live) : value
    const at = position(value)
    const turning = value !== live
    const time = this.ms === undefined ? '' : duration(this.ms)
    const reading = [names[value], turning ? `Live ${names[live]}` : '', time].filter(Boolean).join(' · ')
    const interval = beats[live] ?? 0
    const guide = stepsPerBeat ? 'Four steps make one beat. Tap the name to enter a step count.'
      : interval >= 4 ? 'Each block shows a bar of four beats.'
      : interval ? 'Each block shows a beat, with eight ticks per beat.' : ''
    const hint = [this.idle, this.hint, 'Tap or slide right for longer gaps.', guide,
      key && 'Double-click the strip to reset.'].filter(Boolean).join(' ')
    const step = (delta: number) => {
      const next = at + delta
      const off = next < 0 || next > max
      const action = delta > 0 ? 'Longer' : 'Shorter'
      const tip = off ? action : `${action} · ${names[position(next)]}`
      return html`<button type="button" aria-label=${`${action} · ${this.label}`}
        aria-disabled=${off} data-tip=${tip} @click=${() => { if (!off) choose(next) }}>
        ${delta > 0 ? '+' : '−'}
      </button>`
    }
    return html`<div class="instrument" ?data-length=${!!stepsPerBeat} ?data-idle=${!!this.idle}>
      <label for="time" data-tip=${hint}>${this.label}</label>
      <div class="screen" ?data-live=${turning} data-tip=${reading}>
        <div class="reading" part="readout">${stepsPerBeat && key
            ? html`<precise-value .scene=${this.scene} .param=${key} .label=${`${this.label} · steps, 4 per beat`}
              .count=${stepsPerBeat} .value=${saved(value)} .text=${names[value]}
              .live=${turning ? names[live] : undefined}></precise-value>`
            : html`<strong>${turning ? 'Live ' : ''}${names[live]}</strong>`}
          <span>${turning && stepsPerBeat ? 'Live ' : ''}${time || 'Idle'}</span></div>
        ${stepsPerBeat ? nothing : svg`<svg viewBox="0 0 180 24" preserveAspectRatio="none" aria-hidden="true">${pattern(interval)}</svg>`}
      </div>
      <div class="adjust">
        ${step(-1)}
        <div class="strip" style=${`--count:${names.length}`}>
          <div class="stops" aria-hidden="true">
            ${stepsPerBeat ? html`<div class="track" style=${`--written:${100 * at / max}%;--live:${100 * live / max}%`}
              ?data-moving=${turning}></div>` : names.map((_, i) => html`<i style=${`--height:${5 + 12 * i / max}px`}
              ?data-set=${i === at} ?data-live=${turning && i === position(live)}></i>`)}
          </div>
          <input id="time" type="range" min="0" max=${max} step="1" .value=${String(at)}
            aria-label=${this.label} aria-valuetext=${reading} aria-description=${hint} data-tip=${hint}
            data-setting=${key ?? nothing} data-entry
            @input=${(e: Event) => choose((e.currentTarget as HTMLInputElement).valueAsNumber)}
            @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.hand.key(e, saved(value)))}
            @pointerdown=${(e: PointerEvent) => this.hand.press(e, saved(value))}
            @lostpointercapture=${this.hand.end}
            @wheel=${(e: WheelEvent) => this.hand.wheel(e)}
            @dblclick=${key ? () => this.set(defaults[key]) : nothing}>
        </div>
        ${step(1)}
      </div>
    </div><slot></slot>`
  }
}
customElements.define('beat-strip', BeatStrip)
