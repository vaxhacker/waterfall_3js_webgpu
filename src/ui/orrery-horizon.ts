import { html, LitElement, nothing, svg } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { wrapDegrees } from '../sim/orrery'
import { placeInSky } from '../sim/orrery-plan'
import type { Parameter, Settings } from '../sim/settings'
import type { Body, SkyEdit } from '../sim/sky-edit'
import { frameOutline, skyAt, type SkyCamera } from '../sim/sky-state'
import { emit } from './events'
import { foundation } from './foundation'
import { inlayMetal, railMark } from './makers-mark'
import { readSky, signed, type SkyMark } from './orrery-positions'
import { VisibleMeter } from './visible-meter'
import styles from './styles/orrery-horizon.css'

// The window in a view box of 400: a full turn across, pole to pole down.
export const pane = { left: 35, top: 13, width: 352, height: 316 }
const horizon = pane.top + pane.height / 2
const px = (azimuth: number) => pane.left + (azimuth + 180) / 360 * pane.width
const py = (altitude: number) => pane.top + (90 - altitude) / 180 * pane.height
const at = (azimuth: number, altitude: number) => `${px(azimuth).toFixed(2)} ${py(altitude).toFixed(2)}`

const bearingsAt = Array.from({ length: 7 }, (_, i) => -180 + i * 60)
const minus = (n: number) => String(n).replace('-', '−')
const heightsAt = [-60, -30, 0, 30, 60]
const tape = pane.top + pane.height
const tapeTicks = Array.from({ length: 73 }, (_, i) => {
  const x = px(-180 + i * 5).toFixed(2)
  return `M${x} ${tape + 3}v${i % 6 === 0 ? 6 : i % 2 ? 2.4 : 4}`
}).join('')
const sideTicks = Array.from({ length: 35 }, (_, i) => {
  const y = py(-85 + i * 5).toFixed(2)
  return `M${pane.left - 2} ${y}h${i % 6 === 5 ? -6 : i % 2 ? -2.4 : -4}`
}).join('')
const grid = [...[-90, 0, 90].map(a => `M${at(a, 90)}V${tape}`),
  ...[-45, 45].map(h => `M${at(-180, h)}H${pane.left + pane.width}`)].join('')
const leaf = Array.from({ length: 74 }, (_, i) =>
  `M${at(-179 + 358 * ((i * .7548776662) % 1), 3 + 85 * ((i * .5698402909) % 1))}h0`).join('')
const hatch = Array.from({ length: 31 }, (_, i) => `M${pane.left} ${(horizon + 4 + i * 5).toFixed(1)}h${pane.width}`).join('')
// The gorge as seen from the pool: walls on both sides, falls at zero.
const gorge = `M${at(-62, 0)}L${at(-54, 5)}L${at(-43, 4)}L${at(-35, 9)}L${at(-24, 8)}L${at(-18, 13)}L${at(-9, 12)}L${at(-7, 10)}H${px(7).toFixed(2)}L${at(10, 13)}L${at(19, 11)}L${at(27, 14)}L${at(36, 8)}L${at(47, 7)}L${at(55, 3)}L${at(63, 0)}Z`
const falls = [-5, -3, -1, 1, 3, 5].map((a, i) => `M${at(a, 10)}V${(horizon + (i % 2 ? 1 : 0)).toFixed(1)}`).join('')

const plate = svg`<defs>${inlayMetal}
    <linearGradient id="night" x2="0" y2="1"><stop stop-color="#0b0a0e"/><stop offset=".7" stop-color="#141a24"/><stop offset="1" stop-color="#2b3540"/></linearGradient>
    <linearGradient id="ivory" x2=".4" y2="1"><stop stop-color="#f6eedb"/><stop offset="1" stop-color="#dfcfab"/></linearGradient>
    <clipPath id="glass"><rect x=${pane.left} y=${pane.top} width=${pane.width} height=${pane.height}/></clipPath>
  </defs>
  <path d=${`M${pane.left} ${pane.top}V${tape}H${pane.left + pane.width}V${tape + 24}H7V${pane.top}Z`} fill="url(#ivory)"/>
  <rect x=${pane.left} y=${pane.top} width=${pane.width} height=${pane.height / 2} fill="url(#night)"/>
  <path d=${leaf} stroke="#e5c989" stroke-width="1" stroke-linecap="round" opacity=".6"/>
  <rect x=${pane.left} y=${horizon} width=${pane.width} height=${pane.height / 2} fill="#0d0a08"/>
  <path d=${hatch} stroke="#c9a55f" stroke-width=".4" opacity=".28"/>
  <path d=${grid} stroke="#d9b877" stroke-width=".45" opacity=".4" stroke-dasharray="1.5 3"/>
  <path d=${gorge} fill="#0d0a08" stroke="#c9a55f" stroke-width=".8"/>
  <path d=${falls} stroke="#cfe9e4" stroke-width="1.1" stroke-linecap="round" opacity=".85"/>
  <path d=${`M${pane.left} ${horizon}h${pane.width}`} stroke="#f0d79a" stroke-width="1.4"/>
  <rect x=${pane.left} y=${pane.top} width=${pane.width} height=${pane.height} fill="none" stroke="#c29b55" stroke-width="1.4"/>
  <g class="caption"><text x=${pane.left + 6} y=${horizon - 5}>Horizon</text><text x=${pane.left + 6} y=${horizon + 12}>Below horizon</text></g>
  <g stroke="#1d1612" stroke-width=".7"><path d=${tapeTicks}/><path d=${sideTicks}/></g>
  <g class="numerals">
    ${bearingsAt.map(a => svg`<text x=${px(a).toFixed(1)} y=${tape + 18.5} text-anchor=${a === -180 ? 'start' : a === 180 ? 'end' : 'middle'}>${minus(a)}</text>`)}
    ${heightsAt.map(h => svg`<text x=${pane.left - 10} y=${py(h) + 3.2} text-anchor="end">${minus(h)}</text>`)}
  </g>
  ${railMark(200, 367, .92)}`

