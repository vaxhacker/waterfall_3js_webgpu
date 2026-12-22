import { html, LitElement, nothing, svg } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { VideoFeed } from '../gpu/video-monitor'
import { skyAxis, wrapDegrees } from '../sim/orrery'
import { placeInSky } from '../sim/orrery-plan'
import { fallsCrop, pictureAspect } from '../sim/scene-crop'
import type { Parameter, Settings } from '../sim/settings'
import type { Body, SkyEdit } from '../sim/sky-edit'
import { skyAt, type SkyCamera } from '../sim/sky-state'
import { skyWindow, type Point2, type SkyWindow } from '../sim/sky-window'
import { emit } from './events'
import { foundation } from './foundation'
import { inlayMetal, railMark } from './makers-mark'
import { readSky, signed, type SkyMark } from './orrery-positions'
import './scene-glass'
import { VisibleMeter } from './visible-meter'
import styles from './styles/orrery-horizon.css'

const rad = Math.PI / 180
// The window in a view box of 400. The picture takes what its shape allows
// and keeps a margin for the sky it does not reach.
export const pane = { left: 9, top: 9, width: 382, height: 334 }
const tape = pane.top + pane.height
const widest = { width: 326, height: 236 }
/** A tall phone picture would leave the falls a sliver. Cut it squarer. */
const narrowest = 1.12
/** Without a scene the window looks straight at the falls. */
const still: SkyCamera = {
  matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 4, 12, 1] },
  projectionMatrix: { elements: [1.5, 0, 0, 0, 0, 2.4, 0, 0, 0, 0, -1, -1, 0, 0, -.2, 0] },
}
const minus = (n: number) => String(n).replace('-', '−')
const text = ({ x, y }: Point2) => `${x.toFixed(2)} ${y.toFixed(2)}`

/** Everything that depends on the camera alone. */
function survey(camera: SkyCamera) {
  const aspect = pictureAspect(camera), shape = Math.max(narrowest, aspect)
  const crop = aspect < narrowest ? fallsCrop(camera, narrowest, 1.7) : { x: .5, y: .5, width: 1, height: 1 }
  const width = Math.min(widest.width, widest.height * shape), height = width / shape
  const spare = pane.height - height
  const picture = { left: pane.left + (pane.width - width) / 2, top: pane.top + spare * .58, width, height }
  const window = skyWindow(camera, pane, picture, crop)
  const line = (altitude: number) => {
    const points = Array.from({ length: 121 }, (_, i) => window.project(skyAxis(-180 + i * 3, altitude)))
    return points.sort((a, b) => a.x - b.x)
  }
  const horizon = line(0)
  const ground = `M${horizon.map(text).join('L')}V${tape}H${pane.left}Z`
  const ticks: string[] = []
  const labels: { x: number, a: number }[] = []
  // Straight ahead is labeled first and crowded figures give way to it.
  for (const a of Array.from({ length: 36 }, (_, i) => wrapDegrees(i * 10)).sort((a, b) => Math.abs(a) - Math.abs(b))) {
    const { x } = window.project(skyAxis(a, 0))
    const labeled = a % 30 === 0 && x > pane.left + 13 && x < pane.left + pane.width - 13 && labels.every(other => Math.abs(other.x - x) > 25)
    if (labeled) labels.push({ x, a })
    ticks.push(`M${x.toFixed(2)} ${tape + 3}v${labeled ? 6 : 3.5}`)
  }
  return {
    window, picture, crop, ground, ticks: ticks.join(''), labels,
    horizon: 'M' + horizon.map(text).join('L'),
    heights: [30, 60].map(h => ({ h, line: line(h) })),
  }
}
type Survey = ReturnType<typeof survey>

const frame = svg`<defs>${inlayMetal}
    <linearGradient id="night" x2="0" y2="1"><stop stop-color="#0a0a10"/><stop offset=".75" stop-color="#1a2330"/></linearGradient>
    <linearGradient id="ivory" x2=".4" y2="1"><stop stop-color="#f6eedb"/><stop offset="1" stop-color="#dfcfab"/></linearGradient>
  </defs>
  <rect x=${pane.left} y=${tape} width=${pane.width} height="22" fill="url(#ivory)"/>
  <rect x=${pane.left} y=${pane.top} width=${pane.width} height=${pane.height} fill="url(#night)"/>
  ${railMark(200, 374, .92)}`

