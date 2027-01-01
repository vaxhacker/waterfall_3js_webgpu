import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, svg } from 'lit'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import { emit } from '@waterfallsim/studio/ui/events'
import { bubbleRadius, cellAt, driftReach, foamNote, hasBubbles, lifeAt, raftHeight, raftLength, slice, stopped } from '@waterfallsim/studio/ui/foam-settings'
import { FoamClock } from '@waterfallsim/studio/ui/foam-clock'
import { foamPrint, watchFoamPrint } from '@waterfallsim/studio/ui/foam-slice'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import { snap } from '@waterfallsim/studio/ui/press-drag'
import '@waterfallsim/studio/ui/reference/drag-handle'
import focus from './styles/focus.css'
import styles from './styles/foam-raft.css'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

type Handle = 'foam' | 'foamLife' | 'foamDrift' | 'foamCell'
type Point = readonly [x: number, y: number]
interface Grip {
  name: string
  hint: string
  /** The value in picture units, where the pointer moves evenly. */
  to: (value: number) => number
  from: (place: number) => number
  at: (place: number) => Point
  along: Point
  /** Where its name stands, in pixels from the grip. */
  tag: Point
}
const { water, from: foot, width, height } = slice
// The sample bubble stands apart at twice the size of those in the raft.
const bubble = [490, 64] as const, twice = 2, slant = Math.SQRT1_2
/** Each grip follows its own setting and no other. */
const grips: Record<Handle, Grip> = {
  foam: {
    name: 'Amount', hint: 'Pull up for more foam.', to: raftHeight, from: (up) => up / raftHeight(1),
    at: (up) => [96, water - up], along: [0, -1], tag: [16, -14],
  },
  foamLife: {
    name: 'Lifetime', hint: 'Pull the end of the raft to make foam last longer.', to: raftLength, from: lifeAt,
    at: (long) => [foot + long, water], along: [1, 0], tag: [-30, 24],
  },
  foamDrift: {
    name: 'Drift', hint: 'Pull right to carry foam away faster.', to: driftReach, from: (reach) => (reach - driftReach(0)) / 50,
    at: (reach) => [110 + reach, 303], along: [1, 0], tag: [18, 0],
  },
  foamCell: {
    name: 'Bubble size', hint: 'Pull the rim to blow the bubble up.', to: (cell) => twice * bubbleRadius(cell), from: (r) => cellAt(r / twice),
    at: (r) => [bubble[0] - r * slant, bubble[1] + r * slant], along: [-slant, slant], tag: [0, 0],
  },
}
const handles = Object.keys(grips) as Handle[]

/** What is slotted in stands behind the grips.
 *
 * A slice through a raft of foam, printed flat. Fresh bubbles come in at the
 * falls on the left, then drift, drain and pop toward the right. The picture
 * follows the live values. The grips stand at the set ones.
 *
 * @fires tune the setting being pulled
 */
export class FoamRaft extends LitElement {
  static override properties = {
    settings: { attribute: false }, live: { attribute: false }, running: { type: Boolean }, readTime: { attribute: false },
    preview: { type: Boolean },
  }
  static override styles = [focus, styles]
  declare settings: Settings
  declare live?: Settings
  declare running?: boolean
  declare readTime?: () => number
  declare preview?: boolean
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly clock = new FoamClock()
  private drawable = true
  private unwatch: (() => void) | undefined
  private last: number | undefined
  private soon = 0
  // The meter asks after every update and whenever the picture comes into
  // view. That is the one drawing each of them gets.
  private readonly meter = new VisibleMeter(this, 40, () => {
    if (this.hasUpdated) this.paint()
    return !!this.running && !this.still.matches
  }, () => this.paint())
  private readonly restart = () => this.requestUpdate()

