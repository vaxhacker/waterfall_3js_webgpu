import type { CascadeTransit } from '../sim/cascade'
import { lakeLand } from '../sim/lake-cliff'
import type { Terrain } from '../sim/terrain'
import { drawPlan, survey } from './cliffz-water'
import { VisibleMeter } from './visible-meter'
import { html, nothing, type PropertyValues } from 'lit'
import { controls, type Settings } from '../sim/settings'
import { formationKeys } from './cliffz-app'
import { drawSection } from './cliffz-landscape'
import { field, type Handle, handles, lakeKeys, limit, markers, moveGrip, section, sectionHeight, sectionWidth } from './cliffz-section'
import { SettingsPanel } from './fields'
import { displayValue } from './parameter-help'
import styles from './styles/cliffz.css'

const captions = { rockHeight: 'Height', rockWidth: 'Width', rockTilt: 'Tilt', mineralHeight: 'Tide line' }
type Drag = {
  handle: Handle
  key: ReturnType<typeof field>
  start: Settings
  scene: object | undefined
  pointer: number
  x: number
  y: number
  value: number
}

/** Sketch a change first. Rebuilding the banks on every pointer event would
 * stall the main scene. A release makes a single edit, like setting a value. */
export class CliffzStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    readTerrain: { attribute: false }, readTransit: { attribute: false }, readTime: { attribute: false },
    scene: { attribute: false }, live: { attribute: false }, preview: { type: Boolean },
  }
  declare readTerrain?: () => Terrain | undefined
  declare readTransit?: () => CascadeTransit
  declare readTime?: () => number
  declare scene?: object
  declare live?: Settings
  declare preview?: boolean
  private drag: Drag | undefined
  private last = ''
  private land: Terrain | undefined
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)')
  constructor() {
    super()
    new VisibleMeter(this, 100, () => !!this.readTerrain && !this.preview, () => this.paint())
  }
  private readonly resize = new ResizeObserver(() => this.paint())

  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
    window.addEventListener('blur', this.cancel)
  }
  override disconnectedCallback() {
    this.cancel()
    this.resize.disconnect()
    window.removeEventListener('blur', this.cancel)
    super.disconnectedCallback()
  }

  private get lake() { return lakeLand(this.live ?? this.settings) }
  private get drawing() {
    const s = this.live ?? this.settings, d = this.drag
    // A live frame can inherit most of its values from the authored scene.
    return section(d ? Object.assign(Object.create(s) as Settings, { [d.key]: d.value }) : s, this.lake)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    if (this.drag && !this.current(this.drag)) this.drag = undefined
  }
  protected override updated() {
    this.last = ''
    this.paint()
  }
  private paint() {
    const canvas = this.renderRoot?.querySelector('canvas')
    if (!canvas) return
    const scale = Math.min(2, devicePixelRatio || 1)
    const width = Math.round(canvas.clientWidth * scale), height = Math.round(canvas.clientHeight * scale)
    if (!width || !height) return
    const s = this.drawing
    const terrain = this.preview ? undefined : this.readTerrain?.()
    const transit = terrain && this.readTransit?.()
    const time = this.readTime?.() ?? transit?.seconds ?? 0
    const key = [width, height, Math.floor(time * (this.calm.matches ? 2 : 10))].join(',')
    if (key === this.last && terrain === this.land) return
    this.land = terrain
    const live = this.live ?? this.settings
    const view = terrain && transit && survey(live, terrain, transit, time)
    const panel = this.renderRoot.querySelector<HTMLElement>('.survey')
    if (panel) {
      panel.hidden = !view
      if (view) {
        const text = panel.querySelector('strong')!
        const status = this.drag ? 'Release to update' : view.status
        if (text.textContent !== status) text.textContent = status
        if (!this.drag) drawPlan(panel.querySelector('canvas')!, view)
        if (this.calm.matches) view.time = 0
      }
    }
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    drawSection(canvas, s, view)
    this.last = key
  }

  private current(d: Drag) {
    return !this.preview && this.scene === d.scene && d.key === field(d.handle, this.lake) && this.settings[d.key] === d.start[d.key]
  }
  private start(e: PointerEvent, handle: Handle) {
    if (this.preview || this.drag || e.button !== 0 || !e.isPrimary) return
    const button = e.currentTarget as HTMLElement
    button.setPointerCapture(e.pointerId)
    button.focus({ preventScroll: true })
    const key = field(handle, this.lake)
    this.drag = { key, handle, pointer: e.pointerId, x: e.clientX, y: e.clientY,
      scene: this.scene, start: this.settings, value: this.settings[key] }
    this.requestUpdate()
  }
  private move(e: PointerEvent) {
    const d = this.drag
    if (!d || d.pointer !== e.pointerId) return
    const box = this.renderRoot.querySelector('canvas')!.getBoundingClientRect()
    if (!box.width || !box.height || !this.current(d)) return this.cancel()
    const next = moveGrip(d.handle, d.start, this.lake, (e.clientX - d.x) * sectionWidth / box.width, (e.clientY - d.y) * sectionHeight / box.height)
    if (next === d.value) return
    d.value = next
    this.requestUpdate()
  }
  private finish(e: PointerEvent) {
    this.move(e)
    const d = this.drag
    if (!d || d.pointer !== e.pointerId) return
    this.cancel()
    if (d.value !== this.settings[d.key]) this.tune({ [d.key]: d.value })
  }
  private readonly cancel = () => {
    if (!this.drag) return
    this.drag = undefined
    this.requestUpdate()
  }
  private lost(e: PointerEvent) {
    if (e.pointerId === this.drag?.pointer) this.cancel()
  }
  private keydown(e: KeyboardEvent, handle: Handle) {
    if (this.preview) return
    if (e.key === 'Escape' && this.drag) {
      e.stopPropagation()
      e.preventDefault()
      this.cancel()
      return
    }
    if (this.drag || e.metaKey || e.ctrlKey || e.altKey) return
    const key = field(handle, this.lake)
    const [, min, max, step] = controls[key], value = this.settings[key]
    const direction = handle === 'rockWidth' ? -1 : 1
    const delta = step * (e.shiftKey ? 10 : 1)
    const keys: Record<string, number> = {
      Home: min, End: max, ArrowUp: value + delta, ArrowDown: value - delta,
      ArrowLeft: value - delta * direction, ArrowRight: value + delta * direction,
    }
    if (!Object.hasOwn(keys, e.key)) return
    e.stopPropagation()
    e.preventDefault()
    const next = limit(key, keys[e.key]!)
    if (next !== value) this.tune({ [key]: next })
  }

  private marker(handle: Handle, position: ReturnType<typeof markers>[Handle]) {
    const key = field(handle, this.lake)
    const { x, y, dy } = position
    const [name, min, max] = controls[key], active = this.drag?.key === key
    const value = active ? this.drag!.value : (this.live ?? this.settings)[key]
    return html`<button type="button" class="handle" data-drag=${handle} role="slider"
      style=${`left:${x / sectionWidth * 100}%;top:${y / sectionHeight * 100}%`}
      ?data-active=${active} ?disabled=${this.preview} aria-label=${`Shape ${name.toLowerCase()}`}
      aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${value} aria-valuetext=${displayValue(key, value)}
      aria-orientation=${dy ? 'vertical' : 'horizontal'}
      @pointerdown=${(e: PointerEvent) => this.start(e, handle)}
      @pointermove=${this.move} @pointerup=${this.finish}
      @lostpointercapture=${this.lost} @pointercancel=${this.lost}
      @keydown=${(e: KeyboardEvent) => this.keydown(e, handle)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M9 8l-4 4 4 4m6-8 4 4-4 4"/></svg>
      <span>${this.lake ? name : captions[handle]} ${displayValue(key, value)}</span>
    </button>`
  }
  private adjuster(key: typeof formationKeys[number] | typeof lakeKeys[number]) {
    const d = this.drag
    if (d?.key !== key) return this.slider(key)
    return this.slider(key, controls[key][0], undefined, false, undefined, undefined, d.value)
  }
  protected override render() {
    const s = this.drawing, points = markers(s), lake = this.lake, keys = lake ? lakeKeys : formationKeys
    return html`<div class="panel">
      <div class="section">
        <canvas aria-hidden="true"></canvas>
        <h2>CLIFFZ</h2>
        ${handles.map(key => key === 'mineralHeight' && !s.efflorescence
          ? nothing : this.marker(key, points[key]))}
      </div>
      <div class="caption"><svg viewBox="0 0 26 16" aria-hidden="true"><path d="M1 14 8 3l4 6 5-8 8 13ZM8 3l1 8 3-2m5-8 2 10 3-2"/></svg>
        ${lake ? 'Drag to shape the lake cliff.' : 'Drag the markers to shape both banks.'}</div>
      <div class="survey" hidden>
        <div><h3>At the foot</h3><strong></strong>
          <span>↗ Current</span><span>● Runoff</span>
        </div>
        <canvas width="864" height="288" role="img" aria-label="Current and runoff at the foot of the falls, seen from above. Brown shows solid ground."></canvas>
      </div>
      <div class="controls">
        <section aria-label=${lake ? 'Lake cliff' : 'Formation'}><h3>${lake ? 'Lake cliff' : 'Formation'}</h3>
          ${keys.slice(0, 5).map(key => this.adjuster(key))}
        </section>
        <section aria-label=${lake ? 'Shore' : 'Minerals'}><h3>${lake ? 'Shore' : 'Minerals'}</h3>
          ${keys.slice(5).map(key => this.adjuster(key))}
          <p>${lake ? 'The sandy shelf sets the depth near the shore.' : s.efflorescence ? 'The tide line limits how high crystals grow.' : 'Raise Efflorescence to reveal mineral deposits.'}</p>
        </section>
      </div>
    </div>`
  }
}
customElements.define('cliffz-studio', CliffzStudio)