type Grab = {
  pointer: number
  target: HTMLElement
  body?: Body
  /** From the pointer to the mark, in the units of the window. */
  dx: number
  dy: number
  x: number
  y: number
  start: Point2
  bearing: number
  moved: boolean
  orbit: boolean
  original: SkyEdit
}
const keys = (edit: SkyEdit) => Object.keys(edit) as Parameter[]

/** The falls and the whole sky around them. The live picture stands in the
 * middle with every body at its true place in it. What the camera leaves
 * out, behind it or under the ground, folds into the margins. */
export class OrreryHorizon extends LitElement {
  static override properties = {
    settings: { attribute: false }, base: { attribute: false }, selected: {},
    running: { type: Boolean }, readTime: { attribute: false }, camera: { attribute: false }, watchVideo: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare base?: Settings
  declare selected: Body
  declare running?: boolean
  declare readTime?: () => number
  /** The scene's camera, read when the window draws. */
  declare camera?: SkyCamera | undefined
  declare watchVideo?: VideoFeed | undefined
  private grab?: Grab
  private view = '-'
  private site: Survey = survey(still)
  private path?: { settings: Settings, body: Body, day: number, line: string, view: string }
  private get source() { return this.base ?? this.settings }
  private get seconds() { return this.readTime?.() ?? 0 }

  constructor() {
    super()
    this.selected = 'sun'
    new VisibleMeter(this, 100, () => !!this.running || !!this.camera, () => this.tick())
  }
  private get moving() {
    const s = this.settings
    return !!this.running && (s.orreryEnabled ? !!s.orreryRate : !!(s.orbitSpeed && s.planet || s.moonSpeed && s.moon))
  }
  /** Someone can turn the camera while time stands still. Look at it, and
   * draw only if the outline would land somewhere else. */
  private readonly tick = () => {
    if (this.grab?.moved) this.follow(this.grab)
    if (this.moving || this.view !== this.signature()) this.requestUpdate()
  }
  private signature() {
    const camera = this.camera
    if (!camera) return ''
    const { matrixWorld: { elements: m }, projectionMatrix: { elements: p } } = camera
    return [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10], m[12], m[13], m[14], p[0], p[5], p[8], p[9]].map(n => (n ?? 0).toFixed(3)).join()
  }
  private select(body: Body) {
    if (this.selected !== body) emit(this, 'select-body', body)
  }
  private apply(patch: SkyEdit) {
    const s = this.source
    for (const key of keys(patch)) if (s[key] === patch[key]) delete patch[key]
    if (keys(patch).length) emit(this, 'tune', patch)
  }
  private point(e: PointerEvent): Point2 {
    const { left, top, width, height } = (this.renderRoot.querySelector('.window') ?? this).getBoundingClientRect()
    return { x: 400 * (e.clientX - left) / width, y: 400 * (e.clientY - top) / height }
  }
  private start(e: PointerEvent, body?: Body) {
    e.preventDefault()
    if (this.grab || !e.isPrimary || e.button !== 0) return
    const target = e.currentTarget as HTMLElement
    target.focus({ preventScroll: true })
    if (body) this.select(body)
    const s = this.source, { x, y } = this.point(e)
    const mark = body && this.site.window.project(skyAt(s, this.seconds).bodies[body].axis)
    target.setPointerCapture(e.pointerId)
    this.grab = {
      pointer: e.pointerId, target, ...(body ? { body } : {}), x, y, start: { x, y }, moved: false, orbit: s.orreryEnabled,
      dx: mark ? mark.x - x : 0, dy: mark ? mark.y - y : 0, bearing: s.orreryBearing, original: {},
    }
    window.addEventListener('blur', this.cancel)
  }
  private move(e: PointerEvent) {
    const g = this.grab
    if (!g || g.pointer !== e.pointerId) return
    const { x, y } = this.point(e)
    if (!g.moved && Math.hypot(x - g.start.x, y - g.start.y) < 2.5) return
    g.moved = true
    const fine = e.shiftKey ? .1 : 1
    // Shift gears down from wherever the hand is now.
    g.dx -= (x - g.x) * (1 - fine)
    g.dy -= (y - g.y) * (1 - fine)
    g.x = x
    g.y = y
    this.follow(g)
  }
  private follow(g: Grab) {
    const s = this.source, seconds = this.seconds
    let patch: SkyEdit
    if (g.body) {
      const [x, y, z] = this.site.window.direction({
        x: Math.min(pane.left + pane.width, Math.max(pane.left, g.x + g.dx)),
        y: Math.min(tape, Math.max(pane.top, g.y + g.dy)),
      })
      patch = placeInSky(s, g.body, skyAt(s, seconds), Math.atan2(x, -z) / rad, Math.min(89.9, Math.max(-89.9, Math.asin(y) / rad)), seconds)
    } else {
      // The sky keeps up with the finger across the picture.
      const { window, picture } = this.site
      const turn = (g.x + g.dx - g.start.x) * window.across / picture.width / rad
      patch = { orreryBearing: Number(wrapDegrees(g.bearing + turn).toFixed(1)) }
    }
    for (const key of keys(patch)) g.original[key] ??= s[key]
    this.apply(patch)
  }
  private readonly release = (e?: PointerEvent) => {
    const g = this.grab
    if (!g || (e && e.pointerId !== g.pointer)) return
    delete this.grab
    if (g.target.hasPointerCapture(g.pointer)) g.target.releasePointerCapture(g.pointer)
    window.removeEventListener('blur', this.cancel)
  }
  private readonly cancel = () => {
    const g = this.grab
    this.release()
    if (g && g.orbit === this.source.orreryEnabled) this.apply(g.original)
  }
  private key(e: KeyboardEvent) {
    const id = (e.target as HTMLElement).dataset.body as Body | undefined
    const x = +(e.key === 'ArrowRight') - +(e.key === 'ArrowLeft'), y = +(e.key === 'ArrowUp') - +(e.key === 'ArrowDown')
    if (e.key === 'Escape' && this.grab) this.cancel()
    else {
      if (this.grab || !(x || y) || e.ctrlKey || e.altKey || e.metaKey) return
      const step = e.shiftKey ? .1 : 1, s = this.source, seconds = this.seconds
      if (id) {
        this.select(id)
        const sky = skyAt(s, seconds), body = sky.bodies[id]
        // The orbital Sun has one way to go, so any arrow moves it there.
        this.apply(s.orreryEnabled && id === 'sun' ? { orrerySeason: Number(wrapDegrees(s.orrerySeason + (x + y) * step).toFixed(6)) }
          : placeInSky(s, id, sky, wrapDegrees(body.azimuth + x * step), Math.min(89.9, Math.max(-89.9, body.altitude + y * step)), seconds))
      } else this.apply({ orreryBearing: Number(wrapDegrees(s.orreryBearing + (x + y) * step).toFixed(1)) })
    }
    e.preventDefault()
    e.stopPropagation()
  }
  protected override updated() {
    const g = this.grab
    if (g && (g.orbit !== this.source.orreryEnabled || g.body && g.body !== this.selected)) this.release()
  }
  override disconnectedCallback() {
    this.release()
    super.disconnectedCallback()
  }

