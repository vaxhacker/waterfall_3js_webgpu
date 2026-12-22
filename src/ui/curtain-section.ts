import { html } from 'lit'
import { designSurface, smooth, type DesignTransit } from '../sim/designer-flow'
import { LIP } from '../sim/nappe'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { clamp, MotionPad } from './motion-pad'
import { requiredElements } from './required-element'
import styles from './styles/curtain-section.css'

const grips = {
  Sheet: { across: 'fallChunks', up: 'airPath', cue: ['Breakup', 'Aeration'],
    help: 'Drag down to keep the water clear for longer, sideways to break the stream into lobes.' },
  Plume: { across: 'plumeSpread', up: 'plumeHeight', cue: ['Spread', 'Height'],
    help: 'Drag up for a taller plume, away from the falls for a wider one.' },
  Rebound: { across: 'toeReach', up: 'toeLift', cue: ['Reach', 'Lift'],
    help: 'Drag up to throw the return spray higher, away from the falls to throw it wider.' },
} as const satisfies Record<string, { across: Parameter; up: Parameter; cue: readonly [string, string]; help: string }>
type Grip = keyof typeof grips
const names = Object.keys(grips) as Grip[]

type Surface = ReturnType<typeof designSurface>
type Point = readonly [x: number, y: number]
const tau = 2 * Math.PI
// The impact is drawn larger than the fall, so its height can be set.
const zoom = 1.9
// Highest return drops, as in returnJet of falls.wgsl.
const restitution = .39
const fit = (key: Parameter, n: number) => {
  const [, min, max] = controls[key]
  return Math.round(clamp(n, min, max) * 100) / 100
}

/** Pixel positions for one state of the falls. The path of the sheet is the
 * Designer's, seen from the side: distance out from the lip against drop. */
function place(s: Settings, surface: Surface, w: number, h: number) {
  const lip = [.29 * w, .13 * h] as const
  const scale = .67 * h / LIP
  const at = (t: number): Point => {
    const { z, drop } = surface.station(t)
    return [lip[0] + Math.min(z * scale, .36 * w), lip[1] + drop * LIP * scale]
  }
  const incoming = 2 * LIP / surface.flight
  const metre = scale * zoom
  const speed = (lift: number) => Math.min(Math.sqrt(6.8 * s.gravity), incoming * restitution * lift)
  return {
    lip, scale, at, foot: at(1), metre,
    // Height of the tallest bank and reach of the widest one.
    plume: [1.35 * metre, 1.1 * metre] as const,
    apex: (lift: number) => speed(lift) ** 2 / (2 * s.gravity) * metre,
    lift: (px: number) => Math.sqrt(2 * s.gravity * Math.max(0, px) / metre) / (incoming * restitution),
  }
}
type Place = ReturnType<typeof place>
// Half of the water has turned white here: the middle of the smoothstep in falls.wgsl.
const whiteAt = (s: Settings) => clamp(.035 + s.airPath / 2, 0, 1)
const breakupStep = (p: Place) => .8 * p.scale
const reboundStep = (p: Place) => Math.max(26, p.apex(1) * 1.4)

function gripAt(grip: Grip, s: Settings, p: Place): Point {
  if (grip === 'Plume') return [p.foot[0] + 22 + s.plumeSpread * p.plume[0], p.foot[1] - s.plumeHeight * p.plume[1]]
  if (grip === 'Rebound') return [p.foot[0] - 22 - s.toeReach * reboundStep(p), p.foot[1] - p.apex(s.toeLift)]
  const [x, y] = p.at(whiteAt(s))
  return [x + 26 + s.fallChunks * breakupStep(p), y]
}
function patchAt(grip: Grip, x: number, y: number, p: Place): Partial<Settings> {
  if (grip === 'Plume') return {
    plumeSpread: fit('plumeSpread', (x - p.foot[0] - 22) / p.plume[0]),
    plumeHeight: fit('plumeHeight', (p.foot[1] - y) / p.plume[1]),
  }
  if (grip === 'Rebound') return {
    toeReach: fit('toeReach', (p.foot[0] - 22 - x) / reboundStep(p)),
    toeLift: fit('toeLift', p.lift(p.foot[1] - y)),
  }
  // The drop grows steadily along the flight, so halve towards the height.
  let low = 0, high = 1
  for (let i = 0; i < 12; i++) {
    const t = (low + high) / 2
    if (p.at(t)[1] < y) low = t
    else high = t
  }
  return {
    airPath: fit('airPath', 2 * (low - .035)),
    fallChunks: fit('fallChunks', (x - p.at(low)[0] - 26) / breakupStep(p)),
  }
}

