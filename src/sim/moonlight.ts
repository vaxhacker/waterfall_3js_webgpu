import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { lunarGain } from '@waterfallsim/studio/scene/illumination'
import { orbitalIrradiance } from '@waterfallsim/studio/scene/lighting'
import { liquidState, shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { manualSky, orreryAt, type Axis } from '@waterfallsim/studio/scene/orrery'
import { sprayAngle } from '@waterfallsim/studio/scene/water-light'
import { planetTypes } from '@waterfallsim/studio/scene/setting-options'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'

// Trims for light the renderer already takes from the Orrery moon. Every
// default is the value that was fixed in the shaders before the dial.
export const moonlight = defineDials({
  moonWarmth: [
    0, 'Moon tone', -1, 1, 0.01, '',
    'Shift moonlight from cold blue through its own color to amber. The surface of the disc keeps its color.',
  ],
  moonGlint: [
    1, 'Silver glint', 0, 4, 0.01, '×',
    'Set the bright reflection of the moon on water and wet stone. The even light on those surfaces stays the same.',
  ],
  moonCorona: [
    0, 'Moon glow', 0, 3, 0.01, '×',
    'Spread a soft glow through the air around the disc. It fades with the phase, an eclipse and the horizon.',
  ],
  moonRing: [
    0, 'Lunar ring', 0, 3, 0.01, '×',
    'Light the ice crystals in a wide ring around the moon. SunO))) sets the angle, width and color spread of the crystals.',
  ],
  moonBeamWidth: [
    1, 'Beam width', 0.3, 3, 0.01, '×',
    'Fan the moon beams into a few broad shafts or many narrow ones. They always point away from the moon.',
  ],
  moonBeamSoftness: [
    1, 'Beam softness', 0.2, 3, 0.01, '×',
    'Blur the edges between moon beams and the dark gaps. Low values cut hard shafts.',
  ],
  moonBeamReach: [
    1, 'Moon beam reach', 0.3, 3, 0.01, '×',
    'Carry the beams further across the picture before the air absorbs them.',
  ],
  moonBeamShade: [
    1, 'Moon beam shadow', 0, 1, 0.01, '',
    'Let ridges, trees and falling water block the beams. Lower values fill in those shadows.',
  ],
  moonBeamMist: [
    0, 'Moonlit mist', 0, 4, 0.01, '×',
    'Catch the beams in the cloud of spray around the falls. Mist placement in Water light & rainbows moves the cloud.',
  ],
})

/** Everything Moonbeamz edits. The first three existed before it, in
 * Orrery and in Water light & rainbows, and keep their keys. */
export const moonbeamKeys = [
  'moonLight', 'moonShafts', 'bowMoon', ...(Object.keys(moonlight.defaults) as (keyof typeof moonlight.defaults)[]),
] as const satisfies readonly Parameter[]
export type MoonbeamKey = typeof moonbeamKeys[number]

const rad = Math.PI / 180
const length = (a: Axis) => Math.hypot(...a)

/** The multiplier on the color of moonlight. Exactly white at zero. */
export function moonTone(warmth: number): Axis {
  const far: Axis = warmth < 0 ? [.6, .88, 1.3] : [1.3, .92, .52]
  const t = Math.min(1, Math.abs(warmth))
  return [1 + (far[0] - 1) * t, 1 + (far[1] - 1) * t, 1 + (far[2] - 1) * t]
}

/** Surfaces that the renderer lights in a warm color. */
export function warmMoon(surface: Settings['moonType']) {
  const type = planetTypes.indexOf(surface)
  return type === 0 || type === 2 || type >= 6 && type <= 10
}

/** The color a moon reflects before that trim, from its surface. The same
 * split as common.wgsl:satelliteTint. */
export function moonColor(s: Pick<Settings, 'moonType' | 'moonWarmth'>): Axis {
  const body: Axis = warmMoon(s.moonType) ? [1, .65, .37] : [.53, .74, 1], tone = moonTone(s.moonWarmth)
  return [body[0] * tone[0], body[1] * tone[1], body[2] * tone[2]]
}

export function moonlightUniforms(s: Settings, gain: number) {
  // A shaft gain of 3 is the ceiling at full moon. Glow and ring follow the
  // same curve, so all of the light in the air dims together.
  const air = gain / 3
  return [
    1 / s.moonBeamWidth, 1 / s.moonBeamSoftness, 1 / s.moonBeamReach, 1 - s.moonBeamShade,
    s.moonBeamMist, s.moonCorona * air, s.moonRing * air, s.moonGlint,
    ...moonTone(s.moonWarmth), 0,
  ]
}

/** Direction of the sun seen on the face of the moon: right, up and toward
 * the viewer. The shader lights the disc in the same frame. */
function incidence(s: Settings, axis: Axis, azimuth: number, sun?: Axis): Axis {
  if (!sun) {
    // Hand-set phases turn with the tilt that the disc is drawn at.
    const phase = s.moonPhase * rad, height = s.worldSunHeight * rad, roll = s.ringTilt * rad
    // Roll rotates the two coordinates on the disc and leaves the component toward
    // the viewer unchanged. The terminator turns while the lit area stays fixed.
    const x = Math.sin(phase) * Math.cos(height), y = Math.sin(height)
    return [
      x * Math.cos(roll) - y * Math.sin(roll), x * Math.sin(roll) + y * Math.cos(roll),
      Math.cos(phase) * Math.cos(height),
    ]
  }
  const right: Axis = [Math.cos(azimuth * rad), 0, Math.sin(azimuth * rad)]
  const up: Axis = [
    right[1] * axis[2] - right[2] * axis[1], right[2] * axis[0] - right[0] * axis[2], right[0] * axis[1] - right[1] * axis[0],
  ]
  const dot = (a: Axis) => a[0] * sun[0] + a[1] * sun[1] + a[2] * sun[2]
  return [dot(right), dot(up), -dot(axis)]
}

/** The moon as the renderer sees it, from the shared Orrery model or from
 * the hand-set sky. Read-only: nothing here writes a setting. */
export function moonState(s: Settings, seconds: number) {
  const orbit = s.orreryEnabled ? orreryAt(s, seconds) : undefined
  const { star, moon } = orbit ?? manualSky(s, seconds)
  const bounce = orbit?.moon.bounce ?? orbitalIrradiance(s.moon, s.moonPhase, s.moonLight, s.worldSunHeight)
  const gain = lunarGain(s, bounce, moon.altitude, moon.phase)
  const orbital = !!orbit && !s.orreryPhaseLock
  return {
    orbital,
    axis: moon.axis,
    altitude: moon.altitude,
    azimuth: moon.azimuth,
    radius: moon.radius,
    phase: moon.phase,
    sun: incidence(s, moon.axis, moon.azimuth, orbital ? orbit.moon.light : undefined),
    // Apparent radii in degrees, used to draw the umbra and penumbra.
    shadow: orbital ? orbit.shadow : 0,
    star: star.radius,
    eclipse: orbit?.eclipse ?? 0,
    bounce,
    gain,
    beams: s.moonShafts * .01 * gain,
  }
}
export type MoonState = ReturnType<typeof moonState>

/** Eclipse depth at a point on the disc, from 0 in sunlight to 1 in the
 * umbra. This is the expression in planetarium.wgsl:globeShade. */
export function hostShade({ shadow, star, sun, radius }: Pick<MoonState, 'shadow' | 'star' | 'sun' | 'radius'>, x: number, y: number) {
  if (!shadow || sun[2] <= 0) return 0
  // On the unit sphere the projected radii are sines of the angular radii. Each
  // point on the disc offsets the apparent star by (x,y) times the projected moon
  // radius.
  const size = Math.sin(radius * rad), width = Math.sin(star * rad)
  const offset = Math.hypot(sun[0] + x * size, sun[1] + y * size)
  // The squared angular ratio caps the covered fraction for a small host. The soft
  // edge applies even at the centre. A 0.5° host on a 1° star gives ¼ ×
  // smoothstep(0,1,¾) ≈ 0.211 there.
  const depth = Math.min(1, shadow / star) ** 2
  const t = Math.min(1, Math.max(0, (Math.sin(shadow * rad) - offset + width) / (2 * width)))
  return depth * t * t * (3 - 2 * t)
}

/** Why the moon gives no light to the air, in the order to fix it. */
export function moonBlocked(s: Settings, state: MoonState) {
  if (!state.radius) return 'No moon'
  if (state.altitude <= 0) return 'Below horizon'
  const dark = state.orbital ? state.phase < 1e-6 : Math.abs(s.moonPhase) === 180
  if (dark) return 'New moon'
  if (!s.moonLight) return 'Moonlight off'
  if (state.eclipse > .9999) return 'Total eclipse'
  return ''
}

/** Mist and spray that a beam can catch, as in rainbow.wgsl:airborneSpray. */
const airborne = (s: Settings) =>
  s.mist * .0074 + s.spray * .0055 * Math.sqrt(Math.max(0, s.flow) / 10.5)

export const moonEffects = ['light', 'glint', 'glow', 'ring', 'beams', 'mist', 'bow'] as const
export type MoonEffect = typeof moonEffects[number]
export const effectKey = {
  light: 'moonLight', glint: 'moonGlint', glow: 'moonCorona', ring: 'moonRing',
  beams: 'moonShafts', mist: 'moonBeamMist', bow: 'bowMoon',
} as const satisfies Record<MoonEffect, MoonbeamKey>

/** What each effect is doing: its authored value, and the reason in words
 * if it is set but cannot appear. An empty reason means it reaches the
 * picture. The view is optional, since only the open window has a camera. */
export function effectState(s: Settings, state: MoonState, id: MoonEffect, view?: MoonView) {
  const value = s[effectKey[id]]
  if (!value) return { value, reason: 'Off' }
  return { value, reason: moonBlocked(s, state) || effectBlocked(s, id, view) }
}
function effectBlocked(s: Settings, id: MoonEffect, view?: MoonView) {
  if ((id === 'beams' || id === 'mist') && view && !view.beams) return 'Moon is out of view'
  if (id === 'mist') {
    if (!s.moonShafts) return 'Raise Moon beams'
    if (airborne(s) < .001) return 'No mist or spray'
  }
  if (id === 'bow') {
    if (!s.bowGain) return 'Spray rainbow is off'
    const water = liquidState(s)
    if (!shareOf(water, 'Water') && !shareOf(water, 'Methane')) return 'Needs water or methane'
    if (!sprayAngle(water, 0, 1)) return 'No bow at this angle'
    if (airborne(s) < .001) return 'No mist or spray'
    if (view && !view.bow) return 'Turn away from the moon'
  }
  return ''
}

/** Whether the camera can see the source and the bow opposite to it. */
export interface MoonView { beams: boolean; bow: boolean }
type Lens = { forward: Axis; fov: number; aspect: number }
export function moonView(s: Settings, { axis }: Pick<MoonState, 'axis'>, { forward, fov, aspect }: Lens): MoonView {
  const facing = (axis[0] * forward[0] + axis[1] * forward[1] + axis[2] * forward[2]) / Math.max(1e-9, length(forward))
  const angle = Math.acos(Math.min(1, Math.max(-1, facing))) / rad
  // Shafts are traced in the picture. The source may lie past the edge,
  // but not behind the lens. The bow circles the point opposite the moon.
  const half = Math.atan(Math.tan(fov * rad / 2) * Math.hypot(1, aspect)) / rad
  const radius = (sprayAngle(liquidState(s), 0, 1) ?? 0) / rad
  return { beams: angle < 88, bow: Math.abs(180 - angle - radius) < half }
}

/** The control that explains an idle dial. The hint is for search and for
 * the space under the control. It never changes the scene. */
export function moonEntry(key: string, s: Settings): { focus: Parameter; hint?: string } | undefined {
  if (!(moonbeamKeys as readonly string[]).includes(key)) return
  const visible = s.orreryEnabled ? s.orreryMoonRadius : s.moon
  if (!visible) return { focus: key as MoonbeamKey, hint: 'Give the moon a radius in Orrery to see its light.' }
  if (key !== 'moonLight' && !s.moonLight)
    return { focus: 'moonLight', hint: 'Raise Moonlight first. Every lunar effect takes its strength from it.' }
  if (key.startsWith('moonBeam') && !s.moonShafts)
    return { focus: 'moonShafts', hint: 'Raise Moon beams to shape them.' }
  if (key === 'moonBeamMist' && airborne(s) < .001)
    return { focus: 'moonBeamMist', hint: 'This scene has no mist or spray to light.' }
  if (key === 'bowMoon' && !s.bowGain)
    return { focus: 'bowMoon', hint: 'Raise Spray rainbow in Water light & rainbows to see a moonbow.' }
  return { focus: key as MoonbeamKey }
}

type Program = Partial<Pick<Settings, MoonbeamKey>>
const silver = {
  ...moonlight.defaults, moonLight: 8, moonShafts: 130, bowMoon: 3, moonBeamWidth: .8, moonGlint: 1.6, moonBeamMist: 1.4, moonCorona: .6, moonRing: .5,
}
/** Trims only. None of them moves the moon or changes the water. */
export const moonbeamPrograms = {
  'Silver Falls': silver,
  'Copper Veil': { ...silver, moonWarmth: .34, moonCorona: .46, moonRing: .7 },
  'Still Silver': {
    ...silver, moonWarmth: -.22, moonLight: 5.2, moonShafts: 54, moonBeamWidth: 1.21, moonBeamMist: .84, moonGlint: 2.36, bowMoon: 1.18,
  },
  'High Spray': { ...silver, moonLight: 9.8, moonShafts: 163, moonBeamWidth: 1.16, moonBeamMist: 2.1, moonGlint: .72, bowMoon: 3.48, moonRing: .33 },
} satisfies Record<string, Program>
/** Every trim at rest. The brightness of the moon stays where it is. */
export const plainMoonlight: Program = { ...moonlight.defaults, moonShafts: 0 }
