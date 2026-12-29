import { moonBlocked, moonColor, type MoonbeamKey, type MoonState } from '@waterfallsim/studio/scene/moonlight'
import type { SceneCrop } from '@waterfallsim/studio/scene/scene-crop'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { dayAt, moonWaxing } from '@waterfallsim/studio/scene/sky-clock'
import { sequence, type Tint } from '@waterfallsim/studio/ui/lunar-disc'

/** Where everything sits in the picture, in its own units. */
export interface GlassPlan {
  phone: boolean
  width: number
  height: number
  moon: { x: number, y: number, radius: number }
  /** The source of the fan, behind the disc. */
  lens: { x: number, y: number }
  /** Half angles of the fan at the narrowest and widest setting, and the
   * radius of the arc that the two diamonds slide on. */
  fan: { from: number, to: number, arc: number, reach: number, inner: number, narrow: number }
  /** The top edge of the scene, the lip and the foot of the falls. */
  scene: { top: number, lip: number, foot: number }
}
export function glassPlan(width: number, height: number, phone: boolean): GlassPlan {
  if (!phone) return {
    phone, width, height, moon: { x: 526, y: 150, radius: 123 }, lens: { x: 526, y: 117 },
    fan: { from: .63, to: 1.24, arc: 309, reach: 605, inner: 132, narrow: .62 }, scene: { top: 116, lip: 258, foot: 486 },
  }
  // A phone keeps the same face at any height. A short one gets a smaller moon.
  const tall = Math.min(1.12, height / 632), radius = Math.min(107 * Math.min(1.1, tall), width * .34), y = 71 * tall + radius
  return {
    phone, width, height, moon: { x: width / 2, y, radius }, lens: { x: width / 2, y },
    fan: { from: .345, to: .765, arc: 214 * tall, reach: 472 * tall, inner: radius, narrow: .36 },
    scene: { top: y + radius * .1, lip: y + radius * .93, foot: height * .8 },
  }
}

/** The moon in words, as Orrery would call it. */
export function moonName({ orbital, phase, sun, eclipse, radius, altitude }: MoonState, s: Settings, seconds: number) {
  if (!radius) return 'No moon'
  if (altitude <= 0) return 'Below horizon'
  if (eclipse > .9999) return 'Total eclipse'
  if (eclipse > .001) return 'Partial eclipse'
  if (phase > .985) return 'Full moon'
  if (phase < .015) return 'New moon'
  // The orbit tells waxing from waning wherever the moon is seen from. By
  // hand, light on the right limb grows toward full, as seen from the north.
  const waxing = orbital ? moonWaxing(s, dayAt(s, seconds)) : sun[0] > 0
  if (Math.abs(phase - .5) < .03) return waxing ? 'First quarter' : 'Last quarter'
  return `${waxing ? 'Waxing' : 'Waning'} ${phase > .5 ? 'gibbous' : 'crescent'}`
}

export interface Look {
  /** The color of moonlight against that of an ordinary gray moon. */
  tint: Tint
  /** Light the moon gives to the air and the ground, 0 to 1. */
  light: number
  beams: number
  mist: number
  corona: number
  ring: number
  glint: number
  bow: number
}
/** Moonlight as the stills of the example have it. */
const plain = moonColor({ moonType: 'Cratered', moonWarmth: 0 })
/** How strongly each effect shows on the example: its setting times the light
 * of the shared Orrery moon. The example has spray and a pool of its own, so
 * a trim shows here also when the scene has nothing for it to light. */
export function lookFor(s: Settings, state: MoonState): Look {
  const light = moonBlocked(s, state) ? 0 : 1 - Math.exp(-1.7 * state.gain), body = moonColor(s), beams = light * s.moonShafts / 100
  return {
    tint: [body[0] / plain[0], body[1] / plain[1], body[2] / plain[2]],
    light,
    beams,
    // These three are lit by the color of the moonlight, which has its strength.
    // The cloud catches the beams, so it is dark without them.
    mist: light ? s.moonShafts / 100 * s.moonBeamMist : 0,
    corona: light * s.moonCorona,
    ring: light * s.moonRing,
    glint: light ? s.moonGlint : 0,
    bow: light ? s.bowMoon : 0,
  }
}

/** Where the example waterfall stands in its stills: the middle of the water,
 * its lip and its foot, each from zero to one, and the shape of a still. */
export const exampleFalls = { x: .5, lip: .279, foot: .693, aspect: 16 / 9 } as const
/** The part of a still that puts the lip and the foot where the plan has them. A
 * window wider than a still spreads it by a tenth at most. Past that the
 * shader mirrors the rocks at the sides. */
export function exampleCrop({ scene, height: tall }: GlassPlan, shape: number): SceneCrop {
  const { x, lip, foot, aspect } = exampleFalls, box = tall - scene.top
  const height = (foot - lip) * box / (scene.foot - scene.lip), across = height * shape / aspect
  return { x, y: lip + height * (.5 - (scene.lip - scene.top) / box), width: Math.max(Math.min(1, across), across / 1.1), height }
}