// Steady variation from strand to strand. Never the simulation's random stream.
const vary = (i: number, salt = 0) => {
  const n = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453
  return n - Math.floor(n)
}
const wrap = (n: number) => n - Math.floor(n)

/** A section through the falls with three grips, each a pair of settings.
 * Water follows the live values, grips stand at the authored ones, so a drag
 * never picks up automation.
 *
 * @fires tune the two settings of the grip being moved
 */
export class CurtainSection extends MotionPad {
  static override properties = {
    running: { type: Boolean },
    readTime: { attribute: false },
    readTransit: { attribute: false },
    grip: { state: true },
  }
  static override styles = [...MotionPad.styles, styles]
  declare running?: boolean
  declare readTime?: () => number
  declare readTransit?: () => DesignTransit | undefined
  declare private grip: Grip
  protected label = 'Section through the falls'
  protected help = 'Drag a grip. The falls change as you move it.'
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')

  constructor() {
    super()
    this.grip = 'Plume'
  }
  private get shown() { return this.live ?? this.settings }
  private surface() {
    return designSurface(this.shown, this.readTime?.() ?? 0, this.readTransit?.())
  }
  // Keep going until the last water in flight has landed.
  protected watch() { return !!this.running && !this.motion.matches }

  private authored(w: number, h: number) {
    return place(this.settings, this.surface(), w, h)
  }
  protected drag(x: number, y: number, w: number, h: number) {
    const start = this.settings, p = this.authored(w, h)
    const distance = (grip: Grip) => {
      const [gx, gy] = this.inside(gripAt(grip, start, p), w, h)
      return Math.hypot(gx - x, gy - y)
    }
    const grip = names.reduce((near, next) => distance(next) < distance(near) ? next : near)
    this.grip = grip
    requiredElements(this.renderRoot)<HTMLButtonElement>(`[data-grip=${grip}]`).focus({ preventScroll: true })
    const [gx, gy] = gripAt(grip, start, p)
    let moved = false
    return (px: number, py: number) => {
      if (!moved && Math.hypot(px - x, py - y) < 2) return
      moved = true
      return patchAt(grip, gx + px - x, gy + py - y, p)
    }
  }
  protected nudge(dx: number, dy: number) {
    const { across, up } = grips[this.grip]
    // Arrows move the grip the way they point.
    const x = this.grip === 'Rebound' ? -dx : dx, y = this.grip === 'Sheet' ? -dy : dy
    const patch: Partial<Settings> = {}
    if (x) patch[across] = fit(across, this.settings[across] + x * .1)
    if (y) patch[up] = fit(up, this.settings[up] + y * .1)
    return patch
  }
  private inside([x, y]: Point, w: number, h: number): Point {
    return [clamp(x, 22, w - 22), clamp(y, 22, h - 42)]
  }

  protected override render() {
    const s = this.settings
    return html`<canvas role="img" aria-label=${this.label} data-tip=${this.help}
      @pointerdown=${this.start} @pointermove=${this.move} @pointerup=${this.stop}
      @pointercancel=${this.stop} @lostpointercapture=${this.stop}></canvas>
      ${names.map((name) => {
        const { across, up, cue, help } = grips[name]
        return html`<button type="button" data-grip=${name} ?data-chosen=${name === this.grip}
          aria-roledescription="XY control" aria-describedby="feedback"
          aria-label=${`${name}. ${controls[up][0]} ${s[up]}, ${controls[across][0]} ${s[across]}`}
          aria-description=${help + ' Arrow keys move it, Shift moves it finely.'}
          @focus=${() => { this.grip = name }} @keydown=${this.key}>
          <i aria-hidden="true"></i><b aria-hidden="true">${name}<small>↕ ${cue[1]}<br>↔ ${cue[0]}</small></b>
        </button>`
      })}
      <span id="feedback"></span>`
  }

