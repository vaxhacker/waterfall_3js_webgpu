import { html, nothing, svg } from 'lit'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { bendThrough, envelopeLength, envelopeLevel, type EnvelopeShape } from '@waterfallsim/studio/scene/envelope-shape'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { PadControl } from '@waterfallsim/studio/ui/pad-control'
import { dialNumber, travel } from '@waterfallsim/studio/ui/setting-step'
import focus from './styles/focus.css'
import screens from './styles/lfo-scope.css'
import styles from './styles/envelope-pad.css'

/** The settings that hold an envelope, one for each part of its form. */
export type EnvelopeKeys = Readonly<Record<keyof EnvelopeShape, Parameter>>

const stages = ['delay', 'attack', 'decay', 'hold', 'release'] as const
type Stage = (typeof stages)[number]
/** The stages that slope, each with the bend of its slope. */
const bends = { attack: 'attackCurve', decay: 'decayCurve', release: 'releaseCurve' } as const
type Sloped = keyof typeof bends
const sloped = Object.keys(bends) as Sloped[]
const isSloped = (stage: Stage): stage is Sloped => Object.hasOwn(bends, stage)

/** A bent slope is drawn with this many straight pieces. */
const pieces = 24
/** A slope lower than this part of the graph is too flat to take hold of. */
const flattest = .02
/** Seconds between two marks. The first that gives eight marks or fewer is used. */
const marks = [.01, .02, .05, .1, .2, .5, 1, 2, 5, 10]
/** One press of an arrow key moves a dial this many of its own steps. */
const stride = 10

const shapeOf = (s: Settings, keys: EnvelopeKeys) =>
  Object.fromEntries(Object.entries(keys).map(([part, key]) => [part, s[key]])) as unknown as EnvelopeShape

/** When a stage begins and ends, and its level at both. */
function spanOf(e: EnvelopeShape, stage: Stage) {
  const levels = { delay: [0, 0], attack: [0, 1], decay: [1, e.sustain / 100], hold: [e.sustain / 100, e.sustain / 100], release: [e.sustain / 100, 0] } as const
  const before = stages.slice(0, stages.indexOf(stage)).reduce((sum, name) => sum + e[name], 0)
  const [from, to] = levels[stage]
  return { start: before, end: before + e[stage], from, to }
}

/** An envelope to shape by hand. The round handles end a stage and the square
 * ones bend its slope. Everything it draws comes from `keys`, so any device
 * that keeps an envelope in the settings can show its own. */
export class EnvelopePad extends PadControl {
  static override properties = {
    settings: { attribute: false },
    live: { attribute: false },
    keys: { attribute: false },
    power: { attribute: false },
    at: { attribute: false },
    label: {},
  }
  static override styles = [...super.styles, focus, screens, styles]
  declare settings: Settings
  /** The settings with everything that moves them, for the line that plays. */
  declare live?: Settings
  declare keys: EnvelopeKeys
  /** The switch of the envelope. Shaping it also turns it on. */
  declare power: keyof Settings
  /** Seconds into the envelope now. Without it nothing moves. */
  declare at?: number | undefined
  declare label: string
  /** Seconds across the graph. It only grows during a drag, so the graph does
   * not shrink away under the hand. */
  private seconds = 1

  protected get padSettings() { return this.settings }
  // Another envelope in the same pad must not inherit a drag.
  protected override get padMode() { return this.keys }

  protected override tune(patch: Partial<Record<Parameter, number>>) {
    emit(this, 'tune', this.settings[this.power] ? patch : { [this.power]: true, ...patch })
  }
  private gripOf(event: Event) {
    const { grip, bend } = (event.target as HTMLElement).dataset
    return { stage: grip as Stage, bend: bend !== undefined }
  }
  protected project(event: PointerEvent) {
    const { width, height } = this.renderRoot.querySelector('.plot')!.getBoundingClientRect()
    if (!width || !height) return () => undefined
    const { keys, settings } = this, { stage, bend } = this.gripOf(event)
    const shape = shapeOf(settings, keys)
    if (bend && isSloped(stage)) {
      const key = keys[bends[stage]], { start, end, from, to } = spanOf(shape, stage)
      // The handle sits at half of the time. Find the bend that puts the curve
      // under the pointer there.
      const level = envelopeLevel(shape, (start + end) / 2)
      return (e: PointerEvent) => ({
        [key]: e.clientY === event.clientY ? settings[key]
          : Math.round(bendThrough((level + (event.clientY - e.clientY) / height - from) / (to - from))),
      })
    }
    const key = keys[stage], across = this.seconds / width
    return (e: PointerEvent) => ({
      [key]: travel(key, settings[key], (e.clientX - event.clientX) * across),
      ...(this.leveled(stage) ? { [keys.sustain]: travel(keys.sustain, settings[keys.sustain], 100 * (event.clientY - e.clientY) / height) } : {}),
    })
  }
  /** Both ends of the flat part also set how high it is. */
  private leveled(stage: Stage) { return stage === 'decay' || stage === 'hold' }