  /** Follow one body through a full turn of the sky around the present. */
  private daily(s: Settings, id: Body, day: number) {
    const kept = this.path
    const span = Math.min(30, 1 / Math.max(.02, Math.abs(s.orrerySpin)))
    if (kept?.settings === s && kept.body === id && kept.view === this.view && Math.abs(kept.day - day) < span / 200) return kept.line
    let line = '', last: Point2 | undefined
    for (let i = 0; i <= 96; i++) {
      const to = this.site.window.project(skyAt({ ...s, orreryRate: 0, orreryDay: day + (i / 96 - .5) * span }, 0).bodies[id].axis)
      line += (last && Math.hypot(to.x - last.x, to.y - last.y) < 70 ? 'L' : 'M') + text(to)
      last = to
    }
    this.path = { settings: s, body: id, day, line, view: this.view }
    return line
  }
  /** In the picture the scene draws the body, so its mark is a ring around
   * it. In the margins the mark stands for the body itself. */
  private mark(mark: SkyMark, { x, y, inside }: ReturnType<SkyWindow['project']>) {
    const { window, picture } = this.site
    const chosen = mark.id === this.selected, low = mark.state === 'Below horizon'
    const size = Math.tan(Math.min(60, mark.radius) * rad) / Math.tan(window.across / 2) * picture.width / 2
    const r = inside && mark.on ? Math.max(7, size + 2.5) : 5
    const hollow = !mark.on || low || inside
    return svg`<g transform=${`translate(${x.toFixed(2)} ${y.toFixed(2)})`} class="mark" ?data-chosen=${chosen}>
      <circle r=${r.toFixed(2)} fill="none" stroke="#080605" stroke-width=${chosen ? 4.4 : 3.4} opacity=".55"/>
      <circle r=${r.toFixed(2)} fill=${hollow ? inside ? 'none' : '#0c0908' : mark.color} stroke=${mark.color}
        stroke-width=${chosen ? 2.2 : 1.4} stroke-dasharray=${!mark.on || low ? '2.4 2' : nothing}/>
      ${chosen && !inside ? svg`<circle r="8.6" fill="none" stroke=${mark.color} stroke-width="1.2"/>` : nothing}
      ${mark.on || chosen ? svg`<text y=${(-r - 5).toFixed(1)}>${mark.name}</text>` : nothing}
    </g>`
  }