  protected draw(c: CanvasRenderingContext2D, w: number, h: number) {
    const s = this.shown, base = this.settings
    const surface = this.surface()
    const p = place(s, surface, w, h)
    const time = this.readTime?.() ?? 0
    const landing = s.fallDirection > 0 ? surface.station(1).speed : 0
    const wet = Array.from({ length: 31 }, (_, i) => surface.station(i / 30).speed)
    const { across, up } = grips[this.grip]
    const value = (key: Parameter) => {
      const live = Math.abs(s[key] - base[key]) > .004 ? ` → ${s[key].toFixed(2)}` : ''
      return `${controls[key][0]} ${base[key].toFixed(2)}${live}`
    }
    const dry = wet.every((speed) => speed < .07)
    const idle = dry ? 'Falls stopped'
      : this.grip === 'Plume' && !s.mist ? 'Mist density is at zero'
        : this.grip === 'Rebound' && !s.spray ? 'Spray is at zero'
          : this.running ? '' : 'Paused'
    this.readout(`${value(up)} · ${value(across)}${idle && ' · ' + idle}`)

    const air = c.createLinearGradient(0, 0, 0, h)
    air.addColorStop(0, '#12303c')
    air.addColorStop(1, '#081821')
    c.fillStyle = air
    c.fillRect(0, 0, w, h)
    if (landing > .07) this.plume(c, p, s, landing, time)
    this.pool(c, w, h, p, s, landing, time)
    this.rock(c, h, p)
    this.sheet(c, p, s, wet, time)
    if (landing > .07) this.rebound(c, p, s, landing, time)
    const rest = place(base, surface, w, h)
    for (const grip of names) this.guide(c, grip, rest, w, h)
  }

  private rock(c: CanvasRenderingContext2D, h: number, p: Place) {
    const [x, y] = p.lip
    const stone = c.createLinearGradient(0, 0, x, 0)
    stone.addColorStop(0, '#27343b')
    stone.addColorStop(1, '#53636a')
    c.fillStyle = stone
    c.beginPath()
    c.moveTo(0, y + 3)
    c.lineTo(x - 6, y + 3)
    c.quadraticCurveTo(x + 1, y + 4, x - 1, y + 13)
    c.lineTo(x * .78, y + .1 * h)
    c.lineTo(x * .5, y + .2 * h)
    c.lineTo(x * .3, y + .42 * h)
    c.lineTo(x * .16, h)
    c.lineTo(0, h)
    c.fill()
  }

  private pool(c: CanvasRenderingContext2D, w: number, h: number, p: Place, s: Settings, flow: number, time: number) {
    const [x, y] = p.foot
    const depth = c.createLinearGradient(0, y, 0, h)
    depth.addColorStop(0, '#1f7a8d')
    depth.addColorStop(1, '#06202e')
    const wide = p.metre * .9 * s.impactWidth
    const surge = flow * s.impactSurge * (4 + 3 * Math.sin(time * 3.1) * Math.sin(time * 1.3))
    c.beginPath()
    c.moveTo(0, h)
    for (let i = 0; i <= w + 4; i += 4) {
      const d = (i - x) / wide
      c.lineTo(i, y + surge * (1.6 * Math.exp(-d * d * 3) - Math.exp(-((Math.abs(d) - 1) ** 2) * 5)) +
        Math.sin(i * .05 - time * 2) * (.4 + .8 * flow))
    }
    c.lineTo(w, h)
    c.fillStyle = depth
    c.fill()
    if (flow <= .07) return
    c.fillStyle = '#dffcff'
    for (let i = 0; i < 44; i++) {
      const life = wrap(vary(i) + time * (.3 + .3 * vary(i, 1)))
      const sink = Math.sin(life * Math.PI) * (h - y) * .7 * vary(i, 2)
      c.globalAlpha = Math.min(1, flow) * .6 * (1 - life)
      c.beginPath()
      c.arc(x + (vary(i, 3) - .5) * 2 * wide * (.4 + life), y + 4 + sink, 1 + 1.7 * vary(i, 4), 0, tau)
      c.fill()
    }
    c.globalAlpha = 1
  }

