import type { Settings } from '@waterfallsim/studio/scene/settings'

export const illuminationDefaults = {
  shimmerAir: 0,
  shimmerRate: .77,
  shimmerSize: 1,
  shimmerLine: .56,
  moonShafts: 0,
  lampMist: 0,
  lampReach: 12,
  lampScatter: 0.47,
  lampTexture: 0.22,
  lampFlare: 0,
  flareWidth: 1,
  flareLength: 1,
  flareVeil: 0.12,
  flareCoating: 0.28,
  flareHue: 202,
  flareIris: 0.3,
  flareRing: 0.12,
}
export const illuminationControls = {
  shimmerAir: ['Heat shimmer', 0, 8, .01, 'px'],
  shimmerRate: ['Rising air', -4, 4, .01, '×'],
  shimmerSize: ['Heat cell width', .2, 6, .01, '×'],
  shimmerLine: ['Heat boundary', 0, 1, .01, ''],
  moonShafts: ['Moon beams', 0, 200, 1, '%'],
  lampMist: ['Light in mist', 0, 4, 0.01, '×'],
  lampReach: ['Beam reach', 1, 32, 0.1, 'm'],
  lampScatter: ['Forward scatter', 0, 0.9, 0.01, ''],
  lampTexture: ['Moving haze', 0, 1, 0.01, ''],
  lampFlare: ['Lamp flare', 0, 3, 0.01, '×'],
  flareWidth: ['Streak width', 0.15, 6, 0.01, '×'],
  flareLength: ['Streak length', 0.15, 5, 0.01, '×'],
  flareVeil: ['Veiling glare', 0, 2, 0.01, '×'],
  flareCoating: ['Coating tint', 0, 1, 0.01, ''],
  flareHue: ['Coating hue', 0, 360, 1, '°'],
  flareIris: ['Iris facets', 0, 1, 0.01, ''],
  flareRing: ['Prism ring', 0, 2, 0.01, '×'],
} as const
export const illuminationAdvice: Record<keyof typeof illuminationDefaults, string> = {
  shimmerAir: 'Bend light through a rising layer of hot air. The strength is in pixels at 1080p and scales with the final picture.',
  shimmerRate: 'Set the speed of the rippling air. Zero holds the pattern still and negative values send it downward.',
  shimmerSize: 'Stretch the heat ripples into wider cells. Small cells give the brightest edges a fine tremor.',
  shimmerLine: 'Move the heat layer down the picture. Zero covers the frame. One keeps distortion near the foot of the picture.',
  moonShafts:
    'Scatter moonlight around the visible Moon. The beam follows its light, size and phase. A dark, hidden or below-horizon Moon gives no shafts.',
  lampMist:
    'Trace the view through mist lit by the key, fill and rim lamps. Higher values make their cones visible in air.',
  lampReach: 'Fade the light scattered by air at this distance from each lamp.',
  lampScatter:
    'Concentrate the glow when a beam faces the camera. Lower values light the mist from the side too.',
  lampTexture: 'Carry wisps of uneven mist through the local beams. Zero gives a clear, even haze.',
  lampFlare:
    'Let unoccluded studio lamps make their own lens flares. This works even with the sun turned off.',
  flareWidth: 'Broaden the streak across the light source.',
  flareLength: 'Stretch the streak further from the light source without widening its core.',
  flareVeil: 'Scatter light over a wider area of glass, softening contrast near the source.',
  flareCoating: 'Tint the internal reflections and horizontal streak with the lens coating.',
  flareHue: 'Select the coating colour along the spectrum.',
  flareIris: 'Shape the internal reflections with the aperture blades. Zero keeps the ghosts round.',
  flareRing: 'Raise the dispersed band around the light. Color fringe controls its separation.',
}