type Grab = {
  pointer: number
  target: HTMLElement
  body?: Body
  /** From the pointer to the center of the body, in degrees. */
  dx: number
  dy: number
  x: number
  y: number
  start: { x: number, y: number }
  bearing: number
  moved: boolean
  orbit: boolean
  original: SkyEdit
}
const keys = (edit: SkyEdit) => Object.keys(edit) as Parameter[]

/** The whole sky from the pool, unrolled: bearing across and altitude up.
 * Bodies behind the camera or under the ground stay in the window. */
export class OrreryHorizon extends LitElement {
  static override properties = {
    settings: { attribute: false }, base: { attribute: false }, selected: {},
    running: { type: Boolean }, readTime: { attribute: false }, camera: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare base?: Settings
  declare selected: Body
  declare running?: boolean
  declare readTime?: () => number
  /** The scene's camera, read when the window draws. */
  declare camera?: SkyCamera | undefined
  private grab?: Grab
  private view = ''
  private path?: { settings: Settings, body: Body, day: number, line: string }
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
  private tick() {
    if (this.grab?.moved) this.follow(this.grab)
    if (this.moving || this.view !== this.signature()) this.requestUpdate()
  }
  private signature() {
    const camera = this.camera
    if (!camera) return ''
    const { matrixWorld: { elements: m }, projectionMatrix: { elements: p } } = camera
    return [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10], p[0], p[5]].map(n => (n ?? 0).toFixed(3)).join()
  }
  private select(body: Body) {
    if (this.selected !== body) emit(this, 'select-body', body)
  }
  private apply(patch: SkyEdit) {
    const s = this.source
    for (const key of keys(patch)) if (s[key] === patch[key]) delete patch[key]
    if (keys(patch).length) emit(this, 'tune', patch)
  }
  private point(e: PointerEvent) {
    const { left, top, width, height } = (this.renderRoot.querySelector('.window') ?? this).getBoundingClientRect()
    const x = 400 * (e.clientX - left) / width, y = 400 * (e.clientY - top) / height
    return { x: (x - pane.left) / pane.width * 360 - 180, y: 90 - (y - pane.top) / pane.height * 180 }
  }
  private start(e: PointerEvent, body?: Body) {
    e.preventDefault()
    if (this.grab || !e.isPrimary || e.button !== 0) return
    const target = e.currentTarget as HTMLElement
    target.focus({ preventScroll: true })
    if (body) this.select(body)
    const s = this.source, { x, y } = this.point(e)
    const mark = body && skyAt(s, this.seconds).bodies[body]
    target.setPointerCapture(e.pointerId)
    this.grab = {
      pointer: e.pointerId, target, ...(body ? { body } : {}), x, y, start: { x, y }, moved: false, orbit: s.orreryEnabled,
      dx: mark ? mark.azimuth - x : 0, dy: mark ? mark.altitude - y : 0, bearing: s.orreryBearing, original: {},
    }
    window.addEventListener('blur', this.cancel)
  }
  private move(e: PointerEvent) {
    const g = this.grab
    if (!g || g.pointer !== e.pointerId) return
    const { x, y } = this.point(e)
    if (!g.moved && Math.hypot(x - g.start.x, y - g.start.y) < 2) return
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
    const patch: SkyEdit = g.body
      ? placeInSky(s, g.body, skyAt(s, seconds), wrapDegrees(g.x + g.dx), Math.min(89.9, Math.max(-89.9, g.y + g.dy)), seconds)
      : { orreryBearing: Number(wrapDegrees(g.bearing + g.x + g.dx - g.start.x).toFixed(1)) }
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
    if (kept?.settings === s && kept.body === id && Math.abs(kept.day - day) < span / 200) return kept.line
    let line = '', last = Infinity
    for (let i = 0; i <= 60; i++) {
      const { azimuth, altitude } = skyAt({ ...s, orreryRate: 0, orreryDay: day + (i / 60 - .5) * span }, 0).bodies[id]
      line += (Math.abs(azimuth - last) < 150 ? 'L' : 'M') + at(azimuth, altitude)
      last = azimuth
    }
    this.path = { settings: s, body: id, day, line }
    return line
  }
  private outline() {
    if (!this.camera) return nothing
    let line = '', last = Infinity
    const points = frameOutline(this.camera), first = points[0]
    for (const { azimuth, altitude } of first ? [...points, first] : points) {
      line += (Math.abs(azimuth - last) < 180 ? 'L' : 'M') + at(azimuth, altitude)
      last = azimuth
    }
    return svg`<path class="frame" d=${line}/>`
  }
  /** The true size of a disc on this unrolled sky, stretched toward the
   * poles like everything else in the projection. */
  private disc(mark: SkyMark) {
    if (!mark.on || !mark.radius) return nothing
    const ry = mark.radius / 180 * pane.height
    const rx = Math.min(180, mark.radius / Math.max(.05, Math.cos(mark.altitude * Math.PI / 180))) / 360 * pane.width
    const y = py(mark.altitude), low = mark.state === 'Below horizon'
    // A wide disc near the back wraps from one edge of the window to the other.
    return [-1, 0, 1].map(turn => {
      const x = px(mark.azimuth) + turn * pane.width
      if (x + rx < pane.left || x - rx > pane.left + pane.width) return nothing
      return svg`<ellipse cx=${x.toFixed(2)} cy=${y.toFixed(2)} rx=${rx.toFixed(2)} ry=${ry.toFixed(2)} fill=${mark.color}
        fill-opacity=${low ? .06 : .2} stroke=${mark.color} stroke-width=".9" stroke-dasharray=${low ? '2 2' : nothing}/>`
    })
  }

