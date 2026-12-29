import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { zones, waterZones, zoneLabels, type GradeSettings, type Zone } from '@waterfallsim/studio/scene/zones'

/** The order is also the shader's uniform table. Keep keys independent
 * of menu position so old links always target the same control. */
export const zoneNames = {
  reveal: 'Second scene',
  bloom: 'Bloom',
  halation: 'Halation',
  julia: 'Julia mix',
  orbitLens: 'Fractal refraction',
  orbitLight: 'Orbit light',
  glitch: 'Data corruption',
  demoMix: 'Demoscene mix',
} as const

export type Coverage = 'through' | 'zones'
export type ZoneEffect = keyof typeof zoneNames
export type ZoneSend = `send${Capitalize<ZoneEffect>}${Zone}`
export const effects = Object.keys(zoneNames) as ZoneEffect[]
export const effectFor = (k: string): k is ZoneEffect => Object.hasOwn(zoneNames, k)
export const sendKey = (fx: ZoneEffect, z: Zone) =>
  ('send' + fx.charAt(0).toUpperCase() + fx.slice(1) + z) as ZoneSend

const surface: Readonly<Record<ZoneEffect, string>> = {
  reveal: 'the other A/B scene. Choose Through water or Material zones in A/B and open the fader',
  bloom: 'the bloom source. Its light can spill over a silhouette',
  halation: 'the warm halo around highlights',
  julia: 'the fractal mix, including refraction and light',
  orbitLens: 'the amount of fractal bending. Set Julia mix and Fractal refraction above zero',
  orbitLight: 'the light from fractal orbits. Raise Julia mix to see it',
  glitch: 'digital breakup and displaced blocks',
  demoMix: 'the active demoscene effect',
}
const sends = new Map<ZoneSend, ZoneEffect>()
type Dial = Parameters<typeof defineDials>[0][string]
const entries = {} as Record<ZoneSend, Dial>
for (const fx of effects) {
  for (const z of zones) {
    const key = sendKey(fx, z)
    sends.set(key, fx)
    entries[key] = [
      fx === 'reveal' && !waterZones.includes(z) ? 0 : 100,
      `${zoneNames[fx]} · ${zoneLabels[z]}`,
      0,
      100,
      0.1,
      '%',
      `Scale ${surface[fx]} on ${zoneLabels[z].toLowerCase()}. The main control sets the ceiling.`,
    ]
  }
}
export const optics = defineDials({
  revealLevel: [
    100,
    'Scene transmission',
    0,
    100,
    0.1,
    '%',
    'Set the most light the second scene can contribute, before the A/B fader and zone amounts.',
  ],
  revealExposure: [
    0,
    'Second scene exposure',
    -5,
    5,
    0.01,
    'EV',
    'Brighten or darken light from the second scene before the first scene applies its optics.',
  ],
  revealBend: [
    100,
    'Second scene refraction',
    0,
    300,
    0.1,
    '%',
    'Scale distortion from the water normal. At zero the view through water is stable while the surface still moves.',
  ],
  revealHaze: [
    0,
    'Second scene diffusion',
    0,
    12,
    0.05,
    'px',
    'Soften the second scene as if it were behind frosted glass. Measured at a picture height of 1080 pixels.',
  ],
  revealDepth: [
    100,
    'Transmission depth',
    0,
    160,
    0.1,
    '%',
    'Set how strongly water absorbs the second scene. Lower values make deeper water more transparent. Surface reflection stays intact.',
  ],
  revealMask: [
    0,
    'Follow Color mask',
    0,
    100,
    0.1,
    '%',
    'Limit the second scene by the height, wetness and speed ranges set in Color. At zero it ignores that mask.',
  ],
})
export const spatialEffects = [
  'bloom',
  'halation',
  'julia',
  'orbitLens',
  'orbitLight',
  'glitch',
  'demoMix',
] as const
type Spatial = (typeof spatialEffects)[number]

export type FollowKey = `mask${Capitalize<Spatial>}`
export const followKey = (fx: Spatial) => ('mask' + fx.charAt(0).toUpperCase() + fx.slice(1)) as FollowKey
const followEntries = {} as Record<FollowKey, Dial>
for (const fx of spatialEffects) {
  followEntries[followKey(fx)] = [
    0,
    zoneNames[fx] + ' · Follow mask',
    0,
    100,
    0.1,
    '%',
    'Limit ' +
      zoneNames[fx].toLowerCase() +
      ' using the feathered ranges in Color → Mask. Zero leaves the seven levels unfiltered.',
  ]
}
const follows = defineDials(followEntries)
export const sendDials = defineDials(entries)
export const effectControls = { ...sendDials.controls, ...optics.controls, ...follows.controls }
export const effectDefaults = { ...sendDials.defaults, ...optics.defaults, ...follows.defaults }
export const effectAdvice = { ...sendDials.advice, ...optics.advice, ...follows.advice }
export type EffectSettings = typeof effectDefaults
export const effectKeys = Object.keys(effectDefaults) as (keyof EffectSettings)[]
export const opticalKeys = Object.keys(optics.defaults) as (keyof typeof optics.defaults)[]
export const sendFor = (name: string) =>
  sends.get(name as ZoneSend) ??
  (Object.hasOwn(optics.controls, name)
    ? 'reveal'
    : Object.hasOwn(follows.controls, name)
      ? spatialEffects.find((fx) => followKey(fx) === name)
      : undefined)