  protected override render() {
    const s = this.settings, view = this.signature()
    if (view !== this.view) {
      this.view = view
      this.site = survey(this.camera ?? still)
    }
    const { picture, ground, horizon, heights, ticks, labels, window } = this.site
    const { sky, marks } = readSky(s, this.seconds, this.camera)
    const orbit = !!sky.orbit
    const bodies = marks.filter(({ on, id }) => on || id === this.selected)
    const placed = bodies.map(mark => ({ mark, at: window.project(mark.axis) }))
    const stack = [...placed].sort((a, b) => +(a.mark.id === this.selected) - +(b.mark.id === this.selected))
    const how = !orbit ? 'Drag it to a place in the sky.'
      : this.selected === 'sun' ? 'Drag it along its yearly path.' : 'Drag it to tilt its path through that point.'
    const help = `${how} Arrow keys move it by 1° and Shift by 0.1°. Escape cancels a drag.`
    const turn = 'Drag the bearing scale to turn north and the whole orbital sky with it. Shift for finer movement. Escape cancels.'
    return html`<div class="window" @pointermove=${this.move} @pointerup=${this.release}
        @lostpointercapture=${this.release} @pointercancel=${this.cancel} @keydown=${this.key}>
      <svg viewBox="0 0 400 400" aria-hidden="true">
        ${frame}
        <path d=${ground} fill="#0d0a08"/>
        ${heights.map(({ h, line }) => svg`<path class="height" d=${'M' + line.map(text).join('L')}/>
          <text class="figure" x=${pane.left + 4} y=${((line[0]?.y ?? 0) - 3).toFixed(1)}>${h}°</text>`)}
        <path class="horizon" d=${horizon}/>
        <g stroke="#1d1612" stroke-width=".8"><path d=${ticks}/></g>
        <g class="numerals">${labels.map(({ x, a }) => svg`<text x=${x.toFixed(1)} y=${tape + 18}>${minus(a)}</text>`)}</g>
      </svg>
      <scene-glass .watchVideo=${this.watchVideo} .cut=${this.site.crop} @scene-frame=${this.tick}
        style=${`left:${picture.left / 4}%;top:${picture.top / 4}%;width:${picture.width / 4}%;height:${picture.height / 4}%`}></scene-glass>
      <svg viewBox="0 0 400 400" aria-hidden="true">
        ${orbit ? svg`<path class="daily under" d=${this.daily(s, this.selected, sky.frame.day)}/><path class="daily" d=${this.daily(s, this.selected, sky.frame.day)}/>` : nothing}
        ${stack.map(({ mark, at }) => this.mark(mark, at))}
      </svg>
      ${orbit ? html`<input type="range" min="-180" max="180" step=".1" .value=${String(this.source.orreryBearing)}
        aria-label="Turn the whole sky" aria-valuetext=${`${this.source.orreryBearing.toFixed(1)}° north bearing`} aria-description=${turn} data-tip=${turn}
        @input=${(e: Event) => this.apply({ orreryBearing: (e.currentTarget as HTMLInputElement).valueAsNumber })}
        @touchstart=${(e: TouchEvent) => e.preventDefault()} @pointerdown=${(e: PointerEvent) => this.start(e)}>` : nothing}
      ${repeat(placed, ({ mark }) => mark.id, ({ mark, at }) => html`<button type="button" class="marker" data-body=${mark.id}
        aria-pressed=${mark.id === this.selected} style=${`left:${(at.x / 4).toFixed(3)}%;top:${(at.y / 4).toFixed(3)}%;--body:${mark.color}`}
        aria-label=${`Place ${mark.label}`} aria-description=${`${mark.state}. ${help}`}
        data-tip=${`${mark.label} · ${signed(mark.azimuth)}° bearing, ${signed(mark.altitude)}° altitude · ${mark.state}. ${help}`}
        @pointerdown=${(e: PointerEvent) => this.start(e, mark.id)} @click=${() => this.select(mark.id)}></button>`)}
    </div>`
  }
}
customElements.define('orrery-horizon', OrreryHorizon)
