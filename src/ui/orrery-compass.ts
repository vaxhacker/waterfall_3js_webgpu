import { repeat } from 'lit/directives/repeat.js'
import { bearings, moveBody, type Body, type SkyEdit } from '../sim/sky-edit'
import { positions, type SkyMark } from './orrery-positions'
import { LitElement, html, svg } from 'lit'
import { type manualSky, wrapDegrees, type OrreryFrame } from '../sim/orrery'
import { gear, marks, plate, point, rotate } from './orrery-plate'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { emit } from './events'
import { requiredElements } from './required-element'
import { VisibleMeter } from './visible-meter'
import { foundation } from './foundation'
import styles from './styles/orrery-compass.css'

const deg = Math.PI / 180
const signed = (n: number) => (n >= 0 ? '+' : '−') + Math.abs(n).toFixed(1)
const driver = gear(48, 39, 1.9)
const pinion = gear(16, 13, 1.85)
const radial = marks(12, 33, () => 6)
const pips = marks(8, 9, () => 4)
const rays = marks(8, 8.2, () => 2.6)

function hand({ azimuth, color, status, handle }: SkyMark, active: boolean) {
  const path = 'M0 0L' + point(113, azimuth)
  return svg`<g fill="none" stroke=${color}>
    <path d=${path} stroke="#071616" stroke-width=${active ? '5' : '3'}/>
    <path d=${path} stroke-width=${active ? '2.8' : '1.4'} stroke-dasharray=${status ? '4 2' : 'none'}/>
    <path d="M0-121L-3.8-110H3.8Z" fill=${color} stroke="#091514" transform=${rotate(azimuth)}/>
    ${handle.offset ? svg`<path d=${`M${point(113, azimuth)}L${handle.x} ${handle.y}`} stroke-dasharray="3 1"/>` : ''}
  </g>`
}
function symbol({ id, color, status, handle }: SkyMark, active: boolean) {
  return svg`<g transform=${`translate(${handle.x} ${handle.y})`} stroke=${color}>
    <circle r="14.7" cy="1" fill="#010c0a" stroke="#071210" stroke-width="2"/>
    <circle r="13.6" fill="#071713" stroke-width=${active ? '2' : '1.5'} stroke-dasharray=${status ? '4 2' : 'none'}/>
    <g stroke-width="1.5" fill=${status ? 'none' : color}>
      ${id === 'sun' ? svg`<path d=${rays}/><circle r="4"/>` :
        id === 'planet' ? svg`<circle r="5.5"/><ellipse rx="10.5" ry="3" transform="rotate(-26)" fill="none"/>` :
        id === 'moon' || id === 'lunar' ? svg`<path d="M2-7A7.2 7.2 0 1 0 6 5A7 7 0 0 1 2-7Z"/>
          ${id === 'lunar' ? svg`<path d="M7-8V-2M4-5H10"/>` : ''}` :
          svg`<text y="5.6" text-anchor="middle" font-size="16" font-weight="bold" fill=${color} stroke="none">${id}</text>`}
    </g>
  </g>`
}

// Orthographic terminator. With the illuminated limb on the right,
// the signed horizontal radius of the second half-ellipse is cos α.
function moonFace(frame: OrreryFrame | ReturnType<typeof manualSky>) {
  const { moon, star } = frame
  if (!moon.radius) return svg`<circle r="22" fill="#0e211f" stroke="url(#bronze)" stroke-width="2"/>
    <circle r="16.5" fill="#182725" stroke="#8a9c96" stroke-dasharray="3 2"/>
    <path d="M2-10A10 10 0 1 0 9 6A10 10 0 0 1 2-10Z" fill="#7f9189"/>`
  const a = moon.azimuth * deg,
    e = moon.altitude * deg
  const [x, y, z] = star.axis
  const right = x * Math.cos(a) + z * Math.sin(a)
  const up = -x * Math.sin(a) * Math.sin(e) + y * Math.cos(e) + z * Math.cos(a) * Math.sin(e)
  const angle = -Math.atan2(up, right) / deg
  const k = 2 * moon.phase - 1
  return svg`
    <circle r="22" fill="#11191a" stroke="url(#bronze)" stroke-width="2"/>
    <circle r="18.5" fill="#263130" stroke="#6e7b72" stroke-width=".7"/>
    <path transform=${rotate(angle)} d=${'M0 -18A18 18 0 0 1 0 18A' + Math.abs(k * 18) + ' 18 0 0 ' + (k > 0 ? 1 : 0) + ' 0 -18Z'}
      fill=${frame.eclipse > 0.55 ? '#dd8153' : '#f2ebd9'}/>
  `
}

