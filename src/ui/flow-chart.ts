import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { html, LitElement, nothing, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { CascadeTransit } from '@waterfallsim/studio/scene/cascade'
import { fallsHalf } from '@waterfallsim/studio/scene/pool-flow'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { chartLand, scaleMarks, type Shore } from '@waterfallsim/studio/ui/chart-land'
import { emit } from '@waterfallsim/studio/ui/events'
import type { Box, PoolView } from '@waterfallsim/studio/ui/flow-lines'
import '@waterfallsim/studio/ui/flow-water'
import { nearer, poolView } from '@waterfallsim/studio/ui/flow-view'
import { startSpeed } from '@waterfallsim/studio/ui/hydro-settings'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import { snap } from '@waterfallsim/studio/ui/press-drag'
import '@waterfallsim/studio/ui/stream-arrow'
import type { DialPart, DialPull } from '@waterfallsim/studio/ui/whirl-dial'
import '@waterfallsim/studio/ui/whirl-dial'
import styles from './styles/flow-chart.css'

const fit = (key: Parameter, value: number) => snap(value, controls[key][1], controls[key][2], controls[key][3])
const handleKeys = { current: 'current', ring: 'whirlRadius', spin: 'whirlSpeed', pull: 'whirlDraw' } as const
type Handle = DialPart | 'current'
const calm = matchMedia('(prefers-reduced-motion: reduce)')

/** A chart of the pool: the moving water with its current and whirlpool, the
 * coast around it, and marks to take hold of. It shows an example pool of its
 * own with the settings of the scene, never the scene.
 * @fires tune with the settings a hand changed */
export class FlowChart extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, live: { attribute: false }, running: { type: Boolean }, readTransit: { attribute: false },
    whirling: { type: Boolean }, streaming: { type: Boolean }, box: { state: true }, view: { state: true }, over: { reflect: true },
  }
  /** What was set, and what automation makes of it now. */
  declare settings: Settings
  declare live?: Settings | undefined
  declare running: boolean
  declare readTransit?: (() => CascadeTransit) | undefined
  /** There is a whirlpool, and a stream, that a hand can take. */
  declare whirling: boolean
  declare streaming: boolean
  private shore: Shore = { side: 'right', wide: 30 }
  declare private box: Box | undefined
  declare private view: PoolView | undefined
  declare private over: Handle | undefined
  /** Keep the handle and its starting view through a change of direction. */
  private held: { from: Settings, shown: Settings, view: PoolView, handle: Handle } | undefined
  private frame = 0
  private last = 0

  constructor() {
    super()
    observeSize(this, ([entry]) => {
      const { width, height } = entry!.contentRect
      if (width < 1 || height < 1) return
      // Measure the layout selected by the container query.
      const below = getComputedStyle(this).getPropertyValue('--chart-shore').trim() === 'bottom'
      this.shore = below ? { side: 'bottom', wide: 16 } : { side: 'right', wide: 30 }
      this.box = { width, height }
      this.view = undefined
    })
    this.running = this.whirling = this.streaming = false
  }
  override disconnectedCallback() {
    cancelAnimationFrame(this.frame)
    this.frame = 0
    super.disconnectedCallback()
  }
  /** The part of the picture that is water. */
  private get water(): Box {
    const { width, height } = this.box!, { side, wide } = this.shore
    return side === 'right' ? { width: width - wide, height } : { width, height: height - wide }
  }
  /** Keep the same view and shore when only the readout changes. New objects
   * tell flow-water to repaint, even on a paused or reduced-motion chart. */
  private get wanted() {
    const next = poolView(this.water, this.live ?? this.settings), { view } = this
    return view && view.left === next.left && view.top === next.top && view.scale === next.scale ? view : next
  }

  protected override willUpdate() {
    if (!this.streaming || (!this.whirling && this.over !== 'current' && !this.held)) this.over = undefined
    if (!this.box || !this.settings) return
    if (!this.view || calm.matches && !this.held) this.view = this.wanted
  }
  protected override updated() {
    // The chart holds still under a hand and follows once it lets go.
    if (!this.view || this.held || this.frame || this.view === this.wanted) return
    this.last = performance.now()
    this.frame = requestAnimationFrame(this.follow)
  }
  private readonly follow = (now: number) => {
    this.frame = 0
    if (!this.view || !this.box || this.held) return
    this.view = nearer(this.view, this.wanted, Math.max(.004, Math.min(.05, (now - this.last) / 1000)))
  }

  private change(patch: Partial<Settings>) {
    const changed = Object.entries(patch).filter(([key, value]) => this.settings[key as Parameter] !== value)
    if (changed.length) emit(this, 'tune', Object.fromEntries(changed))
  }
  /** Another scene ends a pull. Its values don't belong there. */
  drop() {
    this.over = undefined
    if (this.held) this.hold(undefined)
  }
  private hold(handle: Handle | undefined) {
    this.held = handle && this.view ? { from: this.settings, shown: this.live ?? this.settings, view: this.view, handle } : undefined
    this.requestUpdate()
  }
  private readonly dial = ({ detail: { part, across, down, value } }: CustomEvent<DialPull>) => {
    const { held } = this
    if (!held) return
    const { view: { scale } } = held
    if (part === 'place') this.change(this.inWater(held.from.whirlX + across / scale, held.from.whirlZ + down / scale))
    else this.pull(handleKeys[part], part === 'ring' ? value / scale : value)
  }
  /** The handle stands where automation has it. The hand moves what was set by as much. */
  private pull(key: 'whirlRadius' | 'whirlDraw' | 'whirlSpeed' | 'current', value: number) {
    if (this.held) this.change({ [key]: fit(key, this.held.from[key] + value - this.held.shown[key]) })
  }
  /** The nearest place in the picture. */
  private inWater(x: number, z: number) {
    const { left, top, scale } = this.view!, { width, height } = this.water, edge = 14 / scale
    const within = (value: number, low: number, long: number) => Math.min(low + long / scale - edge, Math.max(low + edge, value))
    return { whirlX: fit('whirlX', within(x, left, width)), whirlZ: fit('whirlZ', within(z, top, height)) }
  }
  private readonly tap = ({ clientX, clientY }: MouseEvent) => {
    const { left, top } = this.getBoundingClientRect(), { view } = this
    if (!view || !this.streaming) return
    const place = this.inWater(view.left + (clientX - left) / view.scale, view.top + (clientY - top) / view.scale)
    this.change(this.whirling ? place : { ...place, whirlSpeed: startSpeed })
  }

  /** One reading clear of the handles, even when two arrows meet. */
  private reading(s: Settings) {
    const handle = this.held?.handle ?? this.over
    if (!this.streaming || !handle) return nothing
    const text = (key: Parameter) => displayValue(key, Number(s[key].toFixed(2)))
    const key = handle === 'place' ? undefined : handleKeys[handle]
    return html`<div class="reading" aria-hidden="true">${key
      ? html`${controls[key][0]} <b>${text(key)}</b>`
      : html`X <b>${text('whirlX')}</b> Z <b>${text('whirlZ')}</b>`}</div>`
  }

  private scales({ left, top, scale }: PoolView, { width, height }: Box, s: Settings) {
    const below = this.shore.side === 'bottom'
    const across = scaleMarks(left, width, scale), down = scaleMarks(top, height, scale), dash = `${scale.toFixed(2)} ${scale.toFixed(2)}`
    const offset = (start: number) => ((start % 2 + 2) % 2 * scale).toFixed(1), x = (s.whirlX - left) * scale, z = (s.whirlZ - top) * scale
    // The mark of the whirlpool takes the place of a number.
    const free = (at: number, mark: number) => !this.whirling || Math.abs(at - mark) > 13
    return svg`<g class="scale">
      <path class="strip" d=${`M3.5 0V${height}`}/><path class="metres" stroke-dasharray=${dash} stroke-dashoffset=${offset(top)} d=${`M3.5 0V${height}`}/>
      ${down.filter((n) => free((n - top) * scale, z)).map((n) => svg`<text x="12" y=${((n - top) * scale + 4).toFixed(1)}>${n}</text>`)}
      ${below ? nothing : svg`<path class="strip" d=${`M7 ${height - 3.5}H${width}`}/>
        <path class="metres" stroke-dasharray=${dash} stroke-dashoffset=${offset(left)} d=${`M0 ${height - 3.5}H${width}`}/>
        ${across.filter((n) => free((n - left) * scale, x)).map((n) => svg`<text x=${((n - left) * scale).toFixed(1)} y=${height - 12} text-anchor="middle">${n}</text>`)}`}
      ${this.whirling ? svg`<path class="here" d=${`M8 ${z.toFixed(1)}l9 -5v10z${below ? '' : `M${x.toFixed(1)} ${(height - 8).toFixed(1)}l-5 -9h10z`}`}/>` : nothing}</g>`
  }
  protected override render() {
    const { settings, box, view, shore } = this, s = this.live ?? settings
    if (!settings || !box || !view) return html`<div class="water"></div>`
    const { water } = this, half = fallsHalf(s)(0), x = (s.whirlX - view.left) * view.scale, z = (s.whirlZ - view.top) * view.scale, mirrored = x < water.width * .4
    const small = water.width < 530
    return html`<flow-water .settings=${s} .view=${view} .shore=${shore} .running=${this.streaming && this.running} .readTransit=${this.readTransit}></flow-water>
      <div class="water" ?data-open=${this.streaming} @click=${this.tap}></div>
      <svg class="land" aria-hidden="true">${guard([box, view, shore, half], () => {
        const { land, strokes } = chartLand(box, view, shore, half)
        return svg`<defs><path id="land" d=${land}/></defs>
          ${['shoal', 'tide', 'edge', 'ground'].map((name) => svg`<use class=${name} href="#land"/>`)}<path class="strokes" d=${strokes}/>`
      })}${this.scales(view, water, s)}</svg>
      ${this.streaming ? html`<stream-arrow style="left:${small ? 40 : 62}px;top:${(water.height * (small ? .25 : .42)).toFixed(0)}px"
        .value=${s.current} most=${controls.current[2]} .room=${Math.min(120, water.height * (small ? .15 : .19))}
        @pointerenter=${() => { this.over = 'current' }} @pointerleave=${() => { this.over = undefined }}
        @stream-held=${(event: CustomEvent<boolean>) => this.hold(event.detail ? 'current' : undefined)}
        @stream=${(event: CustomEvent<number>) => this.pull('current', event.detail)}></stream-arrow>` : nothing}
      ${this.whirling || (this.held && this.held.handle !== 'current') ? html`<whirl-dial style="left:${x.toFixed(1)}px;top:${z.toFixed(1)}px" .ring=${s.whirlRadius * view.scale} .speed=${s.whirlSpeed} .pull=${s.whirlDraw}
        ?mirrored=${mirrored} .room=${mirrored ? water.width - x : x}
        @dial-over=${(event: CustomEvent<DialPart>) => { this.over = event.detail }} @pointerleave=${() => { this.over = undefined }}
        @dial-held=${(event: CustomEvent<DialPart | undefined>) => this.hold(event.detail)} @dial=${this.dial}></whirl-dial>`
        : html`<div class="spot" style=${this.streaming ? `left:${x.toFixed(1)}px;top:${z.toFixed(1)}px` : nothing}><slot name="start"></slot></div>`}
      ${this.reading(s)}`
  }
}
customElements.define('flow-chart', FlowChart)