  protected nudge(dx: number, dy: number, event: KeyboardEvent) {
    const { keys, settings } = this, { stage, bend } = this.gripOf(event)
    const step = (key: Parameter, by: number) => ({ [key]: travel(key, settings[key], by * stride * controls[key][3]) })
    if (bend && isSloped(stage)) {
      // Up bends the line up. That is a fast start for a rise and a slow one for a fall.
      const { from, to } = spanOf(shapeOf(settings, keys), stage)
      return step(keys[bends[stage]], dx || dy * Math.sign(to - from))
    }
    if (dx) return step(keys[stage], dx)
    return this.leveled(stage) ? step(keys.sustain, dy) : {}
  }

  private line(e: EnvelopeShape) {
    const points = ['0,100']
    for (const stage of stages) {
      const { start, end } = spanOf(e, stage), count = isSloped(stage) && e[bends[stage]] ? pieces : 1
      for (let i = 1; i <= count; i++) points.push(this.place(e, start + (end - start) * i / count))
    }
    return points.join(' ')
  }
  private place(e: EnvelopeShape, seconds: number) {
    return (100 * seconds / this.seconds).toFixed(2) + ',' + (100 - 100 * envelopeLevel(e, seconds)).toFixed(2)
  }
  private handle(e: EnvelopeShape, stage: Stage, bend: boolean) {
    const { start, end, from, to } = spanOf(e, stage)
    if (bend && Math.abs(to - from) < flattest) return nothing
    const key = this.keys[bend && isSloped(stage) ? bends[stage] : stage]
    const [name, , , , unit] = controls[key]
    const [x, y] = this.place(e, bend ? (start + end) / 2 : end).split(',')
    return html`<button type="button" data-grip=${stage} ?data-bend=${bend} style=${`left:${x}%;top:${y}%`}
      aria-label=${name + ' handle'} aria-description=${dialNumber(key, this.settings[key]) + ' ' + unit}
      data-tip=${name + ' · ' + dialNumber(key, this.settings[key]) + ' ' + unit}
      @pointerdown=${this.start} @pointermove=${this.move} @pointerup=${this.stop}
      @pointercancel=${this.stop} @lostpointercapture=${this.stop}
      @dblclick=${() => { if (bend) this.tune({ [key]: 0 }) }}
      @keydown=${inputDispatcher.focused((event: KeyboardEvent) => this.key(event))}></button>`
  }
  protected override render() {
    const shape = shapeOf(this.settings, this.keys), length = envelopeLength(shape)
    this.seconds = this.dragging ? Math.max(this.seconds, length) : length
    const live = this.live ? shapeOf(this.live, this.keys) : shape
    const moved = Object.values(this.keys).some(key => this.live && this.live[key] !== this.settings[key])
    const on = !!this.settings[this.power]
    const every = marks.find(seconds => this.seconds / seconds <= 8) ?? 10
    const ticks = Array.from({ length: Math.floor(this.seconds / every) }, (_, i) => (i + 1) * every)
    const line = this.line(shape)
    const level = this.at === undefined ? undefined : envelopeLevel(live, this.at)
    const [x, y] = this.at === undefined ? [] : this.place(live, this.at).split(',')
    return html`<div class="envelope-screen" role="group" aria-label=${this.label} ?data-off=${!on}>
      <div class="plot">
        ${svg`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          ${ticks.map(seconds => svg`<path class="mark" d=${`M${100 * seconds / this.seconds} 0V100`}/>`)}
          <polygon class="area" points=${line + ' 100,100'}/>
          <polyline class="shine" points=${line}/>
          <polyline class="trace" points=${line}/>
          ${moved ? svg`<polyline class="trace playing" points=${this.line(live)}/>` : nothing}
        </svg>`}
        ${ticks.map(seconds => html`<span class="second" aria-hidden="true" style=${`left:${100 * seconds / this.seconds}%`}>${Number(seconds.toFixed(2))} s</span>`)}
        ${level === undefined ? nothing : html`<i class="now" style=${`left:${x}%;top:${y}%`}></i>`}
        ${sloped.map(stage => this.handle(shape, stage, true))}
        ${stages.map(stage => this.handle(shape, stage, false))}
      </div>
      <span class="reading" aria-hidden="true">${length.toFixed(2)} s${on ? level === undefined ? '' : ' · ' + Math.round(100 * level) + '%' : ' · Off'}</span>
    </div>`
  }
}
customElements.define('envelope-pad', EnvelopePad)
