import { html, LitElement, nothing, svg } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { wrapDegrees } from '../sim/orrery'
import { planAngle, steerPlan } from '../sim/orrery-plan'
import type { VideoFeed } from '../gpu/video-monitor'
import { fallsCrop, wholeScene } from '../sim/scene-crop'
import type { Parameter, Settings } from '../sim/settings'
import { setClock } from '../sim/sky-clock'
import type { Body, SkyEdit } from '../sim/sky-edit'
import { skyAt, type Sky, type SkyCamera } from '../sim/sky-state'
import { emit } from './events'
import { foundation } from './foundation'
import { epicycle, litDisc, meridianRing, plate, point, rim, rotate, scaleRing, spot, tracks } from './orrery-plate'
import { readSky, signed, type SkyMark } from './orrery-positions'
import { requiredElements } from './required-element'
import './scene-glass'
import { Settle } from './settle'
import { VisibleMeter } from './visible-meter'
import styles from './styles/orrery-dial.css'

const deg = Math.PI / 180
type Spot = { x: number, y: number }
type Placed = SkyMark & { angle: number, at: Spot }
type Grab = {
  pointer: number
  target: HTMLElement
  /** The ring winds the clock or turns the selected body. */
  kind: 'body' | 'clock'
  body: Body
  center: Spot
  last: number
  /** Where the hand has pulled to: degrees on the dial, or a model day. */
  goal: number
  moved: boolean
  origin: Spot
  orbit: boolean
  original: SkyEdit
}
const keys = (edit: SkyEdit) => Object.keys(edit) as Parameter[]

const metals = { sun: 'gilt', B: 'copper', C: 'steel', planet: 'enamel', moon: 'silver', lunar: 'pearl' } as const
const rays = Array.from({ length: 12 }, (_, i) => `M${point(9.8, i * 30)}L${point(i % 2 ? 11.6 : 13.2, i * 30)}`).join('')

/** A turned bead for each body. The Moon is a two-tone ball showing the
 * part that is lit. A body the scene does not draw is an empty setting. */
function bead(mark: SkyMark, s: Settings) {
  const { id, on, star, color, light } = mark
  if (!on) return svg`<circle r="6.5" fill="#0c0908" stroke=${color} stroke-width="1.1" stroke-dasharray="2.4 2"/>`
  const r = id === 'moon' || id === 'planet' ? 8.6 : id === 'sun' || id === 'lunar' ? 9 : 8
  return svg`<circle r=${r + .8} cx=".8" cy="1.5" fill="#000" opacity=".55"/>
    ${id === 'sun' ? svg`<path d=${rays} stroke="#f2c766" stroke-width="1.3" stroke-linecap="round"/>` : nothing}
    ${id === 'planet' && s.rings > 0 ? svg`<path d="M-13 4.4A13.7 4 -19 0 1 13-4.4" stroke="#e9cf94" stroke-width="1.3" fill="none"/>` : nothing}
    ${id === 'moon' ? svg`<circle r=${r} fill="#2a2724" stroke="#a9adb2" stroke-width=".7"/>${litDisc(r - .4, light, 'url(#silver)')}`
      : svg`<circle r=${r} fill=${`url(#${metals[id]})`} stroke="#120c07" stroke-width=".5"/>`}
    ${id === 'planet' && s.rings > 0 ? svg`<path d="M-13 4.4A13.7 4 -19 0 0 13-4.4" stroke="#f6e3ae" stroke-width="1.3" fill="none"/>` : nothing}
    ${star && id !== 'sun' ? svg`<text y="3.7" text-anchor="middle" font-size="10.5" font-weight="700" fill="#1a0e08">${id}</text>` : nothing}`
}

/** An arm from the arbor to its body, with a short counterweight. */
const arm = (length: number) => `M-1.3 0L-.7 ${-length}H.7L1.3 0L2.1 14A2.3 2.3 0 0 1-2.1 14Z`

/** The plan of the sky on a brass and ebony dial. Pegged by hand, each body
 * sits in a ring of holes. With orbits engaged an arm carries it along its
 * path. Navigation and selection write nothing. A drag edits one body. */