  // Banks rise fast, roll over and thin, as the haze does in falls.wgsl.
  private plume(c: CanvasRenderingContext2D, p: Place, s: Settings, flow: number, time: number) {
    const [x, y] = p.foot
    const strength = Math.min(1, s.mist / 60) * s.plumeDensity * Math.min(1.2, flow)
    for (let i = 0; i < 30; i++) {
      const t = wrap(vary(i, 5) + time * (.13 + .1 * vary(i, 6)))
      const rise = t * (2 - t), side = 2 * vary(i, 7) - 1, high = vary(i, 8)
      const cx = x + side * s.plumeSpread * p.plume[0] * (.25 + .75 * rise)
      const cy = y - s.plumeHeight * p.plume[1] * rise * (.13 + .87 * high) * Math.sqrt(1 - .6 * side * side)
      const r = p.metre * (.2 + .54 * t) * .8
      const alpha = Math.min(.6, .3 * strength) * Math.sin(Math.PI * t)
      const puff = c.createRadialGradient(cx, cy, 0, cx, cy, r)
      puff.addColorStop(0, `rgb(216 242 247 / ${alpha.toFixed(3)})`)
      puff.addColorStop(1, 'rgb(216 242 247 / 0)')
      c.fillStyle = puff
      c.fillRect(cx - r, cy - r, 2 * r, 2 * r)
    }
  }

  private sheet(c: CanvasRenderingContext2D, p: Place, s: Settings, wet: readonly number[], time: number) {
    const steps = wet.length - 1
    const path = wet.map((_, i) => p.at(i / steps))
    const half = p.scale * (.1 + 1.6 * s.fallThickness)
    const white = (t: number) => smooth(.035, .035 + s.airPath, t)
    // Lobes travel down and grow with the drop. u crosses the sheet.
    const point = (i: number, u: number, lag = 0): Point => {
      const [x, y] = path[i] ?? p.foot
      const t = i / steps, flow = Math.min(1.25, wet[i] ?? 0)
      const lobe = Math.sin(tau * (2.6 * t / s.fallScale - time * .9) + lag + u * 1.3) +
        .5 * Math.sin(tau * (5.7 * t / s.fallScale - time * 1.4) + 2 * lag)
      const crest = s.crestRoll * 4 * Math.exp(-((t - .07) ** 2) * 180)
      const eddy = s.fallRoll * Math.sin(time * 1.7 + 9 * t + 4 * u) * 3 * t
      return [x + u * half * flow * (1 + 1.5 * t) + s.fallChunks * lobe * .22 * p.scale * t * t + eddy,
        y - crest - (1 - u) * 3 * (1 - t) * flow]
    }
    // Draw only the stretches that carry water. After the tap closes the
    // last of it keeps falling and the gap follows from the lip.
    const body = c.createLinearGradient(0, p.lip[1], 0, p.foot[1])
    for (let i = 0; i <= 10; i++) {
      // The path is close to t² in height, so the stops follow the square.
      const n = white(Math.sqrt(i / 10))
      const mix = (a: number, b: number) => Math.round(a + (b - a) * n)
      body.addColorStop(i / 10, `rgb(${mix(46, 206)} ${mix(150, 236)} ${mix(172, 242)} / ${(.9 - .3 * s.crestClarity * (1 - n)).toFixed(2)})`)
    }
    c.fillStyle = body
    for (let i = 0; i <= steps; i++) {
      const from = i
      while (i <= steps && (wet[i] ?? 0) >= .07) i++
      if (i - from < 2) continue
      c.beginPath()
      for (let j = from; j < i; j++) c.lineTo(...point(j, 1))
      for (let j = i - 1; j >= from; j--) c.lineTo(...point(j, -1, 1.7 * s.fallShear))
      c.fill()
    }
    if ((wet[0] ?? 0) >= .07) {
      c.fillStyle = '#2e96acd0'
      c.fillRect(0, p.lip[1] - 6, p.lip[0] + 1, 9)
    }
    const along = (t: number, u: number, lag = 0) => point(Math.min(steps, Math.round(t * steps)), u, lag)
    const carried = (t: number) => (wet[Math.round(t * steps)] ?? 0) >= .07

    // Dark recesses carried down between the pillows of white water.
    c.fillStyle = '#0b4558'
    const pockets = Math.round(13 * s.airPockets)
    for (let i = 0; i < pockets; i++) {
      const t = wrap(vary(i, 9) + time * (.42 + .16 * s.fallShear * vary(i, 10)))
      if (!carried(t)) continue
      const r = (1.5 + 2.6 * s.frothSize) * (.35 + t)
      c.globalAlpha = .62 * white(t) * Math.min(1, .3 + s.fallBells)
      c.beginPath()
      c.ellipse(...along(t, 1.5 * vary(i, 11) - .75), r * .6, r * 1.5, -.25, 0, tau)
      c.fill()
    }

    // Moving threads, then strands torn from both edges.
    c.strokeStyle = '#f5feff'
    c.lineWidth = .7 + .45 * s.threadSoftness
    const threads = Math.round(5 + 8 * s.threadScale)
    for (let i = 0; i < threads; i++) {
      const u = 2 * (i + .5) / threads - 1, lag = 3 * s.fallShear * vary(i, 12)
      c.globalAlpha = .75 / (1 + .5 * s.threadSoftness)
      c.setLineDash([9 + 22 * vary(i, 13), 5 + 11 * vary(i, 14) * (.3 + s.fallGrain)])
      c.lineDashOffset = -time * (120 + 70 * s.fallShear * vary(i, 15))
      c.beginPath()
      let drawing = false
      for (let j = 0; j <= steps; j++) {
        if ((wet[j] ?? 0) < .07) { drawing = false; continue }
        if (drawing) c.lineTo(...point(j, u, lag))
        else c.moveTo(...point(j, u, lag))
        drawing = true
      }
      c.stroke()
    }
    c.setLineDash([])
    c.lineWidth = 1.6
    const strands = Math.round(18 * s.fallLace)
    for (let i = 0; i < strands; i++) {
      const t = .4 + .6 * wrap(vary(i, 16) + time * .5)
      if (!carried(t)) continue
      const side = (i % 2 ? 1 : -1) * (1.1 + .8 * s.fallLace * vary(i, 17) * t)
      c.globalAlpha = .7 * white(t)
      c.beginPath()
      c.moveTo(...along(t, side))
      c.lineTo(...along(Math.min(1, t + .04), side * 1.04))
      c.stroke()
    }
    c.globalAlpha = 1
  }