export const lensRecipes = {
  Sunstar: {
    flare: 1.57,
    flareSpikes: 14,
    flareSize: 1.44,
    flareCount: 3,
    flareStreak: 0.28,
    flareRing: 0.39,
    flareVeil: 0.18,
    flareCoating: 0.22,
  },
  Anamorphic: {
    flare: 1.38,
    lampFlare: 0.79,
    flareStreak: 1.94,
    flareLength: 2.72,
    flareWidth: 1.61,
    flareHue: 206,
    flareCoating: 0.92,
    flareIris: 0.84,
    flareSpikes: 6,
    flareSize: 1.33,
    flareCount: 6,
  },
  'Prism glass': {
    flare: 1.73,
    flareSpread: 1.45,
    flareSize: 1.3,
    flareCount: 8,
    flareFringe: 1.35,
    flareRing: 1.12,
    flareAngle: 17,
    flareHue: 312,
    flareCoating: 0.61,
    flareVeil: 0.31,
  },
  'Wet glass': {
    flare: 0.87,
    lampFlare: 1.44,
    flareStreak: 0.46,
    flareSize: 2.18,
    flareVeil: 0.86,
    flareCount: 4,
    flareAngle: -24,
    flareWidth: 2.2,
    flareRing: 0.32,
  },
  Off: { flare: 0, lampFlare: 0 },
} satisfies Record<string, Partial<Settings>>

// The beam recipes include actual light placement so they have a visible
// result inside a cave or in the middle of the night.
export const beamRecipes = {
  'Window light': {
    keyPower: 82,
    keyX: -3.2,
    keyY: 8.5,
    keyZ: -2.7,
    keyHue: 42,
    keyColor: 0.58,
    keyAzimuth: 132,
    keyTilt: -51,
    keyCone: 18,
    keySoftness: 0.92,
    keyRadius: 0.72,
    lampMist: 1.33,
    lampScatter: 0.42,
  },
  'Blue hour': {
    keyPower: 36,
    keyX: 3,
    keyY: 5.8,
    keyZ: 0,
    keyHue: 202,
    keyColor: 0.9,
    keyAzimuth: -91,
    keyTilt: -37,
    keyCone: 23,
    keySoftness: 0.85,
    fillPower: 18,
    fillHue: 29,
    fillColor: 0.93,
    lampMist: 1.6,
    lampScatter: 0.31,
  },
  'Night swim': {
    keyPower: 31,
    keyX: -2.8,
    keyY: 1.1,
    keyZ: -0.92,
    keyHue: 317,
    keyColor: 1,
    keyAzimuth: 122,
    keyTilt: 17,
    keyCone: 25,
    keySoftness: 0.68,
    rimPower: 42,
    rimX: 3.2,
    rimY: 4.1,
    rimZ: -1.4,
    rimHue: 188,
    rimColor: 1,
    rimAzimuth: -124,
    rimTilt: -38,
    rimCone: 21,
    rimSoftness: 0.76,
    lampMist: 1.82,
    lampScatter: 0.57,
  },
  'Clear mist': { lampMist: 0 },
} satisfies Record<string, Partial<Settings>>

export function illuminationUniforms(s: Settings) {
  return [
    s.lampMist,
    s.lampReach,
    s.lampScatter,
    s.lampTexture,
    s.lampFlare,
    s.flareWidth,
    s.flareLength,
    s.flareVeil,
    s.flareCoating,
    (s.flareHue * Math.PI) / 180,
    s.flareIris,
    s.flareRing,
  ]
}

// Keep the existing surface bounce intact. A manual new moon has no
// directed shafts even when the disc is lit obliquely at high latitude.
export function lunarBeams(s: Settings, bounce: number, altitude: number, phase?: number) {
  return s.moonShafts * .01 * lunarGain(s, bounce, altitude, phase)
}
/** Light the moon gives to the air, before the beam control. At most 3. */
export function lunarGain(s: Settings, bounce: number, altitude: number, phase?: number) {
  if (altitude <= 0 || bounce <= 0) return 0
  // At zero solar latitude the manual bounce already contains the same phase
  // fraction f. Taking √(bounce × f) then gives gain proportional to f until the
  // cap. At 60° latitude a manual new moon retains ¼ of the full equatorial
  // bounce, while f still shuts the shafts off.
  const lit = s.orreryEnabled && !s.orreryPhaseLock
    ? phase ?? 0
    : .5 + .5 * Math.cos(s.moonPhase * Math.PI / 180)
  return Math.min(3, 3 * Math.sqrt(bounce * lit))
}