export class OrreryDial extends LitElement {
  static override properties = {
    settings: { attribute: false }, base: { attribute: false }, selected: {}, clock: { type: Boolean },
    running: { type: Boolean }, readTime: { attribute: false }, camera: { attribute: false }, watchVideo: { attribute: false },
  }
  static override styles = [...foundation, styles]
  /** The sky as drawn, after mapping. */
  declare settings: Settings
  /** The authored values an edit starts from. */
  declare base?: Settings
  declare selected: Body
  /** Print the ring in hours and wind the celestial day with it. */
  declare clock?: boolean
  declare running?: boolean
  declare readTime?: () => number
  /** The scene behind the dial, and the camera that finds the falls in it. */
  declare watchVideo?: VideoFeed | undefined
  declare camera?: SkyCamera | undefined
  private readonly cut = (shape: number) => this.camera ? fallsCrop(this.camera, shape, 1.6) : wholeScene
  private grab?: Grab
  private readonly settle = new Settle(angle => {
    this.renderRoot.querySelector('.trim')?.setAttribute('transform', rotate(angle))
  })
  private get source() { return this.base ?? this.settings }
  private get seconds() { return this.readTime?.() ?? 0 }

  constructor() {
    super()
    this.selected = 'sun'
    new VisibleMeter(this, 80, () => !!this.running && (this.settings.orreryEnabled
      ? !!this.settings.orreryRate
      : !!(this.settings.orbitSpeed && this.settings.planet || this.settings.moonSpeed && this.settings.moon)), () => {
      // A held body stays under the finger while time carries the rest on.
      if (this.grab?.moved) this.follow(this.grab)
      this.requestUpdate()
    })
  }
  private select(body: Body) {
    if (this.selected !== body) emit(this, 'select-body', body)
  }
  private apply(patch: SkyEdit) {
    const s = this.source
    for (const key of keys(patch)) if (s[key] === patch[key]) delete patch[key]
    if (keys(patch).length) emit(this, 'tune', patch)
  }

  private spotOf(s: Settings, id: Body, sky: Sky): Spot {
    const angle = planAngle(s, id, sky)
    if (id === 'planet' && sky.orbit && s.orrerySolar) {
      const sun = this.spotOf(s, 'sun', sky), { x, y } = spot(epicycle, angle)
      return { x: sun.x + x, y: sun.y + y }
    }
    return spot(tracks[id], angle)
  }
  private point(e: PointerEvent): Spot {
    const { left, top, width, height } = requiredElements(this.renderRoot)('.wheel').getBoundingClientRect()
    return { x: 400 * (e.clientX - left) / width - 200, y: 400 * (e.clientY - top) / height - 200 }
  }
  private start(e: PointerEvent, body?: Body) {
    // Keep the native range from jumping to a click inside the dial. Chrome
    // also moves it on touchstart, which the input cancels by itself.
    e.preventDefault()
    if (this.grab || !e.isPrimary || e.button !== 0) return
    const at = this.point(e)
    const orbit = this.source.orreryEnabled
    // The input covers the whole wheel. Only the enamel and ebony rings turn.
    if (!body && (Math.hypot(at.x, at.y) < rim.dial || this.clock && !orbit)) return
    const target = e.currentTarget as HTMLElement
    target.focus({ preventScroll: true })
    if (body) this.select(body)
    if (body && this.clock) return
    const id = body ?? this.selected, s = this.source, sky = skyAt(s, this.seconds)
    const center = id === 'planet' && sky.orbit && s.orrerySolar && body ? this.spotOf(s, 'sun', sky) : { x: 0, y: 0 }
    target.setPointerCapture(e.pointerId)
    this.grab = {
      pointer: e.pointerId, target, body: id, center, origin: at, moved: false, orbit, original: {},
      kind: this.clock ? 'clock' : 'body', last: Math.atan2(at.x - center.x, center.y - at.y) / deg,
      goal: this.clock ? sky.frame.day : planAngle(s, id, sky),
    }
    window.addEventListener('blur', this.cancel)
  }
  private move(e: PointerEvent) {
    const g = this.grab
    if (!g || g.pointer !== e.pointerId) return
    const at = this.point(e)
    if (!g.moved && Math.hypot(at.x - g.origin.x, at.y - g.origin.y) < 2.5) return
    const x = at.x - g.center.x, y = g.center.y - at.y
    if (Math.hypot(x, y) < 5) return
    g.moved = true
    const angle = Math.atan2(x, y) / deg
    const turn = wrapDegrees(angle - g.last) * (e.shiftKey ? .1 : 1)
    g.last = angle
    g.goal += g.kind === 'clock' ? turn / 360 : turn
    this.follow(g)
    this.settle.nudge(turn * 1.3)
  }
  private follow(g: Grab) {
    const s = this.source, seconds = this.seconds
    const patch = g.kind === 'clock' ? setClock(s, seconds, g.goal)
      : steerPlan(s, g.body, skyAt(s, seconds), g.goal, seconds)
    for (const key of keys(patch)) g.original[key] ??= s[key]
    this.apply(patch)
  }
  /** A slider set by assistive technology arrives as one value. */
  private slide(value: number) {
    const s = this.source, seconds = this.seconds
    this.apply(this.clock ? setClock(s, seconds, value) : steerPlan(s, this.selected, skyAt(s, seconds), value, seconds))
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
    if (e.key === 'Escape' && this.grab) {
      this.cancel()
      e.preventDefault()
      e.stopPropagation()
      return
    }
    if (this.grab || e.ctrlKey || e.altKey || e.metaKey) return
    const id = (e.target as HTMLElement).dataset.body as Body | undefined
    const move = +(e.key === 'ArrowRight' || e.key === 'ArrowUp') - +(e.key === 'ArrowLeft' || e.key === 'ArrowDown')
    const page = +(e.key === 'PageUp') - +(e.key === 'PageDown')
    const s = this.source, seconds = this.seconds
    if (this.clock && !id) {
      if (!s.orreryEnabled || !(move || page || e.key === 'Home')) return
      const sky = skyAt(s, seconds)
      this.apply(setClock(s, seconds, e.key === 'Home' ? 0 : sky.frame.day + page + move * (e.shiftKey ? 1 / 240 : 1 / 24)))
    } else {
      if (!move || this.clock) return
      const body = id ?? this.selected
      this.select(body)
      const sky = skyAt(s, seconds)
      this.apply(steerPlan(s, body, sky, planAngle(s, body, sky) + move * (e.shiftKey ? .1 : 1), seconds))
    }
    this.settle.nudge(move * 4)
    e.preventDefault()
    e.stopPropagation()
  }
  protected override updated() {
    const g = this.grab
    if (g && (g.orbit !== this.source.orreryEnabled || (g.kind === 'clock') !== !!this.clock ||
      g.kind === 'body' && g.body !== this.selected)) this.release()
  }
  override disconnectedCallback() {
    this.release()
    this.settle.stop()
    super.disconnectedCallback()
  }