type C = CanvasRenderingContext2D
type Stop = readonly [number, string]
function halo(c: C, x: number, y: number, r: number, alpha: number, stops: readonly Stop[]) {
  if (alpha <= 0) return
  const paint = c.createRadialGradient(x, y, 0, x, y, r)
  for (const [at, color] of stops) paint.addColorStop(at, color)
  c.globalAlpha = Math.min(1, alpha)
  c.fillStyle = paint
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
  c.globalAlpha = 1
}

/** Night sky behind the disc. `shine` is the light around a risen moon. */
export function paintSky(c: C, plan: GlassPlan, shine: number) {
  const { width: w, height: h, moon } = plan, night = c.createLinearGradient(0, 0, 0, h)
  for (const [at, color] of [[0, '#060e20'], [.44, '#102443'], [1, '#010810']] as const) night.addColorStop(at, color)
  c.fillStyle = night
  c.fillRect(0, 0, w, h)
  const random = sequence(731)
  c.fillStyle = '#d6eeff'
  for (let i = 0; i < w * .55; i++) {
    const x = random() * w, y = random() * h * .53, size = random() ** 6
    c.globalAlpha = .1 + random() * .79
    c.beginPath()
    c.arc(x, y, .35 + size * .69, 0, 7)
    c.fill()
  }
  c.globalAlpha = 1
  halo(c, moon.x, moon.y, moon.radius * 3.65, shine ? .5 + Math.min(.5, shine * .5) : .07, [
    [0, '#aed1ff'], [.28, 'rgba(116,153,226,.91)'], [.39, 'rgba(91,132,204,.66)'], [.63, 'rgba(39,74,133,.4)'], [1, 'rgba(17,42,109,0)'],
  ])
}

// Direction and distance of every pixel from the lens, kept for the few
// sizes in use: the picture itself and the preset prints.
interface FanMap { angle: Uint16Array, distance: Float32Array }
const maps = new Map<string, FanMap>(), bins = 2048, perRadian = 560
function fanMap(w: number, h: number, plan: GlassPlan): FanMap {
  const key = [w, h, plan.width, plan.height].join()
  const known = maps.get(key)
  if (known) return known
  const angle = new Uint16Array(w * h), distance = new Float32Array(w * h), scale = plan.width / w
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = (i + .5) * scale - plan.lens.x, y = (j + .5) * scale - plan.lens.y
    distance[j * w + i] = Math.hypot(x, y)
    angle[j * w + i] = Math.min(bins - 1, Math.max(0, Math.round(Math.atan2(x, y) * perRadian + bins / 2)))
  }
  if (maps.size > 5) maps.clear()
  const map = { angle, distance }
  maps.set(key, map)
  return map
}
/** The strong shafts: direction, strength and width. Fine ones fill in. */
const shafts = [
  [-1.25, .13, .045], [-1.09, .16, .05], [-.98, 1.14, .035], [-.82, .5, .059], [-.65, .73, .028], [-.525, .34, .078], [-.24, .39, .06], [-.11, .33, .017],
  [.031, .28, .072], [.265, .18, .12], [.38, .35, .064], [.57, .4, .05], [.678, .62, .025], [.82, .45, .036], [.97, 1.06, .035], [1.14, .16, .053], [1.35, .104, .03],
] as const

export type FanSettings = Pick<Settings, 'moonBeamWidth' | 'moonBeamSoftness' | 'moonBeamReach' | 'moonBeamShade' | 'moonWarmth'>
/** Position of the beam width between its ends. Equal steps of the diamond
 * are equal ratios, since 0.5× and 2× are as far from 1×. */
export const spreadAt = (width: number) => Math.log(width / .3) / Math.log(10)
export const spreadFor = (at: number) => .3 * 10 ** Math.min(1, Math.max(0, at))

/** Brightness of the fan by direction. Exported so a test can measure it. */
export function fanProfile(s: FanSettings, plan: GlassPlan) {
  const random = sequence(673), spread = plan.fan.narrow + plan.fan.narrow * .97 * spreadAt(s.moonBeamWidth)
  const profile = new Float32Array(bins)
  for (let n = 0; n < 92; n++) {
    const [at, strength, width] = shafts[n] ?? [random() * 2.24 - 1.12, .099 * random() + .02, .003 + random() * .041]
    const middle = at * spread, soft = width * spread * (.33 + s.moonBeamSoftness * .67)
    const density = strength * Math.max(.04, 1 + (random() - .43) * .72 * s.moonBeamShade)
    const first = Math.max(0, Math.floor((middle - soft * 3.9) * perRadian + bins / 2)), last = Math.min(bins - 1, Math.ceil((middle + soft * 3.9) * perRadian + bins / 2))
    for (let i = first; i <= last; i++) profile[i]! += Math.exp(-((((i - bins / 2) / perRadian - middle) / soft) ** 2) * .73) * density
  }
  for (let i = 0; i < bins; i++) {
    // With less shadow, light also reaches the gaps between the shafts.
    const out = Math.abs(i - bins / 2) / (perRadian * spread), fill = .085 + .3 * (1 - s.moonBeamShade)
    profile[i] = 1 - Math.exp(-(profile[i]! + fill * Math.exp(-out * out * .79)) * 1.51)
  }
  return profile
}