export function zonePatchFor(fx: ZoneEffect, choose: (z: Zone) => number) {
  return Object.fromEntries(zones.map((z) => [sendKey(fx, z), choose(z)])) as Partial<EffectSettings>
}
export const zoneIsEdited = (s: EffectSettings, fx: ZoneEffect) =>
  zones.some((z) => s[sendKey(fx, z)] !== effectDefaults[sendKey(fx, z)]) ||
  (fx === 'reveal' ? s.revealMask > 0 : s[followKey(fx)] > 0)

export interface Reveal {
  coverage: Coverage
  progress: number
}
export const relevantZones = (mode?: Coverage) => (mode === 'through' ? waterZones : zones)
export const visibleReveal = (s: EffectSettings, mode: Coverage) =>
  s.revealLevel > 0 && relevantZones(mode).some((z) => s[sendKey('reveal', z)] > 0)

const dry = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] as const
export function revealUniforms(s: EffectSettings, pair?: Reveal) {
  if (!pair || pair.progress <= 0 || !visibleReveal(s, pair.coverage)) return dry
  const thru = pair.coverage === 'through'
  const strength = Math.min(1, pair.progress) * s.revealLevel * 0.0001
  return [
    thru ? 1 : 2,
    2 ** s.revealExposure,
    s.revealBend * 0.01,
    s.revealHaze / 1080,
    s.revealDepth * 0.01,
    s.revealMask * 0.01,
    0,
    0,
    ...zones.map((z) => (thru && !waterZones.includes(z) ? 0 : strength * s[sendKey('reveal', z)])),
    0,
  ]
}

// Only spatial effects need the visible coverage after every layer has
// blended. A disabled effect keeps its saved sends but allocates nothing.
type PostSettings = EffectSettings &
  Record<Spatial, number> & { demo: string; demoBypass?: boolean; juliaBypass?: boolean; bashBypass?: boolean; filmBypass?: boolean; filmWet?: number } & Pick<
    GradeSettings,
    'gradeFloor' | 'gradeCeiling' | 'gradeDry' | 'gradeWet' | 'gradeSlow' | 'gradeFast' | 'gradeInvert'
  >
export function restricted(s: Pick<GradeSettings, 'gradeFloor' | 'gradeCeiling' | 'gradeDry' | 'gradeWet' | 'gradeSlow' | 'gradeFast' | 'gradeInvert'>) {
  // Opening both ends covers every clamped signal, including swapped endpoints.
  return (
    s.gradeInvert ||
    Math.abs(s.gradeCeiling - s.gradeFloor) < 32 ||
    Math.abs(s.gradeWet - s.gradeDry) < 100 ||
    Math.abs(s.gradeFast - s.gradeSlow) < 30
  )
}
const banks = spatialEffects.map((fx) => zones.map((z) => sendKey(fx, z)))
const maskKeys = spatialEffects.map(followKey)
const inactive = new Float32Array(4 + 8 * spatialEffects.length)
export function spatialActive(s: PostSettings, fx: Spatial) {
  return !!s[fx] &&
    (fx !== 'glitch' || !s.bashBypass) &&
    (fx !== 'halation' || (!s.filmBypass && s.filmWet !== 0)) &&
    (fx !== 'demoMix' || (!s.demoBypass && s.demo !== 'Off')) &&
    ((fx !== 'julia' && fx !== 'orbitLens' && fx !== 'orbitLight') || (!s.juliaBypass && !!s.julia))
}

/** Predict only the first missing attachment layout for the control being
 * approached. A scene reveal takes its own path, outside the post effects. */
export function coverageForEdit(s: PostSettings, key: string) {
  const fx = effectFor(key) ? key : sendFor(key)
  if (!fx || fx === 'reveal' || !spatialActive(s, fx)) return
  const current = coverageUniforms(s)
  if (key === followKey(fx)) return restricted(s) && !current[1] ? 'mask' : undefined
  if (!current[0]) return 'zones'
}

export function coverageUniforms(s: PostSettings, skip = false) {
  if (skip) return inactive
  let result: Float32Array | undefined
  for (let i = 0; i < spatialEffects.length; i++) {
    const fx = spatialEffects[i]!
    if (!spatialActive(s, fx)) continue
    const bank = banks[i]!
    const follow = s[maskKeys[i]!] && restricted(s) ? s[maskKeys[i]!] / 100 : 0
    let changed = follow > 0
    for (const key of bank)
      if (s[key] !== 100) {
        changed = true
        break
      }
    if (!changed) continue
    result ??= new Float32Array(inactive.length)
    if (follow > 0) {
      // Pack into the unused eighth send, leaving every previous offset intact.
      result[1] = 1
      result[4 + i * 8 + 7] = follow
    }
    result[0] = result[0]! + (1 << i)
    for (let k = 0; k < bank.length; k++) result[4 + i * 8 + k] = s[bank[k]!] / 100
  }
  return result ?? inactive
}