  protected override render() {
    const s = this.settings
    this.view = this.signature()
    const { sky, marks } = readSky(s, this.seconds, this.camera)
    const orbit = !!sky.orbit
    const bodies = marks.filter(({ on, id }) => on || id === this.selected)
    const stack = [...bodies].sort((a, b) => +(a.id === this.selected) - +(b.id === this.selected))
    const how = !orbit ? 'Drag it to a place in the sky.'
      : this.selected === 'sun' ? 'Drag it along its yearly path.' : 'Drag it to tilt its path through that point.'
    const help = `${how} Arrow keys move it by 1° and Shift by 0.1°. Escape cancels a drag.`
    const turn = 'Drag the bearing scale to turn north and the whole orbital sky with it. Shift for finer movement. Escape cancels.'
    return html`<div class="window" @pointermove=${this.move} @pointerup=${this.release}
        @lostpointercapture=${this.release} @pointercancel=${this.cancel} @keydown=${this.key}>
      <svg viewBox="0 0 400 400" aria-hidden="true">
        ${plate}
        <g clip-path="url(#glass)">
          ${orbit ? svg`<path class="daily" d=${this.daily(s, this.selected, sky.frame.day)}/>` : nothing}
          ${this.outline()}
          ${stack.map(mark => this.disc(mark))}
        </g>
        ${stack.map(mark => svg`<g transform=${`translate(${at(mark.azimuth, mark.altitude)})`}>
          ${mark.id === this.selected ? svg`<circle r="8.5" fill="none" stroke=${mark.color} stroke-width="1.2"/>` : nothing}
          <circle r="4.4" fill=${mark.on && mark.state !== 'Below horizon' ? mark.color : '#0c0908'} stroke=${mark.color}
            stroke-width="1.3" stroke-dasharray=${mark.on ? nothing : '2 1.6'}/>
          ${mark.id === 'B' || mark.id === 'C' ? svg`<text class="letter" y="-11">${mark.id}</text>` : nothing}
        </g>`)}
      </svg>
      ${orbit ? html`<input type="range" min="-180" max="180" step=".1" .value=${String(this.source.orreryBearing)}
        aria-label="Turn the whole sky" aria-valuetext=${`${this.source.orreryBearing.toFixed(1)}° north bearing`} aria-description=${turn} data-tip=${turn}
        @input=${(e: Event) => this.apply({ orreryBearing: (e.currentTarget as HTMLInputElement).valueAsNumber })}
        @touchstart=${(e: TouchEvent) => e.preventDefault()} @pointerdown=${(e: PointerEvent) => this.start(e)}>` : nothing}
      ${repeat(bodies, ({ id }) => id, mark => html`<button type="button" class="marker" data-body=${mark.id}
        aria-pressed=${mark.id === this.selected} style=${`left:${(px(mark.azimuth) / 4).toFixed(3)}%;top:${(py(mark.altitude) / 4).toFixed(3)}%;--body:${mark.color}`}
        aria-label=${`Place ${mark.label}`} aria-description=${`${mark.state}. ${help}`}
        data-tip=${`${mark.label} · ${signed(mark.azimuth)}° bearing, ${signed(mark.altitude)}° altitude · ${mark.state}. ${help}`}
        @pointerdown=${(e: PointerEvent) => this.start(e, mark.id)} @click=${() => this.select(mark.id)}></button>`)}
    </div>`
  }
}
customElements.define('orrery-horizon', OrreryHorizon)
