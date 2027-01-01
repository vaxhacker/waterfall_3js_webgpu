import { PIT } from '@waterfallsim/studio/scene/hearth'
import type { Family } from '@waterfallsim/studio/scene/mote-air'
import { evenMotes } from '@waterfallsim/studio/scene/mote-clocks'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { type ChamberAir, mistOff, mistTravel } from '@waterfallsim/studio/ui/dryft-air'
import { desk } from '@waterfallsim/studio/ui/dryft-desk'

const turn = 2 * Math.PI
const fract = (x: number) => x - Math.floor(x)
export const sat = (x: number) => Math.min(1, Math.max(0, x))
const ramp = (a: number, b: number, x: number) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t) }
/** Grains are set in millimeters. */
const mm = (size: number) => size / 1000
const hash = (n: number) => fract(Math.sin(n * 127.1) * 43758.5453)
/** A grain is a pixel wide from here, so each is drawn this much larger. */
export const enlarged = 2.6

export interface Mote {
  x: number; y: number; z: number
  /** Width and height in meters, turn, and strength from zero to one. */
  wide: number; tall: number; spin: number; glow: number
  /** How far its light spreads, in its own widths. */
  bloom?: number
  /** Its color, where the settings choose one. */
  tint?: string
  /** How softly a puff ends. */
  soft?: number
  /** Length of the spikes of a glint. */
  star?: number
  /** Where the streak behind a spark ends. */
  tail?: { x: number; y: number; z: number }
}

/** Every step of an intensity shows, and the brightest never clips. */
const shine = (least: number, light: number) => least + (1 - least) * (1 - Math.exp(-.8 * light))
/** The color moteFS gives a hue, in steps too small to see. */
function tint(hue: number) {
  const at = Math.round(fract(hue) * 48) / 48
  return `rgb(${[0, -1 / 3, 1 / 3].map(shift => Math.round(255 * (.56 + .44 * Math.cos(turn * (at + shift))))).join()})`
}
/** Grains drawn for an amount. Past the first few hundred each step adds
 * fewer, so a full tube still looks fuller than a half one. */
export const grains = (amount: number) => Math.round(amount <= 200 ? amount : 200 + 240 * Math.log(amount / 200) / Math.log(20))

