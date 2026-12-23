import { html, LitElement, css } from 'lit'
import { PIT } from '../sim/hearth'
import type { Family } from '../sim/mote-air'
import { inPicture, type PictureCamera } from '../sim/scene-crop'
import type { Settings } from '../sim/settings'
import { type ChamberAir, mistTravel } from './dryft-air'
import { desk } from './dryft-desk'
import { VisibleMeter } from './visible-meter'

const turn = 2 * Math.PI
const fract = (x: number) => x - Math.floor(x)
const sat = (x: number) => Math.min(1, Math.max(0, x))
const ramp = (a: number, b: number, x: number) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t) }
/** Grains are set in millimeters. */
const mm = (size: number) => size / 1000
const hash = (n: number) => fract(Math.sin(n * 127.1) * 43758.5453)
/** The most of one layer that is drawn. A fuller layer is drawn denser. */
const most = 320
const shades = new Map<string, HTMLCanvasElement>()
/** A soft round puff of one color, drawn once. */
function puff(hue: string) {
  const known = shades.get(hue)
  if (known) return known
  const canvas = document.createElement('canvas'), c = canvas.getContext('2d')!
  canvas.width = canvas.height = 64
  const light = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  light.addColorStop(0, hue)
  light.addColorStop(.38, `color-mix(in srgb, ${hue} 46%, transparent)`)
  light.addColorStop(1, `color-mix(in srgb, ${hue} 0%, transparent)`)
  c.fillStyle = light
  c.fillRect(0, 0, 64, 64)
  shades.set(hue, canvas)
  return canvas
}

interface Mote {
  x: number; y: number; z: number
  /** Width and height in meters, turn, and strength from zero to one. */
  wide: number; tall: number; spin: number; glow: number
  /** Where a spark was a moment ago. */
  tail?: { x: number; y: number; z: number }
}

