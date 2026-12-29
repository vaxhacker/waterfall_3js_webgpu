import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing, svg, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { wrapDegrees } from '@waterfallsim/studio/scene/orrery'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Body } from '@waterfallsim/studio/scene/sky-edit'
import { cameraEdge, fromDisc, toDisc } from '@waterfallsim/studio/scene/sky-projection'
import type { SkyCamera } from '@waterfallsim/studio/scene/sky-state'
import { ConsoleControl } from '@waterfallsim/studio/ui/console-control'
import { emit } from '@waterfallsim/studio/ui/events'
import { bezel, bezelDefs, horizonLine, hourHand, nameplate, parallels, pointer, trim, type DialView } from '@waterfallsim/studio/ui/orrery-bezel'
import { bodyModel, readSky, signed, type SkyMark } from '@waterfallsim/studio/ui/orrery-positions'
import { arc, diamond, jewel, metals, place, polar, rotate, ticks, times } from '@waterfallsim/studio/ui/round-parts'
import { Settle } from '@waterfallsim/studio/ui/settle'
import '@waterfallsim/studio/ui/sky-body'
import part from './styles/console-part.css'
import styles from './styles/orrery-dial.css'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

/** One path for each body, so no two centers meet in a conjunction. The
 * distances mean nothing. */
const tracks: Readonly<Record<Body, number>> = { moon: 105, B: 128, sun: 151, C: 176, planet: 201, lunar: 224 }
/** Where the glass over the horizon view ends and its metal rim begins. */
const glassEdge = 279
export type Reading = 'azimuth' | 'altitude' | 'time'
type Kind = 'turn' | 'place' | 'lift' | 'wind'
type Grab = {
  id: number
  kind: Kind
  body: Body
  start: { x: number, y: number }
  /** From the pointer to the body in the horizon view. */
  offset: { x: number, y: number }
  last: number
  goal: number
  altitude: number
  moved: boolean
  /** Pressed on the open face, not on a body or a grip. */
  open: boolean
  /** Pressed on the rim around the sky, where no body can be. */
  rim: boolean
}

/** The face of the clock around the live falls. It draws the sky and reports
 * what a hand does to it: `turn-body`, `lift-body`, `place-body` and
 * `wind-clock`, between `drag-start` and `drag-end` or `drag-cancel`. A click
 * is `pick-body`, `use-reading` or `press-face`. It never writes a setting. */
export class OrreryDial extends ConsoleControl {
  static override properties = {
    ...super.properties,
    settings: { attribute: false }, base: { attribute: false }, selected: {}, view: { reflect: true }, used: {}, guides: { type: Boolean, reflect: true }, compact: { type: Boolean, reflect: true },
    camera: { attribute: false }, running: { type: Boolean }, readTime: { attribute: false },
  }
  static override styles = [...super.styles, ...part, ...styles]
  /** The sky on show, after mapping. */
  declare settings: Settings
  /** The sky as set, before mapping. Without it the same one. A body goes
   * where the hand puts it, and what moves it carries it from there. */
  declare base?: Settings | undefined
  declare selected: Body
  declare view: DialView
  /** The reading in use, drawn on the dial as well. */
  declare used?: Reading | undefined
  /** Keep the guide lines lit. */
  declare guides?: boolean
  declare compact: boolean
  declare camera?: SkyCamera | undefined
  declare running?: boolean
  declare readTime?: (() => number) | undefined
  private grab: Grab | undefined
  private seen = ''
  private readonly settle = new Settle(angle => {
    this.renderRoot.querySelector('.trim')?.setAttribute('transform', rotate(angle))
  })

