import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, type PropertyValues } from 'lit'
import type { CascadeTransit } from '@waterfallsim/studio/scene/cascade'
import { type DebrisMark, releaseRate } from '@waterfallsim/studio/scene/debris'
import { debrisLimit } from '@waterfallsim/studio/scene/debris-design'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import type { PoolView } from '@waterfallsim/studio/ui/flow-lines'
import '@waterfallsim/studio/ui/flow-water'
import { arrowStep, PressDrag, snap } from '@waterfallsim/studio/ui/press-drag'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/debris-map.css'

type Outlet = 'A' | 'B'
const fit = (key: Parameter, value: number) => snap(value, controls[key][1], controls[key][2], controls[key][3])

/** Same metres and live discharge as Hydrodynamics. Keep a fixed view while
 * a hand moves a source. The dots read actual positions, including snags. */
export class DebrisMap extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, live: { attribute: false }, running: { type: Boolean },
    readDebris: { attribute: false }, readTime: { attribute: false }, readTransit: { attribute: false },
    scene: { attribute: false }, view: { state: true }, message: { state: true },
  }
  declare settings: Settings
  declare live?: Settings
  declare scene?: object
  declare running: boolean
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
    this.view = { left: -.5 * width / scale, top: 2.9 - .5 * height / scale, scale }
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
  private handle(id: Outlet, live: Settings) {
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
      aria-description="Drag or use arrow keys to position. Shift and arrows move ten centimetres."
      aria-pressed=${active} @pointerdown=${pull} @pointermove=${drag.move} @pointerup=${drag.end}
      @lostpointercapture=${drag.cancel} @pointercancel=${drag.cancel} @keydown=${inputDispatcher.focused(key)}
      @click=${(e: MouseEvent) => { if (!active && (!e.detail || !this.moved)) place(0, 0) }}>${id}</button>`
  }
  private act(action: 'release' | 'clear') {
    const before = this.readDebris?.().length
    emit(this, 'debris-action', action)
    const after = this.readDebris?.().length
    this.message = action === 'clear' ? 'Debris cleared.' :
      before === after ? 'No space at the source. Try a pool outlet.' : 'One piece released.'
    this.requestUpdate()
  }
  protected override render() {
    const s = this.live ?? this.settings, pieces = this.readDebris?.() ?? []
    const rate = releaseRate(s, this.readTime?.() ?? 0)
    const frozen = s.freeze >= 99, full = pieces.length >= debrisLimit
    return html`<div class="status">
      <span>${s.debrisOutlet === 'Automatic' ? s.riverEnabled ? 'Upstream' : 'Below falls' : 'Outlet ' + s.debrisOutlet}</span>
      <output aria-live="off">${pieces.length} / ${debrisLimit} · ${frozen ? 'Ice' : full ? 'Full' : Math.round(rate) + ' / min'}</output>
    </div>
    <figure aria-label="Pool current and release points">
      <flow-water .settings=${s} .view=${this.view} .running=${this.running} .readTransit=${this.readTransit}></flow-water>
      ${pieces.map(({ x, z, form }) => html`<i style=${this.spot(x, z)} title=${form}></i>`)}
      ${this.handle('A', s)}${this.handle('B', s)}
      <span class="scale" style="width:${this.view.scale * 2}px">2 m</span>
    </figure>
    <footer>
      <button type="button" ?disabled=${frozen || full || !this.readDebris} @click=${() => this.act('release')}>Release one</button>
      <button type="button" ?disabled=${!pieces.length} @click=${() => this.act('clear')}>Clear all debris</button>
    </footer>
    <span class="spoken" role="status">${this.message}</span>`
  }
}
customElements.define('debris-map', DebrisMap)
