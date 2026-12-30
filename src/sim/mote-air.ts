import { outfallContacts, sluice } from '@waterfallsim/studio/scene/foundry'
import { PIT } from '@waterfallsim/studio/scene/hearth'
import { evenMotes } from '@waterfallsim/studio/scene/mote-clocks'
import { moteCounts, sinceDousing } from '@waterfallsim/studio/scene/motes'
import { slides } from '@waterfallsim/studio/scene/rock-slide'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { besideFalls } from '@waterfallsim/studio/scene/side-springs'
import type { Quench } from '@waterfallsim/studio/scene/steam'
import { primaryOnly } from '@waterfallsim/studio/scene/landing-shape'

/** Families in the order motes.wgsl numbers them. */
export const families = ['fog', 'mist', 'ash', 'pollen', 'fireAsh', 'embers', 'flies', 'glitter'] as const
export type Family = (typeof families)[number]
export type Fire = Pick<Quench, 'out' | 'steam' | 'age' | 'wet'>

/** Where water meets the pool for one lane of the sheet. Flow is the root of
 * the discharge that left `age` seconds ago, 1 at 10.5 m³/s. */
type Seed = readonly [number, number, number, number]
export type Landing = (lane: number, across: number, age: number, seed: Seed) => { x: number; z: number; cover: number; flow: number }

export interface Mote {
  x: number
  y: number
  z: number
  /** Half-size of the billboard in metres. */
  w: number
  h: number
  alpha: number
  /** Remaining heat of an ember, light of a firefly or shade of a flake. */
  detail: number
}

const f = Math.fround
const fract = (n: number) => n - Math.floor(n)
const clamp = (n: number) => Math.min(1, Math.max(0, n))
const smooth = (a: number, b: number, n: number) => {
  const t = clamp((n - a) / (b - a))
  return t * t * (3 - 2 * t)
}
/** a·b + c, rounded once. Shader compilers contract the pair. */
const fuse = (a: number, b: number, c: number) => f(a * b + c)
// hash() in common.wgsl. It magnifies the last bit, so round as the GPU does
// and the chamber scatters the same particles from the same seed.
function hash(x: number) {
  let a = f(fract(f(x * f(0.1031)))), b = f(fract(f(x * f(0.103)))), c = f(fract(f(x * f(0.0973))))
  const d = fuse(c, f(a + f(33.33)), fuse(b, f(c + f(33.33)), f(a * f(b + f(33.33)))))
  a = f(a + d)
  b = f(b + d)
  c = f(c + d)
  return fract(f(f(a + b) * c))
}

/** The placement half of moteVS, read on the CPU. It has no state besides
 * the draws of the current seed: every position follows from the settings, the
 * seed, the scene clock and what the simulation adds to it. The renderer never reads this. Fans, camera
 * distance and bent spaces are left to the scene. */
export class MoteAir {
  readonly mote: Mote = { x: 0, y: 0, z: 0, w: 0, h: 0, alpha: 0, detail: 0 }
  private s!: Settings
  private t = 0
  private apart = evenMotes
  private wind = 0
  private fall = 1
  private doused = -1
  private burn = 1
  private counts: readonly number[] = []
  private landing: Landing = () => ({ x: 0, z: 0, cover: 0, flow: 0 })
  private outlets: ReturnType<typeof outfallContacts> = []
  private lanes = false
  private seed = Number.NaN
  private draws: number[][] = []
  private e = { x: 0, y: 0, z: 0 }

  update(s: Settings, quench: Fire | undefined, seconds: number, landing: Landing, apart = evenMotes) {
    const sim = { quench: (quench ?? { out: false, steam: 0, age: 0, wet: 0 }) as Quench }
    this.s = s
    this.t = seconds
    this.apart = apart
    this.wind = s.wind * s.moteWind
    this.fall = Math.sqrt(s.gravity / 9.81)
    this.doused = sinceDousing(sim)
    this.burn = 1 - (quench?.wet ?? 0)
    this.counts = moteCounts(s, sim)
    this.landing = landing
    this.outlets = s.cityBasin > 0 || sluice(s) ? outfallContacts(s) : []
    this.lanes = !primaryOnly(s)
    if (this.seed !== s.moteSeed) {
      this.seed = s.moteSeed
      this.draws = families.map(() => [])
    }
  }

  /** Particles the renderer is asked to draw. */
  released(family: Family) {
    return this.counts[families.indexOf(family)] ?? 0
  }