/** One particle at one moment, moved as moteVS moves it in the scene. */
export function mote(id: Family, i: number, s: Settings, t: number, air: Pick<ChamberAir, 'site'> & Partial<Pick<ChamberAir, 'apart' | 'cooling'>>): Mote {
  const k = i * .37439 + s.moteSeed * 4.719 + desk.findIndex(layer => layer.id === id) * 31.7
  const r = [hash(k + 1.42), hash(k + 8.72), hash(k + 3.04), hash(k + 9.19)] as const
  const wind = s.wind * s.moteWind, phase = r[0] * turn, g = Math.sqrt(s.gravity / 9.81), apart = air.apart ?? evenMotes
  const eddy = (x: number, y: number, z: number, at: number) => [
    s.moteTurbulence * (Math.sin(y * 1.63 + at * .61) + .43 * Math.cos(z * 3.63 - at * .76)),
    s.moteTurbulence * (Math.sin(z * 1.63 + at * .4) + .43 * Math.cos(x * 3.63 - at * .51)),
    s.moteTurbulence * (Math.sin(x * 1.63 + at * .33) + .43 * Math.cos(y * 3.63 - at * .83)),
  ] as const
  if (id === 'fog') {
    const clock = t * s.fogSpeed + apart.fog, age = fract(r[3] + clock * (.042 + .054 * r[2])), out = Math.sqrt(r[1]) * s.fogRadius
    const x = s.fogX + out * Math.cos(phase) + (age - .5) * s.fogRadius * Math.tanh(wind), y = s.fogHeight * (.62 + .7 * r[2]), z = s.fogZ + out * Math.sin(phase)
    const [a, b, c] = eddy(x * .73, y * .73, z * .73, clock), scale = .76 + .59 * r[2]
    return { x: x + .39 * a, y: y + s.fogDepth * .27 * b, z: z + .32 * c, wide: s.fogSize * scale, tall: s.fogDepth * scale, spin: .105 * b, glow: s.fogOpacity * .6 * Math.sin(Math.PI * age) }
  }
  if (id === 'mist') {
    const life = s.mistLife * (.68 + .62 * r[3]), u = fract(r[0] + t / life + apart.mist / (.68 + .62 * r[3])), age = u * life, travel = mistTravel(age)
    const fan = s.mistFan * travel, heading = (r[2] - .5) * 3.5 + s.mistTwist * travel
    const from = air.site.x + 2 * (r[1] - .5) * air.site.half, off = mistOff(s)
    const x = from + fan * Math.sin(heading) + wind * (age - travel)
    const y = .08 + s.mistRise * travel * (.52 + .82 * r[3]) * g, z = air.site.z + fan * Math.cos(heading)
    const [a, b, c] = eddy(x, y, z, t), size = s.mistSize * (.31 + 1.48 * u) * (.69 + .67 * r[2]) * off.size
    return { x: from + (x + .18 * travel * a - from) * off.way, y: .08 + (y + .18 * travel * b - .08) * off.way, z: air.site.z + (z + .18 * travel * c - air.site.z) * off.way,
      wide: size, tall: size * s.mistAspect, spin: .42 * s.mistTwist * travel, glow: s.mistOpacity * .6 * Math.sin(Math.PI * u) * off.glow, soft: s.mistSoftness }
  }
  if (id === 'ash' || id === 'pollen') {
    const ash = id === 'ash', settle = (ash ? s.ashFall : s.pollenFall) * g, u = fract(r[1] + (t * settle + (ash ? apart.ash : apart.pollen)) * (.61 + .8 * r[3]) / 9)
    const across = fract(r[0] + (t * wind + apart.wind) * (.76 + .41 * r[2]) / 18), x = 18 * (across - .5), y = 9 * (1 - u), z = 14 * r[2] - 4
    const [a, b, c] = eddy(x * .6, y * .6, z * .6, t), flutter = (t * s.ashFlutter + apart.flutter) * (1.7 + 4.6 * r[2]) + phase
    const size = (ash ? mm(s.ashSize) : mm(s.pollenSize) * 1.76) * (.53 + .97 * r[3])
    return { x: x + .44 * a + (ash ? .16 * s.ashFlutter * Math.sin(flutter) : 0), y: y + .25 * b, z: z + .49 * c, wide: size, tall: size * (ash ? .23 + .77 * Math.abs(Math.sin(flutter * .67)) : 1), spin: ash ? flutter : 0,
      glow: ramp(0, .08, u) * (1 - ramp(.92, 1, u)) * ramp(0, .06, Math.min(across, 1 - across)) * (ash ? .25 + .75 * s.ashLight : shine(.25, s.pollenLight)),
      ...ash ? {} : { bloom: .8 + .2 * s.pollenLight, tint: tint(s.pollenHue / 360) } }
  }
  if (id === 'fireAsh' || id === 'embers') {
    const ash = id === 'fireAsh', life = s.emberLife * (.68 + .66 * r[2]), u = fract(r[3] + t / life + apart.embers / (.68 + .66 * r[2])), age = u * life
    const at = (age: number) => {
      const drag = Math.max(1e-3, s.sparkDrag * (.69 + .6 * r[2])), free = (1 - Math.exp(-drag * age)) / drag, rest = age - free
      const height = s.emberLift * Math.sqrt(s.gravity * Math.max(.4, s.flame)) * (.48 + .96 * r[1]) * free - (ash ? s.ashFall : .42) * g * (.6 + .65 * r[2]) * rest
      const out = s.flameRadius * Math.sqrt(r[2]) + s.emberSpread * free * (.35 + 1.2 * r[0]), way = phase + s.emberCurl * (free + .33 * rest) * (.56 + .88 * r[1])
      const x = PIT.x + Math.cos(way) * out + (s.wind + s.fireDraft) * s.moteWind * rest, y = PIT.y + .12 + height, z = PIT.z + Math.sin(way) * out
      const [a, b, c] = eddy(x, y, z, t)
      return { x: x + .21 * a * free, y: y + .21 * b * free, z: z + .21 * c * free }
    }
    const alive = Number(age >= (air.cooling ?? -1)), burst = s.emberBurst ? .37 + 1.13 * (.5 + .5 * Math.cos(turn * (s.emberBurst * (t - age) + apart.bursts))) ** 5 : 1
    const glow = alive * ramp(0, .07, u) * (1 - ramp(.63, 1, u)) * burst
    const size = ash ? mm(s.ashSize) * (.45 + r[1]) : mm(s.emberSize) * (.67 + .76 * r[2]) * 2.25, spin = phase + (t * s.ashFlutter + apart.flutter) * (1.4 + 3 * r[1])
    if (ash) return { ...at(age), wide: size, tall: size * (.2 + .8 * Math.abs(Math.cos(spin))), spin, glow: glow * (.25 + .75 * s.ashLight) }
    // The streak covers the flight of one short exposure, as in moteVS.
    const p = at(age), next = at(age + .014), far = Math.hypot(next.x - p.x, next.y - p.y, next.z - p.z)
    const back = far && Math.min(12 * size / 2.25, far * s.emberTrail) * enlarged / far
    return { ...p, wide: size, tall: size, spin: 0, glow: glow * shine(.15, s.emberGlow), bloom: .7 + .25 * s.emberGlow,
      tail: { x: p.x - (next.x - p.x) * back, y: p.y - (next.y - p.y) * back, z: p.z - (next.z - p.z) * back } }
  }
  if (id === 'glitter') {
    const out = Math.sqrt(r[2]) * s.glitterReach, age = fract(r[1] + (t * s.glitterFall * g / s.glitterHeight + apart.foil) * (.7 + .6 * r[3])), wave = t * .58 + phase
    const x = -.48 + out * Math.cos(phase), y = s.glitterHeight * (1 - age), z = s.glitterZ + out * Math.sin(phase), [a, b, c] = eddy(x, y, z, t), d = s.glitterDrift
    const spin = phase + turn * (t * s.glitterSpin + apart.tumble) * (.41 + .86 * r[3]), size = mm(s.glitterSize) * 3.7 * (.62 + .68 * r[1])
    return { x: x + d * (.28 * Math.sin(wave) + Math.tanh(wind) * age + .21 * a), y: y + d * (.16 * Math.cos(2.3 * wave) + .21 * b), z: z + d * (.26 * Math.cos(wave) + .21 * c),
      wide: size * (.57 + .43 * Math.abs(Math.cos(spin))), tall: size, spin, glow: ramp(0, .06, age) * (1 - ramp(.92, 1, age)) * shine(0, 1.4 * s.glitterGain * (.3 + .9 * Math.abs(Math.cos(spin)) ** 6)),
      bloom: .8 + .15 * s.glitterGain, tint: tint(s.glitterHue / 360 + s.glitterSpread * (r[3] - .5)), star: s.glitterStars }
  }
  const group = i % 13 + s.moteSeed, clock = t * s.flySpeed + apart.flies, beat = clock * (.95 + 1.27 * r[3]), away = .4 + .84 * r[1]
  const cx = hash(group + 5.4) * 9 - 4.5, cy = .54 + 2.18 * hash(group), cz = 7 * hash(group + .71), [a, b, c] = eddy(cx, cy, cz, clock)
  const blink = s.flyBlink ? .06 + .94 * sat(.48 + .52 * Math.cos(phase + turn * (s.flyBlink * t + apart.blinks) * (.85 + .31 * r[2]))) ** 4 : 1, size = mm(s.flySize) * (.74 + .52 * r[3]) * 5
  return { x: cx + .42 * a + .6 * Math.tanh(wind) * Math.sin(clock * .61) + Math.sin(phase + beat) * away, y: .15 + Math.abs(cy + .42 * b + .52 * Math.sin(13 * r[2] + beat * 1.24) * away),
    z: cz + .42 * c + Math.cos(beat * .93 + 13 * r[1]) * away, wide: size, tall: size, spin: 0, glow: .1 + .9 * blink * shine(0, s.flyGlow), bloom: .6 + .3 * s.flyGlow }
}