  override connectedCallback() {
    super.connectedCallback()
    this.still.addEventListener('change', this.restart)
    this.unwatch = watchFoamPrint(this.restart)
    this.restart()
  }
  override disconnectedCallback() {
    this.still.removeEventListener('change', this.restart)
    this.unwatch?.()
    clearTimeout(this.soon)
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
    if (stopped(this.shown)) this.clock.made = 0
    this.paint()
  }
  private get shown() { return this.live ?? this.settings }
  /** Move with the scene. A jump in its clock moves nothing. */
  private advance(s: Settings) {
    const now = this.readTime?.() ?? 0, step = now - (this.last ?? now), { clock } = this
    this.last = now
    if (this.still.matches) clock.made = stopped(s) ? 0 : 1
    else if (step > 0 && step <= .5) clock.advance(step, s)
  }
  private paint() {
    const s = this.shown
    if (!s || !this.meter.shown) return
    this.advance(s)
    const canvas = this.renderRoot.querySelector('canvas'), print = foamPrint()
    if (!!print !== this.drawable) this.requestUpdate()
    const wide = Math.round(this.clientWidth * Math.min(2, Math.max(1, devicePixelRatio))), tall = Math.round(wide * height / width)
    if (!wide || !print || !canvas) return
    if (!print.ready) {
      clearTimeout(this.soon)
      this.soon = window.setTimeout(() => this.paint(), 40)
      return
    }
    if (canvas.width !== wide || canvas.height !== tall) {
      canvas.width = wide
      canvas.height = tall
    }
    canvas.getContext('2d')?.drawImage(print.paint(wide, tall, s, this.clock), 0, 0)
  }

  private set(key: Handle, place: number) {
    const [, min, max, step] = controls[key], value = snap(grips[key].from(place), min, max, step)
    if (value !== this.settings[key]) emit(this, 'tune', { [key]: value })
  }
  private grip(key: Handle) {
    const { to, at, along, name, hint, tag } = grips[key], [, min, max, step] = controls[key]
    const place = to(this.settings[key]), now = to((this.live ?? this.settings)[key]), [x, y] = at(place)
    const [tx, ty] = key === 'foamCell' ? [bubble[0], bubble[1] + to(max) + 13] : [x, y]
    const percent = (px: number, py: number) => `left:${(100 * px / width).toFixed(2)}%;top:${(100 * py / height).toFixed(2)}%`
    const moved = Math.abs(now - place) > .5, [lx, ly] = at(now)
    return html`${moved ? html`<i class="now" style=${percent(lx, ly)}></i>` : nothing}
      <span class="tag" data-key=${key} style=${`${percent(tx, ty)};margin:${tag[1]}px 0 0 ${tag[0]}px`} aria-hidden="true">${name} <b>${displayValue(key, this.settings[key])}</b></span>
      <drag-handle .label=${`${controls[key][0]} on the picture`} .hint=${`${hint} ${advice[key] ?? ''}`} .width=${width} .height=${height}
        .value=${place} .min=${to(min)} .max=${to(max)} .step=${.1} .text=${displayValue(key, this.settings[key])} .at=${[x, y]} .along=${along}
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.nudge(e, key, step))}
        @adjust=${(e: CustomEvent<number>) => {
          e.stopPropagation()
          this.set(key, e.detail)
        }}></drag-handle>`
  }
  /** One arrow key is one step of the value, wherever the grip stands. */
  private nudge(event: KeyboardEvent, key: Handle, step: number) {
    const way = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key]
    if (!way || event.ctrlKey || event.metaKey || event.altKey) return
    event.preventDefault()
    event.stopPropagation()
    const [, min, max] = controls[key], by = Math.max(step, (max - min) / 100)
    emit(this, 'tune', { [key]: snap(this.settings[key] + way * (event.shiftKey ? step : by), min, max, step) })
  }
  protected override render() {
    const { settings: s, preview } = this
    if (!s) return
    this.drawable = !!foamPrint()
    if (!this.drawable) return html`<slot></slot>
      <p class="missing" role="status">This browser cannot draw the foam.${preview ? nothing : ' Every slider below still works.'}</p>`
    const r = twice * bubbleRadius(s.foamCell), reach = driftReach(s.foamDrift), note = foamNote(this.shown), bubbles = hasBubbles(this.shown)
    return html`<canvas role="img" aria-label=${`A slice through the foam. ${note || 'Fresh bubbles on the left drift right, drain and pop.'}`}></canvas>
      <svg viewBox=${`0 0 ${width} ${height}`} aria-hidden="true">
        ${bubbles ? svg`<g class="bubble"><circle cx=${bubble[0]} cy=${bubble[1]} r=${r}/><path d=${`M${bubble[0] - r * .55} ${bubble[1] - r * .1}q${r * .08}${-r * .42} ${r * .5}${-r * .46}`}/></g>` : nothing}
        <path class="arrow" d=${`M110 303H${110 + reach}`}/></svg><slot></slot>
      ${preview ? nothing : handles.map(key => key === 'foamCell' && !bubbles ? nothing : this.grip(key))}
      ${note ? html`<p role="status">${note}</p>` : nothing}`
  }
}
customElements.define('foam-raft', FoamRaft)