type Control = 'rim' | 'hand' | 'phase'
type Point = { angle: number, r: number, x: number, y: number }
type Grab = {
  pointer: number
  control: Control
  body: Body
  target: HTMLElement
  start: Settings
  seconds: number
  origin: Point
  previous: Point
  turn: number
  lift: number
  original: SkyEdit
}

const keys = (edit: SkyEdit) => Object.keys(edit) as Parameter[]
const hint = (s: Settings, body: Body) => {
  if (s.orreryEnabled && body === 'sun') return 'Turn the Sun along its annual path with Season. North stays fixed.'
  if (s.orreryEnabled && body === 'planet' && s.orrerySolar)
    return 'Rotate the planet’s solar orbit. Its distance from the Sun limits how far it can appear from the Sun.'
  return 'Drag around the dial to turn the body. Pull inward to raise it. Use arrow keys to move, Shift for fine adjustment and Escape to cancel.'
}

export class OrreryCompass extends LitElement {
  static override properties = {
    settings: { attribute: false }, base: { attribute: false }, selected: {},
    running: { type: Boolean }, readTime: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare base?: Settings
  declare selected: Body
  declare running?: boolean
  declare readTime?: () => number
  private grab?: Grab
  private get source() { return this.base ?? this.settings }
  private get reference() { return this.settings.orreryEnabled ? 'orreryBearing' : bearings[this.selected] }
  private get bearing() { return this.source[this.reference] }
  private turn(value: number) {
    if (value !== this.bearing) emit(this, 'tune', { [this.reference]: value })
  }
  constructor() {
    super()
    this.selected = 'sun'
    new VisibleMeter(
      this,
      80,
      () => !!this.running && (this.settings.orreryEnabled ? !!this.settings.orreryRate : !!(this.settings.orbitSpeed || this.settings.moonSpeed)),
    )
  }

  private select(body: Body) {
    if (this.selected !== body) emit(this, 'select-body', body)
  }
  private point(e: PointerEvent) {
    const { left, top, width, height } = requiredElements(this.renderRoot)('.wheel').getBoundingClientRect()
    // Pull the pointer back into the engraved SVG's coordinate space.
    const x = 348 * (e.clientX - left) / width - 174
    const y = 348 * (e.clientY - top) / height - 173
    return { x, y, angle: Math.atan2(x, -y) / deg, r: Math.hypot(x, y) }
  }
  private start(e: PointerEvent, control: Control, body: Body) {
    if (this.grab || !e.isPrimary || e.button !== 0) return
    e.preventDefault()
    const origin = this.point(e)
    if (control === 'rim' && origin.r < 122) return
    const target = e.currentTarget as HTMLElement
    target.setPointerCapture(e.pointerId)
    target.focus({ preventScroll: true })
    this.grab = {
      pointer: e.pointerId, control, body, target, start: this.source, seconds: this.readTime?.() ?? 0,
      origin, previous: origin, turn: 0, lift: 0, original: {},
    }
    this.select(body)
    window.addEventListener('blur', this.cancel)
  }
  private apply(patch: SkyEdit) {
    for (const key of keys(patch)) if (this.source[key] === patch[key]) delete patch[key]
    if (keys(patch).length) emit(this, 'tune', patch)
  }
  private move(e: PointerEvent) {
    const g = this.grab
    if (!g || g.pointer !== e.pointerId) return
    const p = this.point(e)
    if (!g.turn && !g.lift && Math.hypot(p.x - g.origin.x, p.y - g.origin.y) < 3) return
    const fine = e.shiftKey ? .1 : 1
    const old = g.previous
    if (g.control === 'phase') {
      g.turn += (p.x - old.x) * fine
      g.lift += (old.y - p.y) * fine
    } else {
      if (p.r < 15) return
      g.turn += wrapDegrees(p.angle - old.angle) * fine
      g.lift += (old.r - p.r) * fine / .7
    }
    g.previous = p
    if (g.control === 'rim') {
      const key = this.reference
      g.original[key] = g.start[key]
      const next = wrapDegrees(g.start[key] + g.turn)
      this.turn(Number(next.toFixed(controls[key][3] === 1 ? 0 : 1)))
      return
    }
    const radial = g.control === 'hand' && Math.abs(p.r - g.origin.r) < 3 ? 0 : g.lift
    const patch = moveBody(g.start, g.body, g.seconds, g.turn, radial)
    for (const key of keys(patch)) g.original[key] = g.start[key]
    // Returning to the grabbed radius must restore a previous vertical
    // drag even if this pointer event only edits azimuth.
    this.apply({ ...g.original, ...patch })
  }
  private release = (e?: PointerEvent) => {
    const g = this.grab
    if (!g || (e && e.pointerId !== g.pointer)) return
    delete this.grab
    if (g.target.hasPointerCapture(g.pointer)) g.target.releasePointerCapture(g.pointer)
    window.removeEventListener('blur', this.cancel)
  }
  private cancel = () => {
    const g = this.grab
    this.release()
    if (g && g.start.orreryEnabled === this.source.orreryEnabled) this.apply(g.original)
  }
  private key(e: KeyboardEvent) {
    if (e.key === 'Escape' && this.grab) this.cancel()
    else {
      const el = e.target as HTMLElement
      const id = el.dataset.body as Body | undefined
      if (!id || this.grab || e.ctrlKey || e.altKey || e.metaKey) return
      const x = +('ArrowRight' === e.key) - +('ArrowLeft' === e.key)
      const y = +('ArrowUp' === e.key) - +('ArrowDown' === e.key)
      if (!x && !y) return
      const step = e.shiftKey ? .1 : 1
      this.select(id)
      this.apply(moveBody(this.source, id, this.readTime?.() ?? 0, x * step, y * step))
    }
    e.preventDefault()
    e.stopPropagation()
  }
  protected override updated() {
    const g = this.grab
    if (g && (g.body !== this.selected || g.start.orreryEnabled !== this.source.orreryEnabled)) this.release()
  }
  override disconnectedCallback() {
    this.release()
    super.disconnectedCallback()
  }

  protected override render() {
    const s = this.settings
    const seconds = this.readTime?.() ?? 0
    const { frame: f, bodies, active } = positions(s, seconds, this.selected)
    const { meridian } = f
    const rimHint = (s.orreryEnabled ? 'Turn north to rotate the entire sky.' : `Turn ${active.label} around the horizon.`)
      + ' Drag on the brass rim. Shift for finer movement. Escape cancels.'
    const [, min, max, step] = controls[this.reference]
    const mode = !s.orreryEnabled
      ? 'Manual'
      : !this.running
        ? 'Paused'
        : !s.orreryRate
          ? 'Held'
          : s.orreryRate < 0
            ? 'Reverse'
            : 'Live'
    const row = (body: SkyMark) => html`
      <tr style=${`--arm:${body.color}`} ?data-low=${!!body.status} ?data-active=${active === body}>
        <th scope="row"><button type="button" data-body=${body.id}
          aria-label=${`Select ${body.label}`} aria-pressed=${active === body} @keydown=${this.key}
          data-tip=${body.label + ' · ' + (body.status || hint(s, body.id))}
          @click=${() => this.select(body.id)}>${body.name}</button></th>
        <td>${signed(body.azimuth)}°</td><td>${signed(body.altitude)}°</td>
        <td>${body.status ? body.status === 'Below horizon' ? 'Below' : body.status.endsWith('off') ? 'Off' : body.status
          : (body.light * 100).toFixed(1) + '%'}</td>
      </tr>`
    const marker = (body: SkyMark) => {
      const { id, label, handle, status } = body
      const left = 100 * (174 + handle.x) / 348, top = 100 * (173 + handle.y) / 348
      const help = (status ? status + '. ' : '') + hint(s, id)
      return html`<button type="button" class="marker" data-body=${id}
        style=${`--arm:${body.color};left:${left}%;top:${top}%`} aria-pressed=${active === body}
        aria-label=${`Move ${label}`} aria-description=${help} data-tip=${`${label} · ${help}`}
        @pointerdown=${(e: PointerEvent) => this.start(e, 'hand', id)}
        @click=${() => this.select(id)}></button>`
    }
    const direction = active.status || (s.orreryEnabled && active.id === 'sun' ? 'Drag along year'
      : s.orreryEnabled && active.id === 'planet' && s.orrerySolar ? 'Solar orbit'
        : 'Inward to raise')
    return html`
      <div class="meter"><b>${mode}</b>
        ${s.orreryEnabled ? html`<span>Day ${f.day.toFixed(3)}</span>
          <span>${s.hardFloor ? 'Hard floor' : 'Tide ' + signed(f.tide * 100) + ' cm'}</span>`
          : html`<span>${active.name} · ${signed(active.azimuth)}°</span>`}
      </div>
      <div class="wheel" @pointermove=${this.move} @pointerup=${this.release}
        @lostpointercapture=${this.release} @pointercancel=${this.cancel} @keydown=${this.key}>
        <svg viewBox="-174 -173 348 348" preserveAspectRatio="none" aria-hidden="true">
          ${plate}
          <g transform=${rotate(s.orreryEnabled ? s.orreryBearing : active.azimuth)}>
            <path d="M0 -154L-6 -139L0 -142L6 -139Z" fill="#93fff1" stroke="#092222" stroke-width="1.6"/>
          </g>
          <g transform=${rotate(meridian)}>
            <path d=${driver} fill="#0009" transform="translate(2 2)"/>
            <path d=${driver} fill="url(#brass)" stroke="#412a17" stroke-width=".9"/>
            <circle r="34" fill="#58381e" stroke="#f8da9a" stroke-width=".65"/>
            <path d=${radial} stroke="#d8a459" stroke-width="3"/>
            <path d="M0 -36L-4 -25H4Z" fill="#fff0c2"/>
          </g>
          ${[0, 90, 180, 270].map(
            (a) => svg`<g transform=${'translate(' + point(52, a) + ') ' + rotate(11.25 - 3 * meridian)}>
            <path d=${pinion} fill="#05110f" transform="translate(1 1)"/>
            <path d=${pinion} fill="url(#bronze)" stroke="#58331c" stroke-width=".6"/>
            <path d=${pips} stroke="#58331c" stroke-width="2.4"/>
            <circle r="3.2" fill="url(#pin)" stroke="#563624"/>
          </g>`,
          )}
          ${bodies.map(body => hand(body, active === body))}
          ${bodies.map(body => symbol(body, active === body))}
          ${moonFace(f)}
        </svg>
        <input type="range" min=${min} max=${max} step=${step} .value=${String(this.bearing)}
          aria-label="Turn sky compass" aria-valuetext=${this.bearing.toFixed(1) + (s.orreryEnabled ? '° north bearing' : `° ${active.name} azimuth`)}
          data-tip=${rimHint} aria-description=${rimHint}
          @input=${(e: Event) => this.turn((e.currentTarget as HTMLInputElement).valueAsNumber)}
          @pointerdown=${(e: PointerEvent) => this.start(e, 'rim', active.id)}/>
        ${repeat(bodies, body => body.id, marker)}
        <button type="button" class="marker phase" data-body="moon" aria-label="Move Moon from phase disc"
          data-tip="Moon phase · Drag left or right to turn the Moon, up or down to change its height."
          @pointerdown=${(e: PointerEvent) => this.start(e, 'phase', 'moon')} @click=${() => this.select('moon')}></button>
      </div>
      <div class="subject" style=${`--arm:${active.color}`}>
        <strong>${active.label}</strong><span>${direction}</span>
      </div>
      <div class="event">${
        f.hidden > 0
          ? 'Solar eclipse ' + (100 * f.hidden).toFixed(1) + '%'
          : f.eclipse > 0
            ? 'Lunar shadow ≈ ' + Math.round(f.eclipse * 100) + '%'
            : active.status === 'Radius off' ? 'Raise radius to show the disc'
              : active.status === 'Light off' ? active.id === 'sun' ? 'Raise Sunlight in SunO)))' : 'Raise brightness to show the light'
                : s.orreryEnabled ? 'Rim · North ' + signed(s.orreryBearing) + '°' : 'Drag a body to turn it'
      }</div>
      <table aria-label="Sky positions">
        <thead><tr><th scope="col">Body</th><th scope="col">Azimuth</th><th scope="col">Altitude</th><th scope="col">Lit face</th></tr></thead>
        <tbody>${repeat(bodies, body => body.id, row)}</tbody>
      </table>
    `
  }
}
customElements.define('orrery-compass', OrreryCompass)
