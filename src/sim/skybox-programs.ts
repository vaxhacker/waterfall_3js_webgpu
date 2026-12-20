import type { Settings } from './settings'

// Lighting and atmosphere retain their shared World destinations.
export const skyboxKeys = [
  'backdrop', 'skyYaw', 'skyRise', 'skyDrift', 'skyPower', 'skyContrast', 'skySaturation', 'skyBlur',
] as const satisfies readonly (keyof Settings)[]

// Mirror common.wgsl:skyRadiance. A daylit woodland samples a split
// panorama. Empty, night and extraterrestrial Landscapes use fixed noise.
export function hasPanorama(s: Settings) {
  return s.backdrop !== 'Landscape' || (
    s.foliage && s.space === 'Gorge' && (s.sky === 'Sunlight' || s.sky === 'Sunset') &&
    s.region !== 'Outer space' && s.region !== 'Lunar surface' && s.region !== 'Frozen moon'
  )
}

type SkyScene = Pick<Settings, typeof skyboxKeys[number] | 'sky' | 'sunlight' | 'sun' | 'elevation'
  | 'aerialHaze' | 'hazeHue' | 'hazeAltitude' | 'hazeClouds'>

// Each cue sets the same sixteen visible controls in a single edit.
// Preserve orbits, specialist controls, mappings and camera choices.
function sky(backdrop: Settings['backdrop'], light: Settings['sky'], patch: Partial<SkyScene>): SkyScene {
  return {
    backdrop, sky: light,
    sun: -20, elevation: 30, sunlight: 1,
    skyYaw: 0, skyRise: 0, skyDrift: 0, skyPower: 1, skyContrast: 1, skySaturation: 1, skyBlur: 0,
    aerialHaze: 0.12, hazeHue: 207, hazeAltitude: 12, hazeClouds: 0.48,
    ...patch,
  }
}

export const skyboxPrograms = {
  'First light': sky('Spruit sunrise', 'Sunset', {
    sun: -36, elevation: 8, sunlight: 0.71, skyPower: 0.85, skyYaw: 76, skyRise: 0.02,
    aerialHaze: 0.68, hazeHue: 17, hazeAltitude: 8, hazeClouds: 1.12,
  }),
  'Alpine bowl': sky('Alpine valley', 'Sunlight', {
    sun: 45, elevation: 44, sunlight: 1.2, skyYaw: 51, skyRise: -0.02, skyContrast: 1.14,
    skySaturation: 1.23, hazeAltitude: 16,
  }),
  'High noon': sky('Open fields', 'Sunlight', {
    sun: 89, elevation: 69, sunlight: 1.42, skyYaw: -71, skyDrift: 0.23, skyContrast: 1.21,
    skySaturation: 1.24, aerialHaze: 0.25, hazeHue: 198, hazeClouds: 1.6,
  }),
  'Snow day': sky('Snowy park', 'Sunlight', {
    sun: -66, elevation: 18, sunlight: 1.05, skyPower: 0.73, skyYaw: -42, skyRise: -0.01,
    skySaturation: 0.7, skyBlur: 0.85, aerialHaze: 0.51, hazeHue: 221, hazeAltitude: 24,
  }),
  'Last rays': sky('Sunset clouds', 'Sunset', {
    sun: 21, elevation: 7, sunlight: 1.32, skyYaw: 15, skyContrast: 1.18, skySaturation: 1.46,
    skyPower: 0.87, skyDrift: -0.13, aerialHaze: 0.31, hazeHue: 24, hazeAltitude: 7, hazeClouds: 0.95,
  }),
  'Overtime': sky('Violet dusk', 'Sunset', {
    sun: -46, elevation: 6, sunlight: 0.84, skyRise: 0.04, skyPower: 0.73,
    skyContrast: 1.23, skySaturation: 1.28, aerialHaze: 0.14, hazeHue: 330,
  }),
  'Night game': sky('Rogland night', 'Moonlight', {
    sun: -18, elevation: 26, sunlight: 0.77, skyYaw: 138, skyPower: 1.19, skyContrast: 1.18,
    skySaturation: 1.31, aerialHaze: 0.21, hazeHue: 233, hazeAltitude: 6,
  }),
  'Northern lights': sky('Aurora', 'Moonlight', {
    sun: 125, elevation: 28, sunlight: 0.45, skyYaw: 14, skyPower: 1.42, skyDrift: 0.55,
    skyRise: -0.02, skySaturation: 1.23, aerialHaze: 0.08, hazeHue: 181,
  }),
  'Away galaxy': sky('Milky Way', 'Nebula', {
    sun: -75, elevation: 15, sunlight: 0.28, skyYaw: 75, skyRise: 0.03,
    skyPower: 1.7, skyDrift: -0.27, aerialHaze: 0.04, hazeHue: 275,
  }),
  'Red zone': sky('Red eclipse', 'Nebula', {
    sun: 149, elevation: 6, sunlight: 0.19, skyYaw: 109, skyPower: 1.09, skyDrift: 0.7,
    skyContrast: 1.14, skySaturation: 1.28, aerialHaze: 0.07, hazeHue: 8,
  }),
  'Scoreboard': sky('Matrix rain', 'Moonlight', {
    sun: 134, elevation: 36, sunlight: 0.42, skyContrast: 1.15, skyPower: 1.23,
    skyYaw: 15, skyDrift: -0.87, aerialHaze: 0.11, hazeHue: 153, hazeAltitude: 7,
  }),
}