  /** Where the path comes closest and where it climbs through the plane of
   * the year, marked for the one selected orbit. */
  private apsides(s: Settings, id: Body, center: Spot) {
    if (id !== 'moon' && id !== 'planet') return nothing
    const name = id === 'moon' ? 'Moon' : 'Planet'
    const node = s[`orrery${name}Node`], back = s[`orrery${name}Inclination`] > 90 ? -1 : 1
    const r = id === 'planet' && s.orrerySolar ? epicycle : tracks[id]
    return svg`<g class="apsides" transform=${`translate(${center.x.toFixed(2)} ${center.y.toFixed(2)})`} fill="#f6e3ae">
      <path d="M0-3.2L2.3 0 0 3.2-2.3 0Z" transform=${`translate(${point(r, -node)}) ${rotate(-node)}`}/>
      ${s[`orrery${name}Ecc`] ? svg`<circle r="1.9" transform=${`translate(${point(r, -(node + back * s[`orrery${name}Peri`]))})`}/>` : nothing}
    </g>`
  }

  protected override render() {
    const s = this.settings, seconds = this.seconds
    const { sky, marks } = readSky(s, seconds)
    const orbit = sky.orbit
    const bodies: Placed[] = marks.filter(mark => mark.on || mark.id === this.selected || !mark.star && mark.id !== 'lunar')
      .map(mark => ({ ...mark, angle: planAngle(s, mark.id, sky), at: this.spotOf(s, mark.id, sky) }))
    // The selected body is drawn and reached on top in a conjunction.
    const stack = [...bodies].sort((a, b) => +(a.id === this.selected) - +(b.id === this.selected))
    const active = bodies.find(({ id }) => id === this.selected)
    if (!active) throw Error('Missing celestial body')
    const sun = this.spotOf(s, 'sun', sky)
    const solar = !!orbit && s.orrerySolar
    const day = sky.frame.day
    const pointer = this.clock ? (day - Math.floor(day)) * 360 : active.angle
    const winds = !!this.clock && !!orbit
    const how = orbit ? 'Drag it along its orbit.' : 'Drag it around the pool.'
    const hint = `${how} Arrow keys move it by 1° and Shift by 0.1°. Escape cancels a drag.`
    const ringLabel = this.clock ? 'Wind the celestial clock' : `Turn ${active.label}`
    const ringHint = this.clock
      ? orbit ? 'Drag the ring. One turn is one model day. Arrow keys wind one hour, Shift six minutes, Page keys one day and Home returns to day zero.'
        : 'Engage the orbits to run the celestial clock.'
      : `${orbit ? 'Drag the ring to move this body along its orbit.' : 'Drag the ring to turn this body around the pool.'} Shift for finer movement. Escape cancels.`
    const track = (mark: Placed) => {
      const around = solar && mark.id === 'planet'
      const r = around ? epicycle : tracks[mark.id]
      const chosen = mark === active
      return svg`<circle r=${r} cx=${around ? sun.x.toFixed(2) : 0} cy=${around ? sun.y.toFixed(2) : 0}
        class=${orbit ? 'path' : 'pegs'} pathLength=${orbit ? nothing : 360} ?data-active=${chosen}/>`
    }
    return html`<div class="wheel" ?data-orbit=${!!orbit} @pointermove=${this.move} @pointerup=${this.release}
        @lostpointercapture=${this.release} @pointercancel=${this.cancel} @keydown=${this.key}>
      <scene-glass .watchVideo=${this.watchVideo} .cut=${this.cut}></scene-glass>
      <svg viewBox="-200 -200 400 400" aria-hidden="true">
        ${plate}${scaleRing(this.clock ? 'hours' : orbit ? 'longitude' : 'bearing')}
        <g class="trim">${meridianRing(sky.frame.meridian)}</g>
        <g class="tracks" fill="none">${bodies.map(track)}</g>
        ${orbit ? this.apsides(s, active.id, solar && active.id === 'planet' ? sun : { x: 0, y: 0 }) : nothing}
        ${orbit ? stack.map(mark => {
          if (solar && mark.id === 'planet') return svg`<path class="crank" d=${`M${sun.x.toFixed(2)} ${sun.y.toFixed(2)}L${mark.at.x.toFixed(2)} ${mark.at.y.toFixed(2)}`}/>`
          return svg`<g transform=${rotate(mark.angle)} class="arm" ?data-active=${mark === active}>
            <path d=${arm(tracks[mark.id])} transform="translate(1 1.4)" fill="#000" opacity=".5"/>
            <path d=${arm(tracks[mark.id])} fill="url(#brass)" stroke="#2f1e0b" stroke-width=".3"/></g>`
        }) : nothing}
        ${winds ? svg`<g transform=${rotate(pointer)} class="hour">
          <path d="M-1.7 0L-.45-139 0-145 .45-139 1.7 0 1.1 20H-1.1Z" fill="#000" opacity=".5" transform="translate(1.2 1.6)"/>
          <path d="M-1.7 0L-.45-139 0-145 .45-139 1.7 0 1.1 20H-1.1Z" fill="#4c74ab" stroke="#152540" stroke-width=".4"/>
        </g>` : nothing}
        ${stack.map(mark => svg`<g transform=${`translate(${mark.at.x.toFixed(2)} ${mark.at.y.toFixed(2)})`} class="bead" ?data-off=${!mark.on}>
          ${mark === active && !this.clock ? svg`<circle r="15" fill="none" stroke=${mark.color} stroke-width="1.2"/>` : nothing}${bead(mark, s)}</g>`)}
        ${this.clock && !orbit ? nothing : svg`<g transform=${rotate(pointer)} class="cursor">
          <path d="M-6-170H6L4.5-145H-4.5Z" fill="#fffdf3" fill-opacity=".2" stroke="url(#brass)" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M0-168.5V-146" stroke=${this.clock ? '#2b5288' : '#a3271b'} stroke-width="1"/>
        </g>`}
      </svg>
      <input type="range" min=${this.clock ? -365 : -180} max=${this.clock ? 365 : 180} step="any"
        .value=${String(this.clock ? day : active.angle)} ?disabled=${!!this.clock && !orbit}
        aria-label=${ringLabel} data-tip=${ringHint} aria-description=${ringHint}
        aria-valuetext=${this.clock ? `Day ${signed(day, 3)}` : orbit ? `${wrapDegrees(-active.angle).toFixed(1)}° along its path from the equinox` : `${active.angle.toFixed(1)}° bearing`}
        @input=${(e: Event) => this.slide((e.currentTarget as HTMLInputElement).valueAsNumber)}
        @touchstart=${(e: TouchEvent) => e.preventDefault()} @pointerdown=${(e: PointerEvent) => this.start(e)}>
      <i class="face"></i>
      ${repeat(bodies, ({ id }) => id, mark => {
        const help = this.clock ? 'Select to read its place in the sky.' : (mark.on ? '' : mark.state + '. ') + hint
        return html`<button type="button" class="marker" data-body=${mark.id} aria-pressed=${mark === active}
          style=${`left:${(50 + mark.at.x / 4).toFixed(3)}%;top:${(50 + mark.at.y / 4).toFixed(3)}%;--body:${mark.color}`}
          aria-label=${`${this.clock ? 'Select' : 'Move'} ${mark.label}`} aria-description=${help} data-tip=${`${mark.label} · ${help}`}
          @pointerdown=${(e: PointerEvent) => this.start(e, mark.id)} @click=${() => this.select(mark.id)}></button>`
      })}
    </div>`
  }
}
customElements.define('orrery-dial', OrreryDial)
