import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { CascadeTransit } from '@waterfallsim/studio/scene/cascade'
import { landedShare } from '@waterfallsim/studio/scene/boil-away'
import { type DebrisMark, forwardFeed, outletLift, releaseRate } from '@waterfallsim/studio/scene/debris'
import { debrisLimit } from '@waterfallsim/studio/scene/debris-design'
import { poolStage } from '@waterfallsim/studio/scene/ripples'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import type { PoolView } from '@waterfallsim/studio/ui/flow-lines'
import '@waterfallsim/studio/ui/flow-water'
import { arrowStep, PressDrag, snap } from '@waterfallsim/studio/ui/press-drag'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/debris-map.css'

type Outlet = 'A' | 'B'
const centre = 2.9

// One strip per contiguous run of dry cells. Cache against the current
// terrain and waterline so moving dots never need to resample the shore.
function banks(s: Settings, terrain: Terrain, view: PoolView, level: number) {
  const { left, top } = view
  const cells = 96
  let path = ''
  for (let row = 0; row < cells; row++) {
    const z = top + (row + .5) * 2 * (centre - top) / cells
    let start = -1
    for (let col = 0; col <= cells; col++) {
      const x = left - (col + .5) * 2 * left / cells
      if (col < cells && outletLift(s, terrain, x, z, level)) {
        if (start < 0) start = col
      } else if (start >= 0) {
        path += `M${start} ${row}h${col - start}v1H${start}Z`
        start = -1
      }
    }
  }
  return html`<svg class="banks" aria-hidden="true" viewBox="0 0 ${cells} ${cells}" preserveAspectRatio="none">
    <path d=${path}></path>
  </svg>`
}
const fit = (key: Parameter, value: number) => snap(value, controls[key][1], controls[key][2], controls[key][3])

/** Same metres and live discharge as Hydrodynamics. Keep a fixed view while
 * a hand moves a source. The dots read actual positions, including snags. */