/** One particle at one moment, moved as moteVS moves it in the scene. */
function mote(id: Family, i: number, s: Settings, t: number, air: Pick<ChamberAir, 'site'>): Mote {
  const k = i * .37439 + s.moteSeed * 4.719 + desk.findIndex(layer => layer.id === id) * 31.7
  const r = [hash(k + 1.42), hash(k + 8.72), hash(k + 3.04), hash(k + 9.19)] as const
  const wind = s.wind * s.moteWind, phase = r[0] * turn, g = Math.sqrt(s.gravity / 9.81)
  const eddy = (x: number, y: number, z: number, at: number) => [
    s.moteTurbulence * (Math.sin(y * 1.63 + at * .61) + .43 * Math.cos(z * 3.63 - at * .76)),
    s.moteTurbulence * (Math.sin(z * 1.63 + at * .4) + .43 * Math.cos(x * 3.63 - at * .51)),
    s.moteTurbulence * (Math.sin(x * 1.63 + at * .33) + .43 * Math.cos(y * 3.63 - at * .83)),
  ] as const
  if (id === 'fog') {
    const clock = t * s.fogSpeed, age = fract(r[3] + clock * (.042 + .054 * r[2])), out = Math.sqrt(r[1]) * s.fogRadius
    const x = s.fogX + out * Math.cos(phase) + (age - .5) * s.fogRadius * Math.tanh(wind), y = s.fogHeight * (.62 + .7 * r[2]), z = s.fogZ + out * Math.sin(phase)
    const [a, b, c] = eddy(x * .73, y * .73, z * .73, clock), scale = .76 + .59 * r[2]
    return { x: x + .39 * a, y: y + s.fogDepth * .27 * b, z: z + .32 * c, wide: s.fogSize * scale, tall: s.fogDepth * scale, spin: .105 * b, glow: s.fogOpacity * .6 * Math.sin(Math.PI * age) }
  }
  if (id === 'mist') {
    const life = s.mistLife * (.68 + .62 * r[3]), u = fract(r[0] + t / life), age = u * life, travel = mistTravel(age)
    const fan = s.mistFan * travel, heading = (r[2] - .5) * 3.5 + s.mistTwist * travel
    const x = air.site.x + 2 * (r[1] - .5) * air.site.half + fan * Math.sin(heading) + wind * (age - travel)
    const y = .08 + s.mistRise * travel * (.52 + .82 * r[3]) * g, z = air.site.z + fan * Math.cos(heading)
    const [a, b, c] = eddy(x, y, z, t), size = s.mistSize * (.31 + 1.48 * u) * (.69 + .67 * r[2])
    return { x: x + .18 * travel * a, y: y + .18 * travel * b, z: z + .18 * travel * c, wide: size, tall: size * s.mistAspect, spin: .42 * s.mistTwist * travel, glow: s.mistOpacity * .6 * Math.sin(Math.PI * u) }
  }
  if (id === 'ash' || id === 'pollen') {
    const ash = id === 'ash', settle = (ash ? s.ashFall : s.pollenFall) * g, u = fract(r[1] + t * settle * (.61 + .8 * r[3]) / 9)
    const x = 18 * (fract(r[0] + t * wind * (.76 + .41 * r[2]) / 18) - .5), y = 9 * (1 - u), z = 14 * r[2] - 4
    const [a, b, c] = eddy(x * .6, y * .6, z * .6, t), flutter = t * s.ashFlutter * (1.7 + 4.6 * r[2]) + phase
    const size = (ash ? mm(s.ashSize) : mm(s.pollenSize) * 1.76) * (.53 + .97 * r[3])
    return { x: x + .44 * a + (ash ? .16 * s.ashFlutter * Math.sin(flutter) : 0), y: y + .25 * b, z: z + .49 * c, wide: size, tall: size * (ash ? .23 + .77 * Math.abs(Math.sin(flutter * .67)) : 1), spin: ash ? flutter : 0,
      glow: ramp(0, .08, u) * (1 - ramp(.92, 1, u)) * (ash ? .4 + .6 * Math.min(1, s.ashLight) : Math.min(1, .45 + .4 * s.pollenLight)) }
  }
  if (id === 'fireAsh' || id === 'embers') {
    const ash = id === 'fireAsh', life = s.emberLife * (.68 + .66 * r[2]), u = fract(r[3] + t / life), age = u * life
    const at = (age: number) => {
      const drag = Math.max(1e-3, s.sparkDrag * (.69 + .6 * r[2])), free = (1 - Math.exp(-drag * age)) / drag, rest = age - free
      const height = s.emberLift * Math.sqrt(s.gravity * Math.max(.4, s.flame)) * (.48 + .96 * r[1]) * free - (ash ? s.ashFall : .42) * g * (.6 + .65 * r[2]) * rest
      const out = s.flameRadius * Math.sqrt(r[2]) + s.emberSpread * free * (.35 + 1.2 * r[0]), way = phase + s.emberCurl * (free + .33 * rest) * (.56 + .88 * r[1])
      const x = PIT.x + Math.cos(way) * out + (s.wind + s.fireDraft) * s.moteWind * rest, y = PIT.y + .12 + height, z = PIT.z + Math.sin(way) * out
      const [a, b, c] = eddy(x, y, z, t)
      return { x: x + .21 * a * free, y: y + .21 * b * free, z: z + .21 * c * free }
    }
    const burst = s.emberBurst ? .37 + 1.13 * (.5 + .5 * Math.cos(turn * s.emberBurst * (t - age))) ** 5 : 1
    const glow = ramp(0, .07, u) * (1 - ramp(.63, 1, u)) * burst
    const size = ash ? mm(s.ashSize) * (.45 + r[1]) : mm(s.emberSize) * (.67 + .76 * r[2]) * 2.25, spin = phase + t * s.ashFlutter * (1.4 + 3 * r[1])
    return ash ? { ...at(age), wide: size, tall: size * (.2 + .8 * Math.abs(Math.cos(spin))), spin, glow }
      : { ...at(age), wide: size, tall: size, spin: 0, glow: glow * Math.min(1, .5 + .3 * s.emberGlow), tail: at(Math.max(0, age - .05 - s.emberTrail)) }
  }
  if (id === 'glitter') {
    const out = Math.sqrt(r[2]) * s.glitterReach, age = fract(r[1] + t * s.glitterFall * g * (.7 + .6 * r[3]) / s.glitterHeight), wave = t * .58 + phase
    const x = -.48 + out * Math.cos(phase), y = s.glitterHeight * (1 - age), z = s.glitterZ + out * Math.sin(phase), [a, b, c] = eddy(x, y, z, t), d = s.glitterDrift
    const spin = phase + t * turn * s.glitterSpin * (.41 + .86 * r[3]), size = mm(s.glitterSize) * 3.7 * (.62 + .68 * r[1])
    return { x: x + d * (.28 * Math.sin(wave) + Math.tanh(wind) * age + .21 * a), y: y + d * (.16 * Math.cos(2.3 * wave) + .21 * b), z: z + d * (.26 * Math.cos(wave) + .21 * c),
      wide: size * (.57 + .43 * Math.abs(Math.cos(spin))), tall: size, spin, glow: ramp(0, .06, age) * (1 - ramp(.92, 1, age)) * Math.min(1, s.glitterGain * (.3 + .9 * Math.abs(Math.cos(spin)) ** 6)) }
  }
  const group = i % 13 + s.moteSeed, clock = t * s.flySpeed, beat = clock * (.95 + 1.27 * r[3]), away = .4 + .84 * r[1]
  const cx = hash(group + 5.4) * 9 - 4.5, cy = .54 + 2.18 * hash(group), cz = 7 * hash(group + .71), [a, b, c] = eddy(cx, cy, cz, clock)
  const blink = s.flyBlink ? .06 + .94 * sat(.48 + .52 * Math.cos(phase + turn * s.flyBlink * t * (.85 + .31 * r[2]))) ** 4 : 1, size = mm(s.flySize) * (.74 + .52 * r[3]) * 5
  return { x: cx + .42 * a + .6 * Math.tanh(wind) * Math.sin(clock * .61) + Math.sin(phase + beat) * away, y: .15 + Math.abs(cy + .42 * b + .52 * Math.sin(13 * r[2] + beat * 1.24) * away),
    z: cz + .42 * c + Math.cos(beat * .93 + 13 * r[1]) * away, wide: size, tall: size, spin: 0, glow: blink * Math.min(1, .4 + .4 * s.flyGlow) }
}