/** The fan is enlarged like the disc, so it is lifted to be seen over it. */
const beamGain = 1.5

/** The projected fan, the glow and the ring, for a layer that is screened
 * over the scene. `c` has its own resolution. */
export function paintOptics(c: C, plan: GlassPlan, s: FanSettings, look: Look) {
  const { width: w, height: h } = c.canvas, { moon, fan } = plan, scale = w / plan.width
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, w, h)
  if (!look.light) return
  if (look.beams > 0) {
    const image = c.createImageData(w, h), { data } = image, profile = fanProfile(s, plan), { angle, distance } = fanMap(w, h, plan)
    const reach = fan.reach * (.61 + .39 * s.moonBeamReach), energy = look.beams * 255 * beamGain, t = s.moonWarmth
    const red = 171 + t * 69, green = 209 + t * 7, blue = 255 - Math.max(0, t) * 84
    for (let i = 0; i < angle.length; i++) {
      const d = Math.min(1, Math.max(0, (distance[i]! - fan.inner) / (reach - fan.inner)))
      const v = profile[angle[i]!]! * (1 - d) * (1 - d) * (1 + d * .69) * energy
      if (v < .5) continue
      const k = i * 4
      data[k] = red
      data[k + 1] = green
      data[k + 2] = blue
      data[k + 3] = v
    }
    c.putImageData(image, 0, 0)
  }
  c.setTransform(scale, 0, 0, scale, 0, 0)
  c.globalCompositeOperation = 'screen'
  const { x, y, radius } = moon
  halo(c, x, y, radius * 1.24, look.light * .75, [[0, '#c7e2ff'], [.8, 'rgba(199,226,255,.8)'], [.83, 'rgba(176,212,255,.42)'], [1, 'rgba(150,195,255,0)']])
  halo(c, x, y, radius * 1.97, look.corona * .84, [[0, '#bedcfb'], [.47, 'rgba(179,214,255,.76)'], [.6, 'rgba(121,172,247,.33)'], [1, 'rgba(104,164,253,0)']])
  halo(c, x, y, radius * 2.34, look.ring * .6, [
    [0, 'rgba(125,190,255,0)'], [.678, 'rgba(125,190,255,0)'], [.723, 'rgba(112,165,255,.32)'], [.745, 'rgba(255,193,142,.25)'],
    [.755, 'rgba(255,168,187,.14)'], [.785, 'rgba(255,168,187,0)'], [1, 'rgba(255,168,187,0)'],
  ])
  halo(c, x, plan.scene.lip, radius * .93, look.light * .7, [[0, 'rgba(149,201,255,.66)'], [.8, 'rgba(116,166,251,.08)'], [1, 'rgba(77,119,232,0)']])
  c.globalCompositeOperation = 'source-over'
}

/** The five parts of the picture that take a hand, and what each one edits.
 * The first setting is the level. */
export const opticKeys = {
  light: ['moonLight', 'moonWarmth', 'moonCorona', 'moonRing'],
  beams: ['moonShafts', 'moonBeamWidth', 'moonBeamSoftness', 'moonBeamReach', 'moonBeamShade'],
  mist: ['moonBeamMist'],
  bow: ['bowMoon'],
  glint: ['moonGlint'],
} as const satisfies Record<string, readonly MoonbeamKey[]>
export type Optic = keyof typeof opticKeys
export const optics = Object.keys(opticKeys) as Optic[]
export const opticFor = (key: string) => optics.find(id => (opticKeys[id] as readonly string[]).includes(key))
export const opticName: Record<Optic, string> = { light: 'Moonlight', beams: 'Beams', mist: 'Mist', bow: 'Moonbow', glint: 'Glint' }
/** Short names for the faceplate. Search and labels keep the full ones. */
export const trimName: Record<MoonbeamKey, string> = {
  moonLight: 'Moonlight', moonWarmth: 'Tone', moonCorona: 'Glow', moonRing: 'Halo', moonShafts: 'Beams', moonBeamWidth: 'Spread',
  moonBeamSoftness: 'Edge', moonBeamReach: 'Reach', moonBeamShade: 'Shadow', moonBeamMist: 'Mist', bowMoon: 'Moonbow', moonGlint: 'Glint',
}