  /** Particles whose own opacity is above the shader's cut-off right now.
   * Only mist and the fire's two layers have members waiting out of sight. */
  aloft(family: Family) {
    const n = this.released(family)
    if (family !== 'mist' && family !== 'fireAsh' && family !== 'embers') return n
    let seen = 0
    for (let i = 0; i < n; i++) if (this.place(family, i).alpha >= 0.0001) seen++
    return seen
  }

  private random(k: number, i: number) {
    const known = this.draws[k]
    if (!known) return [0, 0, 0, 0] as const
    const at = 4 * i
    for (let j = known.length / 4; j <= i; j++) {
      const x = fuse(k * 4096 + j, f(0.37439), f(this.seed * f(4.719)))
      known.push(hash(f(x + f(1.42))), hash(f(x + f(8.72))), hash(f(x + f(3.04))), hash(f(x + f(9.19))))
    }
    return [known[at] ?? 0, known[at + 1] ?? 0, known[at + 2] ?? 0, known[at + 3] ?? 0] as const
  }

  private eddy(x: number, y: number, z: number, t: number) {
    const k = this.s.moteTurbulence, e = this.e
    e.x = k * (Math.sin(y * 1.63 + t * 0.61) + 0.43 * Math.cos(z * 3.63 - t * 0.76))
    e.y = k * (Math.sin(z * 1.63 + t * 0.4) + 0.43 * Math.cos(x * 3.63 - t * 0.51))
    e.z = k * (Math.sin(x * 1.63 + t * 0.33) + 0.43 * Math.cos(y * 3.63 - t * 0.83))
    return e
  }

  place(family: Family, i: number): Readonly<Mote> {
    const k = families.indexOf(family)
    const seed = this.random(k, i)
    const [a, b, c, d] = seed
    switch (family) {
      case 'fog': return this.fog(a, b, c, d)
      case 'mist': return this.mist(i, seed)
      case 'ash':
      case 'pollen': return this.fallout(family === 'ash', a, b, c, d)
      case 'fireAsh':
      case 'embers': return this.cinder(family === 'fireAsh', a, b, c, d)
      case 'glitter': return this.foil(a, b, c, d)
      default: return this.insect(i, a, b, c, d)
    }
  }

  private fog(a: number, b: number, c: number, d: number) {
    const { s, mote } = this
    const clock = this.t * s.fogSpeed + this.apart.fog
    const age = fract(d + clock * (0.042 + 0.054 * c))
    const radius = Math.sqrt(b) * s.fogRadius
    const phase = a * 2 * Math.PI
    mote.x = s.fogX + radius * Math.cos(phase) + (age - 0.5) * s.fogRadius * Math.tanh(this.wind)
    mote.y = s.fogHeight * (0.62 + 0.7 * c)
    mote.z = s.fogZ + radius * Math.sin(phase)
    const roll = this.eddy(mote.x * 0.73, mote.y * 0.73, mote.z * 0.73, clock)
    mote.x += 0.39 * roll.x
    mote.y += s.fogDepth * 0.27 * roll.y
    mote.z += 0.32 * roll.z
    const size = 0.76 + 0.59 * c
    mote.w = s.fogSize * size
    mote.h = s.fogDepth * size
    mote.alpha = s.fogOpacity * 0.44 * Math.sin(Math.PI * age)
    mote.detail = c
    return mote
  }