  constructor() {
    super()
    this.selected = 'sun'
    this.view = 'orbit'
    this.compact = false
    new VisibleMeter(this, 80, () => this.moving || this.view === 'observatory' && !!this.camera, () => {
      // A held body stays under the hand while time carries the rest on.
      if (this.grab?.moved) this.follow(this.grab)
      if (this.moving || this.seen !== this.signature()) this.requestUpdate()
    })
  }
  private get moving() {
    const s = this.settings
    return !!this.running && (s.orreryEnabled ? !!s.orreryRate : !!(s.orbitSpeed && s.planet || s.moonSpeed && s.moon))
  }
  private get seconds() { return this.readTime?.() ?? 0 }
  /** Every body where it is set, at this moment of an orbit or a drift. */
  private own() { return readSky(this.base ?? this.settings, this.seconds, this.camera) }
  private get placing() { return this.view === 'observatory' && !this.settings.orreryEnabled }
  /** The clock turns the orbits, so on Manual it is for looking. */
  private get winding() { return this.view === 'clock' && this.settings.orreryEnabled }
  private signature() {
    if (!this.camera || this.view !== 'observatory') return ''
    const { matrixWorld: { elements: m }, projectionMatrix: { elements: p } } = this.camera
    return [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10], p[0], p[5], p[8], p[9]].map(n => (n ?? 0).toFixed(3)).join()
  }

  private at(e: PointerEvent) {
    const { left, top, width, height } = this.getBoundingClientRect()
    return { x: 720 * (e.clientX - left) / width - 360, y: 720 * (e.clientY - top) / height - 360 }
  }
  private down(e: PointerEvent, on?: { body?: Body, grip?: boolean }) {
    // Keep the native range from jumping to a click inside the dial.
    e.preventDefault()
    const at = this.at(e), radius = Math.hypot(at.x, at.y)
    if (!on && radius > 345 || !this.press(e)) return
    const kind: Kind = on?.grip ? 'lift' : this.view === 'clock' ? 'wind' : this.view === 'observatory' ? 'place' : 'turn'
    const body = on?.body ?? this.selected
    const target = e.currentTarget as HTMLElement
    target.focus({ preventScroll: true })
    // The hand takes a body where it is now. The ring and the grip start from where it is set.
    const { sky } = on && !on.grip ? readSky(this.settings, this.seconds) : this.own(), place = sky.bodies[body]
    const spot = toDisc(place.azimuth, place.altitude)
    this.grab = {
      id: e.pointerId, kind, body, start: { x: e.clientX, y: e.clientY }, last: Math.atan2(at.x, -at.y) * 180 / Math.PI,
      goal: kind === 'wind' ? sky.frame.day : place.azimuth, altitude: place.altitude, moved: false, open: !on, rim: !on && kind === 'place' && radius > glassEdge,
      offset: on ? { x: spot.x - at.x, y: spot.y - at.y } : { x: 0, y: 0 },
    }
  }
  private move(e: PointerEvent) {
    const g = this.grab
    if (!g) return this.approach(e)
    if (g.id !== e.pointerId) return
    if (!g.moved) {
      if (Math.hypot(e.clientX - g.start.x, e.clientY - g.start.y) < (e.pointerType === 'touch' ? 9 : 6)) return
      if (g.kind === 'place' && (g.rim || !this.placing) || g.kind === 'wind' && !this.winding) return
      g.moved = true
      if (!g.open && g.kind !== 'lift') emit(this, 'pick-body', { id: g.body, dragging: true })
      emit(this, 'use-reading', g.kind === 'wind' ? 'time' : g.kind === 'lift' ? 'altitude' : 'azimuth')
      emit(this, 'drag-start', undefined)
    }
    const at = this.at(e)
    if (g.kind === 'place') {
      const p = fromDisc(at.x + g.offset.x, at.y + g.offset.y)
      g.goal = p.azimuth
      g.altitude = p.altitude
    } else {
      // Too near the center an angle means nothing.
      if (Math.hypot(at.x, at.y) < 20) return
      const angle = Math.atan2(at.x, -at.y) * 180 / Math.PI
      const turn = wrapDegrees(angle - g.last) * (e.shiftKey ? .1 : 1)
      g.last = angle
      if (g.kind === 'lift') g.altitude = Math.min(90, Math.max(-90, g.altitude - turn))
      else g.goal += g.kind === 'wind' ? turn / 360 : turn
      this.settle.nudge(turn * 1.3)
    }
    this.follow(g)
  }
  private follow(g: Grab) {
    if (g.kind === 'wind') emit(this, 'wind-clock', g.goal)
    else if (g.kind === 'lift') emit(this, 'lift-body', { id: g.body, altitude: g.altitude })
    else if (g.kind === 'place') emit(this, 'place-body', { id: g.body, azimuth: g.goal, altitude: g.altitude })
    else emit(this, 'turn-body', { id: g.body, azimuth: wrapDegrees(g.goal) })
  }
  private up(e: PointerEvent) {
    const g = this.grab
    if (!g || g.id !== e.pointerId) return
    this.stop()
    if (g.moved) return
    if (!g.open) {
      if (g.kind !== 'lift') emit(this, 'pick-body', { id: g.body })
    } else if (g.kind === 'place' && this.placing && !g.rim) emit(this, 'press-face', { id: g.body, ...fromDisc(this.at(e).x, this.at(e).y) })
    else emit(this, 'press-face', undefined)
  }
  protected override stop(cancel = false) {
    const g = this.grab
    if (!g) return
    this.grab = undefined
    this.release(g.moved, cancel)
    // What moves the body takes it over again.
    if (g.moved) this.requestUpdate()
  }
  /** Bring up the guides as the hand comes near them. */
  private approach(e: PointerEvent) {
    const { x, y } = this.at(e), r = Math.hypot(x, y)
    const near = e.pointerType !== 'touch' && (this.view === 'observatory' ? r < glassEdge : this.view === 'clock' ? this.winding && r > 225 && r < 345 : Math.abs(r - tracks[this.selected]) < 67)
    this.toggleAttribute('near', near)
  }
  private key(e: KeyboardEvent, body = this.selected, grip = false) {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    const x = +(e.key === 'ArrowRight') - +(e.key === 'ArrowLeft'), y = +(e.key === 'ArrowUp') - +(e.key === 'ArrowDown')
    const page = +(e.key === 'PageUp') - +(e.key === 'PageDown'), edge = +(e.key === 'End') - +(e.key === 'Home')
    if (!(x || y || (page || edge) && (grip || e.currentTarget instanceof HTMLInputElement))) return
    this.keyStep(e, () => {
      const { sky } = this.own(), now = sky.bodies[body], by = e.shiftKey ? 10 : 1
      if (this.view === 'clock') {
        if (!this.winding) return
        emit(this, 'use-reading', 'time')
        emit(this, 'wind-clock', edge ? (edge < 0 ? 0 : 365) : sky.frame.day + page + (x + y) * by / 144)
      } else {
        if (body !== this.selected) emit(this, 'pick-body', { id: body, dragging: true })
        // Both pairs of arrows operate the altitude slider. The ring also
        // handles the range's native Page, Home and End keys under the hand.
        const lift = grip || !!y, step = (x + y) * by * .1
        emit(this, 'use-reading', lift ? 'altitude' : 'azimuth')
        if (lift) {
          const altitude = edge ? edge * 90 : now.altitude + step + page
          emit(this, 'lift-body', { id: body, altitude: Math.min(90, Math.max(-90, altitude)) })
        } else emit(this, 'turn-body', { id: body, azimuth: edge ? edge * 180 : wrapDegrees(now.azimuth + step + page * 36) })
      }
      this.settle.nudge((x + y + page) * 4)
    })
  }
  protected override willUpdate(changed: PropertyValues) {
    super.willUpdate(changed)
    if (this.hasUpdated && changed.has('scene')) {
      this.settle.stop()
      this.removeAttribute('near')
    }
    // Picking a body is itself the first step of a drag. An unrelated
    // selection, for example a jump from Search, must release the old one.
    if (changed.has('selected') && this.grab && this.selected !== this.grab.body) this.retire()
  }
  override disconnectedCallback() {
    this.settle.stop()
    super.disconnectedCallback()
  }

  /** Dotted lines and the camera's frame over the horizon view. */
  private horizon() {
    const line = (points: readonly { azimuth: number, altitude: number }[]) => {
      let path = '', last: { x: number, y: number } | undefined
      for (const p of points) {
        const to = toDisc(p.azimuth, p.altitude)
        path += (last && Math.hypot(to.x - last.x, to.y - last.y) < 160 ? 'L' : 'M') + `${to.x.toFixed(1)} ${to.y.toFixed(1)}`
        last = to
      }
      return path
    }
    const meridians = [-180, -90, 0, 90, 180].map(azimuth => line(times(37, i => ({ azimuth, altitude: 90 - i * 5 })))).join('')
    const edge = this.camera ? cameraEdge(this.camera, 24) : []
    const spots = edge.map(p => toDisc(p.azimuth, p.altitude))
    // A bracket turns the corner along the two edges of the picture.
    const corner = (i: number) => {
      const c = spots[i * 24], along = [spots[(i * 24 + 3) % 96], spots[(i * 24 + 93) % 96]]
      if (!c) return ''
      const ends = along.map(p => {
        if (!p) return c
        const length = Math.hypot(p.x - c.x, p.y - c.y)
        return length > 160 || !length ? c : { x: c.x + (p.x - c.x) * 18 / length, y: c.y + (p.y - c.y) * 18 / length }
      })
      return `M${ends[0]!.x.toFixed(1)} ${ends[0]!.y.toFixed(1)}L${c.x.toFixed(1)} ${c.y.toFixed(1)}L${ends[1]!.x.toFixed(1)} ${ends[1]!.y.toFixed(1)}`
    }
    return svg`<g class="grid" fill="none"><path d=${parallels + meridians} stroke="#dfe6df" stroke-width=".95" stroke-dasharray="3 6"/>
        <path d=${edge.length ? line([...edge, edge[0]!]) : ''} stroke="#92dcef" stroke-width="1.4"/>
        <path d=${times(37, k => { const { x } = toDisc((k - 18) * 10, 0), l = k % 3 ? 2.6 : 6; return `M${x.toFixed(1)} ${-l}V${l}` }).join('')} stroke="#ebc987" stroke-width="1.1"/></g>
      <path class="frame" d=${[0, 1, 2, 3].map(corner).join('')} fill="none" stroke="#92dcef" stroke-width=${this.compact ? 3.2 : 2.2}/>${horizonLine}`
  }
  private sight(altitude: number, live: number) {
    const a = 90 - altitude, tip = polar(263, a)
    return svg`<g fill="none"><path d=${arc(263, 0, 180)} stroke="#05111c" stroke-width="10" opacity=".4"/><path d=${arc(263, 0, 180)} stroke="#f2ce8e" stroke-width="1.3"/>
      <path d=${ticks(267, times(37, i => i * 5).filter(i => i % 15), 5) + ticks(267, times(13, i => i * 15), 11)} stroke="#ebc987" stroke-width="1.25"/>
      ${Math.abs(a - 90) > .1 ? svg`<path d=${arc(263, 90, a)} stroke="#92dcef" stroke-width="3"/>` : nothing}
      ${Math.abs(live - altitude) > .3 ? svg`<path class="swing" data-lift d=${arc(263, a, 90 - live)} stroke-width="3"/>` : nothing}</g>
      <path d=${diamond(6, 3, 262)} fill="#ebc987"/><g transform=${`translate(${tip.x.toFixed(2)} ${tip.y.toFixed(2)})`}>${jewel(this.compact ? 15 : 11)}</g>`
  }
  private marks(active: SkyMark, set: SkyMark) {
    const { view, used, compact } = this, a = active.azimuth
    if (view === 'orbit') {
      const r = tracks[active.id], home = set.azimuth, away = wrapDegrees(a - home), carried = Math.abs(away) > .3
      return svg`<g class="guide" ?data-lit=${used === 'azimuth'} fill="none"><circle r=${r} stroke="#e6cf9d" stroke-width="1.1" opacity=".45"/>
          <g transform=${rotate(a)}><path d=${arc(r, -37, 37)} stroke="#ffecbd" stroke-width="2"/>
          ${[-1, 1].map(k => svg`<path d="M-6 3 0-3 6 3" stroke="#fff3d5" stroke-width="1.8" transform=${`${place(r, k * 37)} ${rotate(k * 127)}`}/>`)}</g></g>
        <g transform=${rotate(a)}>${active.on ? pointer : svg`<path d=${diamond(6, 10, 0, -282)} fill="#ebc987"/>`}</g>
        ${carried ? svg`<path class="swing" d=${arc(289, home, home + away)} stroke-width="2.4"/>
          <path class="home" d=${diamond(5.5, 8, 0, -289)} transform=${rotate(home)}/>`
          : used === 'azimuth' && Math.abs(home) > .1 ? svg`<path d=${arc(289, 0, home)} fill="none" stroke="#92dcef" stroke-width="2"/>` : nothing}
        ${used === 'azimuth' ? svg`<g transform=${place(280, home)}>${jewel(compact ? 14 : 10)}</g>` : nothing}
        ${used === 'altitude' ? this.sight(set.altitude, active.altitude) : nothing}`
    }
    if (view === 'observatory') {
      const { x, y } = toDisc(a, active.altitude), home = toDisc(set.azimuth, set.altitude), carried = Math.hypot(x - home.x, y - home.y) > .6
      return svg`${carried ? svg`<path class="swing" d=${`M${home.x.toFixed(1)} ${home.y.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`} stroke-width="2.4"/>
          <path class="home" d=${diamond(5.5, 8, home.x, home.y)}/>` : nothing}<g class=${used ? '' : 'guide'}><path d=${`M${x.toFixed(1)} ${y.toFixed(1)}V0`} stroke="#ebc987" stroke-width="1.2" stroke-dasharray="3 5"/>
        <path d=${diamond(4, 6, x)} fill="#ebc987"/></g>`
    }
    return nothing
  }

  protected override render() {
    const s = this.settings, { view, compact } = this, seconds = this.seconds
    this.seen = this.signature()
    const { sky, marks: live } = readSky(s, seconds, this.camera), own = this.own(), day = own.sky.frame.day
    // A body in the hand stands where the hand sets it.
    const held = this.grab?.moved && this.grab.kind !== 'wind' ? this.grab.body : undefined
    const marks = live.map((mark, i) => mark.id === held ? own.marks[i] ?? mark : mark)
    const active = marks.find(({ id }) => id === this.selected), set = own.marks.find(({ id }) => id === this.selected)
    if (!active || !set) throw Error('Missing celestial body')
    const clock = view === 'clock', plan = view !== 'observatory'
    // The chosen body is drawn and reached on top in a conjunction. Its place
    // in the list stays, because a button that moves loses the hand and the keyboard.
    const stack = marks.filter(({ id, on }) => on || id === this.selected && !clock)
    const how = clock && !this.winding ? 'On Manual the clock is for looking. Switch to In orbit to wind it.' : clock ? 'One turn is one model day. Arrow keys wind ten minutes, Shift an hour and forty, Page keys a day and Home returns to day zero.'
      : this.placing ? 'Press the sky to put the body there, or drag it.' : view === 'observatory' ? 'In orbit the sky is for looking. Switch to Manual to place a body.'
      : sky.orbit ? 'Drag to move the body along its orbit.' : 'Drag to turn the body around the pool.'
    const hint = clock ? how : `${how} Arrow keys move it by a tenth of a degree and Shift by a whole one. Escape cancels a drag.`
    const label = clock ? 'Wind the celestial clock' : view === 'orbit' ? `Turn ${active.name}` : `Place ${active.name} in the sky`
    return html`<svg viewBox="-360 -360 720 720" aria-hidden="true"><defs>${metals}${bezelDefs}</defs>
        ${plan ? nothing : this.horizon()}${bezel(view, compact)}<g class="trim">${trim}</g>${compact ? nameplate.compact : nameplate.wide}
        ${this.marks(active, set)}</svg><span id="how" hidden>${this.describe(hint)}</span>
      <!-- Described by hidden text, so the app's hover hint never covers the falls. -->
      <input type="range" class="ring" min=${clock ? -365 : -180} max=${clock ? 365 : 180} step="any" .value=${String(clock ? day : set.azimuth)}
        ?data-idle=${clock ? !this.winding : !plan && !this.placing} aria-disabled=${clock && !this.winding ? 'true' : nothing} ?data-place=${this.placing} aria-label=${label} aria-describedby="how"
        aria-valuetext=${clock ? `Day ${signed(day, 3)}` : `${signed(set.azimuth)}° bearing, ${signed(set.altitude)}° altitude`}
        @input=${(e: Event) => {
          if (this.grab || clock && !this.winding) return
          const to = (e.currentTarget as HTMLInputElement).valueAsNumber
          if (clock) emit(this, 'wind-clock', to)
          else emit(this, 'turn-body', { id: active.id, azimuth: to })
        }}
        @touchstart=${(e: TouchEvent) => e.preventDefault()} @pointerdown=${(e: PointerEvent) => this.down(e)} @pointermove=${this.move}
        @pointerup=${this.up} @pointerleave=${() => { if (!this.grab) this.removeAttribute('near') }}
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.key(e))}>
      ${repeat(stack, ({ id }) => id, mark => {
        const at = plan ? polar(tracks[mark.id], mark.azimuth) : toDisc(mark.azimuth, mark.altitude), chosen = mark.id === active.id
        const style = `left:${(50 + at.x / 7.2).toFixed(3)}%;top:${(50 + at.y / 7.2).toFixed(3)}%${chosen ? ';z-index:1' : ''}`
        const m = bodyModel(s, mark, sky)
        const model = html`<sky-body .star=${mark.star} .surface=${m.surface} .tone=${m.tone} .lit=${mark.light} .right=${m.right} .flat=${m.flat}
          .turn=${m.turn} .tilt=${m.tilt} .rings=${m.rings} .clouds=${m.clouds} .tint=${m.tint} .scale=${m.scale} .off=${!mark.on} .chosen=${chosen && !clock}></sky-body><span id=${`state-${mark.id}`} hidden>${mark.state}.</span>`
        if (clock) return html`<span class="body" data-body=${mark.id} style=${style}>${model}</span>`
        return html`<button type="button" class="body" data-body=${mark.id} style=${style} aria-pressed=${chosen} ?data-off=${!mark.on}
          ?data-still=${view === 'observatory' && !this.placing}
          aria-label=${`${view === 'orbit' ? 'Turn' : this.placing ? 'Place' : 'Inspect'} ${mark.label}`} aria-describedby=${`state-${mark.id} how`}
          @pointerdown=${(e: PointerEvent) => this.down(e, { body: mark.id })} @pointermove=${this.move} @pointerup=${this.up} @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.key(e, mark.id))}
          @click=${(e: MouseEvent) => { if (!e.detail) emit(this, 'pick-body', { id: mark.id }) }}>${model}</button>`
      })}
      ${view === 'orbit' && this.used === 'altitude' ? html`<button type="button" class="grip" role="slider" aria-label=${`${active.name} altitude`}
        aria-describedby="how" aria-valuemin="-90" aria-valuemax="90" aria-valuenow=${set.altitude.toFixed(1)}
        style=${(({ x, y }) => `left:${50 + x / 7.2}%;top:${50 + y / 7.2}%`)(polar(263, 90 - set.altitude))}
        @pointerdown=${(e: PointerEvent) => this.down(e, { body: active.id, grip: true })} @pointermove=${this.move} @pointerup=${this.up} @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.key(e, active.id, true))}></button>` : nothing}
      ${clock ? html`<svg class="hand" viewBox="-360 -360 720 720" aria-hidden="true"><defs>${metals}</defs>
        <g transform=${rotate((day - Math.floor(day)) * 360)}>${hourHand}</g>${jewel(10)}</svg>` : nothing}`
  }
}
customElements.define('orrery-dial', OrreryDial)