/** Nothing leaves the vessel. What would cross a wall turns back from it. */
export function within(value: number, low: number, high: number) {
  const span = high - low, at = ((value - low) % (2 * span) + 2 * span) % (2 * span)
  return low + (at > span ? 2 * span - at : at)
}

/** Airborne particles caught in a vessel. It draws the amounts, sizes and
 * movement the settings ask for, on the clock of the scene.
 *
 * @fires chamber-frame before each picture, for anything laid over it */
export class ParticleChamber extends LitElement {
  static override properties = { air: { attribute: false }, camera: { attribute: false }, noted: {} }
  static override styles = css`:host, canvas { display: block; width: 100%; height: 100%; }`
  declare air: ChamberAir
  declare camera: PictureCamera
  /** The layer to bring forward. */
  declare noted: Family | undefined
  private drawn = ''

  constructor() {
    super()
    new VisibleMeter(this, 33, () => !!this.air && !!this.camera, () => this.draw())
  }
  protected override updated() {
    this.drawn = ''
    this.draw()
  }
  private draw() {
    const canvas = this.renderRoot.querySelector('canvas'), { air, camera } = this
    if (!canvas || !air || !camera) return
    const { clientWidth: width, clientHeight: height } = canvas
    if (!width || !height) return
    this.dispatchEvent(new CustomEvent('chamber-frame'))
    const s = air.live, t = air.seconds, state = [air.revision, t, width, height, this.noted].join()
    if (state === this.drawn) return
    this.drawn = state
    const scale = Math.min(2, devicePixelRatio), c = canvas.getContext('2d')!
    if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
      canvas.width = Math.round(width * scale)
      canvas.height = Math.round(height * scale)
    }
    c.setTransform(scale, 0, 0, scale, 0, 0)
    c.clearRect(0, 0, width, height)
    const unit = Math.abs((inPicture(camera, 1, 1, 0)?.x ?? 0) - (inPicture(camera, 0, 1, 0)?.x ?? 0)) * width
    const edge = 14
    for (const { id, amount, hue } of desk) {
      const count = Math.round(s[amount]), shown = Math.min(most, count), soft = id === 'fog' || id === 'mist'
      const image = puff(hue), dim = this.noted && this.noted !== id ? .3 : 1
      c.fillStyle = c.strokeStyle = hue
      c.globalCompositeOperation = soft || id === 'ash' || id === 'fireAsh' ? 'source-over' : 'lighter'
      for (let i = 0; i < shown; i++) {
        const m = mote(id, i, s, t, air), at = inPicture(camera, m.x, m.y, m.z), near = inPicture(camera, m.x + 1, m.y, m.z)
        if (!at || !near || m.glow < .01) continue
        const x = within(at.x * width, edge, width - edge), y = within(at.y * height, edge, height - edge)
        const px = Math.min(3 * unit, Math.abs(near.x - at.x) * width), alpha = m.glow * dim * (soft ? .34 : id === 'glitter' ? .7 : 1)
        c.globalAlpha = sat(alpha)
        if (soft) {
          const w = Math.max(12, 2 * m.wide * px), h = Math.max(10, 2 * m.tall * px)
          c.drawImage(image, x - w / 2, y - h / 2, w, h)
          continue
        }
        // A grain is a pixel wide at this distance, so each is drawn larger.
        const w = Math.max(1.1, 2.6 * m.wide * px), h = Math.max(.9, 2.6 * m.tall * px)
        if (id === 'ash' || id === 'fireAsh') {
          c.beginPath()
          c.ellipse(x, y, w, h, m.spin, 0, turn)
          c.fill()
          continue
        }
        const halo = w * (id === 'flies' ? 2.6 : id === 'glitter' ? 1.9 : 3.4)
        c.drawImage(image, x - halo, y - halo, 2 * halo, 2 * halo)
        const from = m.tail && inPicture(camera, m.tail.x, m.tail.y, m.tail.z)
        if (from) {
          const dx = (at.x - from.x) * width, dy = (at.y - from.y) * height
          if (Math.hypot(dx, dy) < 60) {
            c.lineWidth = Math.max(.8, w * .7)
            c.beginPath()
            c.moveTo(x - dx, y - dy)
            c.lineTo(x, y)
            c.stroke()
          }
        }
        if (id === 'glitter' && s.glitterStars && m.glow > .6) {
          const arm = w * (1 + 1.6 * s.glitterStars)
          c.fillRect(x - arm, y - .4, 2 * arm, .8)
          c.fillRect(x - .4, y - arm, .8, 2 * arm)
        }
      }
    }
    c.globalAlpha = 1
    c.globalCompositeOperation = 'source-over'
  }
  protected override render() {
    return html`<canvas role="img" aria-label="The airborne particles, caught in the chamber"></canvas>`
  }
}
customElements.define('particle-chamber', ParticleChamber)