  private mist(i: number, seed: Seed) {
    const [a, b, c, d] = seed
    const { s, mote, wind, outlets, t } = this
    const life = s.mistLife * (0.68 + 0.62 * d)
    const u = fract(a + t / life + this.apart.mist / (0.68 + 0.62 * d))
    const age = u * life
    const lane = this.lanes && d < 0.34 * besideFalls(s) ? i % 5 : 0
    const spread = b - 0.5
    const site = this.landing(lane, spread, age, seed)
    let { x, z } = site
    const wet = site.flow > 0
    // Foundry outlets share this budget with the falls when both run.
    const drain = !s.cityBasin && outlets.length > 0 && (!wet || i % 2 === 0)
    const chute = s.cityBasin > 0 && outlets.length > 0 && (!wet || i % 3 !== 2)
    if (drain) {
      const jet = outlets[(wet ? i >> 1 : i) % outlets.length]
      if (jet) {
        x = jet.x + 0.58 * s.outfallWidth * spread
        z = jet.z
      }
    } else if (chute) {
      const jet = outlets[i % Math.min(2, outlets.length)]
      if (jet) {
        x = jet.x + 1.48 * s.outfallWidth * spread
        z = jet.z
      }
    }
    const travel = Math.log(1 + 1.2 * age) / 1.2
    const fan = s.mistFan * travel
    const heading = (c - 0.5) * 3.5 + s.mistTwist * travel
    let px = x + fan * Math.sin(heading) + wind * (age - travel)
    let py = 0.08 + s.mistRise * travel * (0.52 + 0.82 * d) * this.fall
    let pz = z + fan * Math.cos(heading)
    const e = this.eddy(px, py, pz, t)
    px += 0.18 * travel * e.x
    py += 0.18 * travel * e.y
    pz += 0.18 * travel * e.z
    let size = s.mistSize * (0.31 + 1.48 * u) * (0.69 + 0.67 * c)
    const birth = Math.sin(Math.PI * u) * s.mistOpacity * (1 - s.freeze / 100)
    let alpha = birth * 0.49 * Math.min(1, site.flow) * site.cover
    if (slides(s) && !chute && !drain) {
      px = x + (px - x) * 0.4
      py = 0.08 + (py - 0.08) * 0.4
      pz = z + (pz - z) * 0.4
      size *= 0.6
      alpha *= 0.35
    }
    if (chute) alpha = birth * 0.64 * clamp(s.outfallFlow)
    if (drain) {
      const energy = clamp(0.26 * s.outfallFlow * Math.sqrt(s.outfallHeight) + 0.13)
      const reach = 0.24 + 0.36 * energy
      px = x + (px - x) * reach
      py = 0.04 + (py - 0.04) * reach
      pz = z + (pz - z) * reach
      size *= 0.32 + 0.49 * energy
      alpha = birth * 0.74 * clamp(s.outfallFlow) * energy
    }
    mote.x = px
    mote.y = py
    mote.z = pz
    mote.w = size
    mote.h = size * s.mistAspect
    mote.alpha = alpha
    mote.detail = u
    return mote
  }

  private fallout(ash: boolean, a: number, b: number, c: number, d: number) {
    const { s, mote, t, wind, apart } = this
    const settle = (ash ? s.ashFall : s.pollenFall) * this.fall
    const u = fract(b + ((t * settle + (ash ? apart.ash : apart.pollen)) * (0.61 + 0.8 * d)) / 9)
    const across = fract(a + ((t * wind + apart.wind) * (0.76 + 0.41 * c)) / 18)
    const x = 18 * (across - 0.5), y = 9 * (1 - u), z = 14 * c - 4
    const e = this.eddy(x * 0.6, y * 0.6, z * 0.6, t)
    const flutter = (t * s.ashFlutter + apart.flutter) * (1.7 + 4.6 * c) + a * 2 * Math.PI
    mote.x = x + 0.44 * e.x + (ash ? 0.16 * s.ashFlutter * Math.sin(flutter) : 0)
    mote.y = y + 0.25 * e.y
    mote.z = z + 0.49 * e.z
    const radius = ((ash ? s.ashSize : s.pollenSize * 1.76) / 1000) * (0.53 + 0.97 * d)
    mote.w = radius
    mote.h = radius * (ash ? 0.23 + 0.77 * Math.abs(Math.sin(flutter * 0.67)) : 1)
    mote.alpha = smooth(0, 0.08, u) * (1 - smooth(0.92, 1, u)) * smooth(0, 0.06, Math.min(across, 1 - across))
    mote.detail = c
    return mote
  }