  private rebound(c: CanvasRenderingContext2D, p: Place, s: Settings, flow: number, time: number) {
    const [x, y] = p.foot
    const lift = p.apex(s.toeLift) * Math.min(1.2, flow), reach = s.toeReach * reboundStep(p) + 22
    const count = Math.round(80 * Math.min(1, s.spray / 85))
    c.fillStyle = '#f4feff'
    for (let i = 0; i < count; i++) {
      const life = wrap(vary(i, 18) + time * (.6 + .3 * vary(i, 19)))
      const power = .4 + .6 * vary(i, 20)
      const side = i % 2 ? 1 : -1
      c.globalAlpha = .95 * (1 - .6 * life)
      c.beginPath()
      c.arc(x + side * 2 * reach * power * life, y - 4 * lift * power * life * (1 - life),
        .8 + 2.1 * (1 - s.sprayGrain) * vary(i, 21), 0, tau)
      c.fill()
    }
    c.globalAlpha = 1
  }

  /** The dashed outline a grip pulls, and the grip's own place. */
  private guide(c: CanvasRenderingContext2D, grip: Grip, p: Place, w: number, h: number) {
    const s = this.settings, chosen = grip === this.grip
    const exact = gripAt(grip, s, p), [x, y] = exact, [fx, fy] = p.foot
    const trace = () => {
      c.beginPath()
      if (grip === 'Sheet') {
        c.moveTo(...p.at(whiteAt(s)))
        c.lineTo(x, y)
      } else if (grip === 'Plume') {
        // The grip holds the corner of the plume's height and width.
        c.ellipse(fx, fy, x - fx, Math.max(1, fy - y), 0, Math.PI, tau)
        c.moveTo(fx, y)
        c.lineTo(x, y)
        c.lineTo(x, fy)
      } else {
        c.moveTo(2 * x - fx, fy)
        c.quadraticCurveTo(x, 2 * y - fy, fx, fy)
      }
      c.stroke()
    }
    c.setLineDash([])
    c.strokeStyle = '#06141caa'
    c.lineWidth = 4
    trace()
    c.setLineDash([5, 4])
    c.strokeStyle = chosen ? '#ffac50' : '#ffdcb0b0'
    c.lineWidth = chosen ? 2 : 1.2
    trace()
    c.setLineDash([])
    const [gx, gy] = this.inside(exact, w, h)
    const button = this.renderRoot.querySelector<HTMLElement>(`[data-grip=${grip}]`)
    if (!button) return
    button.style.transform = `translate(${gx.toFixed(1)}px, ${gy.toFixed(1)}px)`
    // Turn the label inwards where it would leave the picture.
    button.toggleAttribute('data-left', grip === 'Rebound' ? gx > 124 : gx > w - 124)
  }
}
customElements.define('curtain-section', CurtainSection)