export class DebrisMap extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, live: { attribute: false }, running: { type: Boolean },
    readDebris: { attribute: false }, readTerrain: { attribute: false }, readTime: { attribute: false }, readTransit: { attribute: false },
    scene: { attribute: false }, view: { state: true }, message: { state: true },
  }
  declare settings: Settings
  declare live?: Settings
  declare scene?: object
  declare running: boolean
  declare readTerrain?: () => Terrain | undefined
  declare readDebris?: () => DebrisMark[]
  declare readTime?: () => number
  declare readTransit?: () => CascadeTransit
  declare private view: PoolView
  declare private message: string
  private readonly drag = new PressDrag()
  private moved = false
  private readonly resize = new ResizeObserver(([entry]) => {
    const { width, height } = entry!.contentRect
    if (width < 60 || height < 60) return
    const scale = Math.min((width - 52) / 12, (height - 56) / 12.2)
    this.view = { left: -.5 * width / scale, top: centre - .5 * height / scale, scale }
  })

  constructor() {
    super()
    this.view = { left: -7, top: -4, scale: 24 }
    new VisibleMeter(this, 140, () => this.running && !!this.readDebris)
  }
  protected override firstUpdated() {
    this.resize.observe(this.renderRoot.querySelector('figure')!)
  }
  override connectedCallback() {
    super.connectedCallback()
    const chart = this.renderRoot.querySelector('figure')
    if (chart) this.resize.observe(chart)
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    this.drag.drop()
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('scene')) {
      this.drag.drop()
      this.message = ''
    }
  }
  private spot(x: number, z: number) {
    const { left, top, scale } = this.view
    return `left:${(x - left) * scale}px;top:${(z - top) * scale}px`
  }
  private handle(id: Outlet, live: Settings, count: number) {
    const kx = `debris${id}X` as const, kz = `debris${id}Z` as const
    const { settings: s, view: { scale }, drag } = this
    const active = s.debrisOutlet === 'A + B' || s.debrisOutlet === id
    const place = (dx: number, dz: number) => emit(this, 'tune', {
      [kx]: fit(kx, s[kx] + dx), [kz]: fit(kz, s[kz] + dz),
      debrisOutlet: id === 'B' || s.debrisOutlet === 'A + B' ? 'A + B' : 'A',
    })
    const pull = (e: PointerEvent) => {
      if (drag.active) return
      this.moved = false
      drag.start(e, {
        begin: () => { this.moved = true },
        move: (dx, dy) => place(dx / scale, dy / scale),
        undo: () => emit(this, 'tune', { [kx]: s[kx], [kz]: s[kz], debrisOutlet: s.debrisOutlet }),
      })
    }
    const key = (e: KeyboardEvent) => {
      if (drag.escape(e)) return
      const step = arrowStep(e)
      if (step) {
        e.stopPropagation()
        e.preventDefault()
        place(step[0] * .01, -step[1] * .01)
      }
    }
    return html`<button class="handle" style=${this.spot(live[kx], live[kz])} type="button"
      aria-label=${`Outlet ${id}, ${s[kx].toFixed(2)} m across, ${s[kz].toFixed(2)} m along`}
      aria-description=${`${count} nearby. Drag or use arrow keys to position. Shift and arrows move ten centimetres.`}
      aria-pressed=${active} @pointerdown=${pull} @pointermove=${drag.move} @pointerup=${drag.end}
      @lostpointercapture=${drag.cancel} @pointercancel=${drag.cancel} @keydown=${inputDispatcher.focused(key)}
      @click=${(e: MouseEvent) => { if (!active && (!e.detail || !this.moved)) place(0, 0) }}>${id}${count ? html`<span class="near">${count}</span>` : ''}</button>`
  }
  private act(action: 'release' | 'clear') {
    const before = this.readDebris?.().length
    emit(this, 'debris-action', action)
    const after = this.readDebris?.().length
    this.message = action === 'clear' ? 'Debris cleared.' :
      before === after ? 'No room. Let the spray settle or clear some pieces.' : 'One piece released.'
    this.requestUpdate()
  }
  protected override render() {
    const s = this.live ?? this.settings, pieces = this.readDebris?.() ?? []
    const time = this.readTime?.() ?? 0
    const frozen = s.freeze >= 99, full = pieces.length >= debrisLimit
    const dry = s.debrisOutlet === 'Automatic' && !s.riverEnabled && !landedShare(s)
    const rate = !forwardFeed(s) || dry ? 0 : releaseRate(s, time)
    const { left, top, scale } = this.view
    let outside = 0, nearA = 0, nearB = 0
    for (const { x, z } of pieces) {
      if (x < left || x > -left || z < top || z > 2 * centre - top) outside++
      else if (Math.hypot(x - s.debrisBX, z - s.debrisBZ) * scale < 21) nearB++
      else if (Math.hypot(x - s.debrisAX, z - s.debrisAZ) * scale < 21) nearA++
    }
    const terrain = !s.hardFloor && this.readTerrain?.()
    const level = poolStage(s, time)
    const shoreline = Math.round(level * 100) / 100
    const status = frozen ? 'Ice' : full ? 'Full' : dry ? 'Dry' :
      s.debrisRate && !rate ? 'Feed paused' : `${Math.round(rate)} / min`
    const site = (id: Outlet) => {
      if (!terrain) return ''
      const lift = outletLift(s, terrain, s[`debris${id}X`], s[`debris${id}Z`], level)
      return html`<span class=${lift ? 'bank' : ''}>${id} · ${lift ? `Bank +${lift.toFixed(2)} m` : 'Pool'}</span>`
    }
    return html`<div class="status">
      <span>${s.debrisOutlet === 'Automatic' ? s.riverEnabled ? 'Upstream' : 'Below falls' : 'Outlet ' + s.debrisOutlet}</span>
      <output aria-live="off">${pieces.length} / ${debrisLimit} · ${status}</output>
    </div>
    <figure aria-label="Pool current and release points">
      <flow-water .settings=${s} .view=${this.view} .running=${this.running} .readTransit=${this.readTransit}></flow-water>
      ${terrain ? guard([terrain, this.view, s.space, shoreline], () => banks(s, terrain, this.view, shoreline)) : ''}
      ${pieces.map(({ x, z, form }) => html`<i style=${this.spot(x, z)} title=${form}></i>`)}
      ${this.handle('A', s, nearA)}${this.handle('B', s, nearB)}
      <span class="scale" style="width:${this.view.scale * 2}px">2 m</span>
    </figure>
    ${terrain || outside ? html`<div class="sites">
      ${site('A')}${site('B')}
      ${outside ? html`<span>${outside} off map</span>` : ''}
    </div>` : ''}
    ${dry ? html`<p>The falls evaporate. Choose a pool outlet.</p>` : ''}
    <p>Feed ${!s.debrisRate ? 'off' : rate && !frozen ? 'running · continues after clearing' : 'paused'}</p>
    <footer>
      <button type="button" ?disabled=${frozen || full || dry || !this.readDebris} @click=${() => this.act('release')}>Release one</button>
      <button type="button" ?disabled=${!pieces.length} @click=${() => this.act('clear')}>Clear all debris</button>
    </footer>
    <span class="spoken" role="status">${this.message}</span>`
  }
}
customElements.define('debris-map', DebrisMap)