  private cinder(ash: boolean, a: number, b: number, c: number, d: number) {
    const { s, mote, t } = this
    const life = s.emberLife * (0.68 + 0.66 * c)
    const u = fract(d + t / life + this.apart.embers / (0.68 + 0.66 * c))
    const age = u * life
    const drag = s.sparkDrag * (0.69 + 0.6 * c)
    const free = (1 - Math.exp(-drag * age)) / drag
    const rest = age - free
    const lift = s.emberLift * Math.sqrt(s.gravity * s.flame) * (0.48 + 0.96 * b)
    const sink = (ash ? s.ashFall : 0.42) * this.fall * (0.6 + 0.65 * c)
    const radius = s.flameRadius * Math.sqrt(c) + s.emberSpread * free * (0.35 + 1.2 * a)
    const turn = a * 2 * Math.PI + s.emberCurl * (free + 0.33 * rest) * (0.56 + 0.88 * b)
    const x = PIT.x + Math.cos(turn) * radius + (s.wind + s.fireDraft) * s.moteWind * rest
    const y = PIT.y + 0.12 + lift * free - sink * rest
    const z = PIT.z + Math.sin(turn) * radius
    const e = this.eddy(x, y, z, t)
    mote.x = x + 0.21 * e.x * free
    mote.y = y + 0.21 * e.y * free
    mote.z = z + 0.21 * e.z * free
    // Whatever left the coals before the fire went out lives on until cool.
    const alive = this.doused >= 0 ? Number(age >= this.doused) : this.burn
    const burst = Math.cos(Math.PI * (s.emberBurst * (t - age) + this.apart.bursts)) ** 10
    mote.alpha = alive * smooth(0, 0.07, u) * (1 - smooth(0.63, 1, u)) * smooth(0, 0.16, mote.y) *
      (s.emberBurst ? 0.37 + 1.13 * burst : 1)
    mote.w = mote.h = ash ? (s.ashSize / 1000) * (0.45 + b) : (2.25 * s.emberSize * (0.67 + 0.76 * c)) / 1000
    mote.detail = ash ? c : (1 - u) * (0.72 + 0.28 * a)
    return mote
  }

  private foil(a: number, b: number, c: number, d: number) {
    const { s, mote, t, apart } = this
    const radius = Math.sqrt(c) * s.glitterReach
    const age = fract(b + ((t * s.glitterFall * this.fall) / s.glitterHeight + apart.foil) * (0.7 + 0.6 * d))
    const phase = a * 2 * Math.PI
    const wave = t * 0.58 + phase
    const x = -0.48 + radius * Math.cos(phase), y = s.glitterHeight * (1 - age), z = s.glitterZ + radius * Math.sin(phase)
    const e = this.eddy(x, y, z, t)
    mote.x = x + s.glitterDrift * (0.28 * Math.sin(wave) + Math.tanh(this.wind) * age + 0.21 * e.x)
    mote.y = y + s.glitterDrift * (0.16 * Math.cos(2.3 * wave) + 0.21 * e.y)
    mote.z = z + s.glitterDrift * (0.26 * Math.cos(wave) + 0.21 * e.z)
    const spin = phase + 2 * Math.PI * (t * s.glitterSpin + apart.tumble) * (0.41 + 0.86 * d)
    mote.w = mote.h = (s.glitterSize / 1000) * (0.62 + 0.68 * b)
    mote.alpha = smooth(0, 0.06, age) * (1 - smooth(0.92, 1, age))
    mote.detail = Math.abs(Math.cos(spin)) ** 6
    return mote
  }

  private insect(i: number, a: number, b: number, c: number, d: number) {
    const { s, mote, t, apart } = this
    const group = (i % 13) + s.moteSeed
    const clock = t * s.flySpeed + apart.flies
    const cx = hash(f(group + f(5.4))) * 9 - 4.5, cy = 0.54 + 2.18 * hash(group), cz = 7 * hash(f(group + f(0.71)))
    const e = this.eddy(cx, cy, cz, clock)
    const phase = a * 2 * Math.PI
    const beat = clock * (0.95 + 1.27 * d)
    const reach = 0.4 + 0.84 * b
    mote.x = cx + 0.42 * e.x + 0.6 * Math.tanh(this.wind) * Math.sin(clock * 0.61) + Math.sin(phase + beat) * reach + 0.11 * Math.sin(phase + beat * 4.2)
    mote.y = 0.15 + Math.abs(cy + 0.42 * e.y + 0.52 * Math.sin(13 * c + beat * 1.24) * reach + 0.11 * Math.sin(phase + beat * 5.1))
    mote.z = cz + 0.42 * e.z + Math.cos(beat * 0.93 + 13 * b) * reach + 0.11 * Math.sin(phase + beat * 3.7)
    mote.w = mote.h = (s.flySize / 1000) * (0.74 + 0.52 * d)
    mote.alpha = 1
    const blink = Math.cos(phase + 2 * Math.PI * (s.flyBlink * t + apart.blinks) * (0.85 + 0.31 * c))
    mote.detail = s.flyBlink ? 0.03 + 0.97 * clamp(0.48 + 0.52 * blink) ** 4 : 1
    return mote
  }
}
