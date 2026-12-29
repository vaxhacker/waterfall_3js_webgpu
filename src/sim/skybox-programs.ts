import { terminal } from '@waterfallsim/studio/scene/night-effects'
import { suns } from '@waterfallsim/studio/scene/suns'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'

const picture = [
  'backdrop', 'skyPower', 'skyContrast', 'skySaturation', 'skyBlur', 'skyYaw', 'skyRise', 'skyDrift',
  'aerialHaze', 'hazeHue', 'hazeAltitude', 'hazeClouds',
] as const
export const solarPlacement = ['sun', 'elevation', 'sunRadius'] as const
const light = ['sky', 'sunlight', 'sunHalo'] as const
const optics = ['sundogs', 'halo', 'pillar', 'outerArc', 'haloRadius', 'haloWidth', 'dispersion', 'parhelion'] as const
const galaxy = ['stars', 'galaxyGain', 'galaxyTilt', 'nebula', 'eclipse'] as const
const digital = Object.keys(terminal.controls) as (keyof typeof terminal.controls)[]
const companions = Object.keys(suns.controls) as (keyof typeof suns.controls)[]

export const skyboxKeys = [...picture, ...galaxy, ...digital] as const satisfies readonly (keyof Settings)[]
export const sunoKeys = [
  ...light, ...optics, 'shafts', 'ambient', 'bankLightmap', 'starlight', 'shadows', 'shadowFloor', 'penumbra',
  'sunRelief', 'contactShade', 'sunColumns',
] as const satisfies readonly (keyof Settings)[]
const skyFields = [...skyboxKeys, ...solarPlacement, ...sunoKeys, ...companions] as const
export type SkyboxKey = typeof skyFields[number]
const keys = new Set<string>(skyFields)
const owns = (key: string): key is SkyboxKey => keys.has(key)

// Mirror scene.wgsl:skyRadiance. A daylit woodland samples a split
// panorama. Empty, night and extraterrestrial Landscapes use fixed noise.
const space = (s: Settings) => ['Outer space', 'Lunar surface', 'Frozen moon'].includes(s.region)
const day = (s: Settings) => s.sky === 'Sunlight' || s.sky === 'Sunset'
export function hasPanorama(s: Settings) {
  return s.backdrop !== 'Landscape' || (s.foliage && s.space === 'Gorge' && day(s) && !space(s))
}

type Entry = { focus: Parameter | 'sky' | 'backdrop' | 'shadows'; hint?: string }

// The editor and search use the same prerequisites. Navigation never
// changes a mode, powers a light, or overwrites an inactive setting.
export function skyboxEntry(key: string, s: Settings): Entry | undefined {
  if (!owns(key)) return
  const { backdrop, orreryEnabled } = s
  const chart = backdrop === 'Milky Way' || backdrop === 'Red eclipse' || backdrop === 'Blood firmament'
  const code = backdrop === 'ASCII sky' || backdrop === 'Matrix rain'
  const fixed = !hasPanorama(s)
  const sky = (hint: string): Entry => ({ focus: 'backdrop', hint })
  if (orreryEnabled) {
    if (key === 'sun') return { focus: 'orreryBearing', hint: 'Orrery steers the sun with North bearing.' }
    if (key === 'elevation') return { focus: 'orreryHour', hint: 'Orrery sets sun height from Local meridian.' }
    if (key === 'sunRadius') return { focus: 'orrerySun', hint: 'Orrery sets the solar radius.' }
  }
  if (key === 'bankLightmap' && !s.ambient)
    return { focus: 'ambient', hint: 'Raise Sky fill to see the bank lightmap.' }
  if (!s.shadows && (key === 'penumbra' || key === 'shadowFloor'))
    return { focus: 'shadows', hint: 'Switch on Sun shadows to see softness and lift.' }
  if (!s.sunlight) {
    if (key === 'sunRadius' || key === 'sun' || key === 'elevation')
      return { focus: key, hint: 'Raise Sunlight in SunO))) to see the primary sun.' }
    if (key === 'sunHalo' || key === 'shafts' || key === 'sunColumns' || key === 'sunRelief')
      return { focus: 'sunlight', hint: 'Raise Sunlight to light the primary sun.' }
    if (!(s.sunBPower * s.sunBSpill || s.sunCPower * s.sunCSpill) && (optics as readonly string[]).includes(key))
      return { focus: 'sunlight', hint: 'Ice optics need sunlight from at least one sun.' }
  }
  if (key.startsWith('code')) {
    if (key === 'codeTrail' && backdrop !== 'Matrix rain') return sky('Code trail needs Matrix rain.')
    if (!code) return sky('Choose Matrix rain or ASCII sky to edit the digital sky.')
    if (key !== 'codeDensity' && key !== 'codeGlow') {
      if (!s.codeGlow) return { focus: 'codeGlow', hint: 'Raise Glow to light the glyphs.' }
      if (!s.codeDensity) return { focus: 'codeDensity', hint: 'Raise Density to see the glyphs.' }
    }
  }
  if (Object.hasOwn(suns.controls, key)) {
    const second = key.startsWith('sunB')
    const power = second ? 'sunBPower' : 'sunCPower'
    if (key !== power && !s[power]) return { focus: power, hint: second ? 'Raise Second sun.' : 'Raise Third sun.' }
    if (key.endsWith('Track') && !orreryEnabled) return { focus: power, hint: 'Solar tracking needs Orrery.' }
    const tint = second ? 'sunBTint' : 'sunCTint'
    if (key.endsWith('Hue') && !s[tint]) return { focus: tint, hint: 'Raise Saturation to color the disc.' }
  }
  switch (key) {
    case 'skyYaw':
    case 'skyDrift':
      if (!fixed || (s.aerialHaze > .012 && s.hazeClouds)) break
      return sky('Choose a panorama or add cloud banks for rotation and drift.')
    case 'skyRise':
      if (fixed) return sky('Horizon shift needs a panorama.')
      break
    case 'skyBlur':
      if (fixed || ['Aurora', 'Deep space', 'Violet dusk'].includes(backdrop))
        return sky('Softness needs a photograph, galactic panorama or digital sky.')
      break
    case 'hazeHue':
    case 'hazeAltitude':
    case 'hazeClouds':
      if (!s.aerialHaze || (key === 'hazeClouds' && s.aerialHaze <= .012))
        return { focus: 'aerialHaze', hint: 'Raise Haze above 0.01× to see the cloud banks.' }
      break
    case 'stars':
      if (!(chart || ['Aurora', 'Deep space', 'Violet dusk'].includes(backdrop) ||
        (backdrop === 'Landscape' && (!day(s) || space(s)))))
        return sky('Choose a starry sky such as Aurora or Deep space.')
      break
    case 'galaxyGain':
    case 'galaxyTilt':
    case 'nebula':
      if (!chart) return sky('Choose Milky Way, Red eclipse or Blood firmament.')
      break
    case 'eclipse':
      if (orreryEnabled) return sky('Orrery replaces the painted eclipse with orbital transits.')
      if (backdrop !== 'Red eclipse') return sky('Eclipse diameter needs Red eclipse.')
      break
    case 'parhelion':
      if (!s.sundogs) return { focus: 'sundogs', hint: 'Raise Sundogs to adjust their height.' }
      break
    case 'haloRadius':
      if (!s.halo && !s.sundogs) return { focus: 'halo', hint: 'Raise Ice halo or Sundogs to set the angle.' }
      break
    case 'dispersion':
    case 'haloWidth':
      if (!s.halo && !s.sundogs && !s.outerArc)
        return { focus: 'halo', hint: 'Raise Ice halo, Sundogs or the 46° ring.' }
      break
  }
  return { focus: key }
}

type SkyScene = Pick<Settings, typeof picture[number]> & Partial<Pick<Settings, typeof skyboxKeys[number]>>
type Placement = Pick<Settings, typeof solarPlacement[number]>
type Light = Pick<Settings, typeof light[number]>
type SunScene = Placement & Light

// Keep the original picture and matching lighting recipe together at authoring
// time. Each editor gets just its own part, including for preset matching.
function sky(backdrop: Settings['backdrop'], light: Settings['sky'], patch: Partial<SkyScene & SunScene>): SkyScene & SunScene {
  return {
    backdrop, sky: light,
    sun: -20, elevation: 30, sunlight: 1, sunRadius: 1, sunHalo: 1,
    skyYaw: 0, skyRise: 0, skyDrift: 0, skyPower: 1, skyContrast: 1, skySaturation: 1, skyBlur: 0,
    aerialHaze: 0.12, hazeHue: 207, hazeAltitude: 12, hazeClouds: 0.48,
    ...patch,
  }
}

const looks = {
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
    stars: .75, sun: -46, elevation: 6, sunlight: 0.84, skyRise: 0.04, skyPower: 0.73,
    skyContrast: 1.23, skySaturation: 1.28, aerialHaze: 0.14, hazeHue: 330,
  }),
  'Night game': sky('Rogland night', 'Moonlight', {
    sun: -18, elevation: 26, sunlight: 0.77, skyYaw: 138, skyPower: 1.19, skyContrast: 1.18,
    skySaturation: 1.31, aerialHaze: 0.21, hazeHue: 233, hazeAltitude: 6,
  }),
  'Northern lights': sky('Aurora', 'Moonlight', {
    stars: .85, sun: 125, elevation: 28, sunlight: 0.45, skyYaw: 14, skyPower: 1.42, skyDrift: 0.55,
    skyRise: -0.02, skySaturation: 1.23, aerialHaze: 0.08, hazeHue: 181,
  }),
  'Away galaxy': sky('Milky Way', 'Nebula', {
    sun: -75, elevation: 15, sunlight: 0.28, skyYaw: 75, skyRise: 0.03,
    stars: 1.68, galaxyGain: 2.15, galaxyTilt: -21, nebula: .41,
    skyPower: 1.7, skyDrift: -0.27, aerialHaze: 0.04, hazeHue: 275,
  }),
  'Red zone': sky('Red eclipse', 'Nebula', {
    stars: .74, galaxyGain: 1.36, galaxyTilt: 28, nebula: .38, eclipse: .75,
    sun: 149, elevation: 6, sunlight: 0.19, skyYaw: 109, skyPower: 1.09, skyDrift: 0.7,
    skyContrast: 1.14, skySaturation: 1.28, aerialHaze: 0.07, hazeHue: 8,
  }),
  'Scoreboard': sky('Matrix rain', 'Moonlight', {
    ...terminal.defaults, codeRows: 29, codeLayers: 2, codeGlow: 1.86, codeTrail: .63,
    sun: 134, elevation: 36, sunlight: 0.42, skyContrast: 1.15, skyPower: 1.23,
    skyYaw: 15, skyDrift: -0.87, aerialHaze: 0.11, hazeHue: 153, hazeAltitude: 7,
  }),
  'Crimson veil': sky('Blood firmament', 'Moonlight', {
    stars: .72, galaxyGain: 2.37, galaxyTilt: -34, nebula: 1.14, sunHalo: .35,
    sun: 61, elevation: 21, sunlight: .47, skyYaw: 68, skyDrift: .23, skyPower: 1.32,
    aerialHaze: .16, hazeHue: 7, hazeAltitude: 8, hazeClouds: .78,
  }),
  'Polar night': sky('Deep space', 'Nebula', {
    sun: -48, elevation: 14, sunlight: .32, sunRadius: .56, sunHalo: .15,
    stars: 2.3, skyRise: -.08, skyPower: 1.63, skyYaw: -33, skySaturation: 1.38,
    aerialHaze: .28, hazeHue: 191, hazeClouds: 1.12, hazeAltitude: 9,
  }),
  'Telemetry': sky('ASCII sky', 'Moonlight', {
    ...terminal.defaults, codeRows: 19, codeLayers: 1, codeHue: 31, codeSkew: -.22,
    codeRefresh: 6, codeDensity: .74, codeGlow: 2.48, codePulse: .48, codeArc: .78,
    sun: -73, elevation: 21, sunlight: .6, sunHalo: .2, skyDrift: -.4, skyPower: .84,
    aerialHaze: .23, hazeHue: 18, hazeClouds: .16, hazeAltitude: 7,
  }),
}

export const skyboxPrograms: Record<string, SkyScene> = {}
export const placementPrograms: Record<string, Placement> = {}
export const sunlightPrograms: Record<string, Light> = {}
for (const [name, { sky, sunlight, sun, elevation, sunRadius, sunHalo, ...background }] of Object.entries(looks)) {
  skyboxPrograms[name] = background
  placementPrograms[name] = { sun, elevation, sunRadius }
  sunlightPrograms[name] = { sky, sunlight, sunHalo }
}

export const icePrograms = {
  'Clear air': { sundogs: 0, halo: 0, outerArc: 0, pillar: 0 },
  'Diamond dust': {
    sundogs: 1.7, halo: .81, haloRadius: 22, haloWidth: 1.2, dispersion: 1.43, parhelion: 4,
    outerArc: .41, pillar: .32,
  },
  'Sun columns': {
    sundogs: .48, halo: .12, haloRadius: 22, haloWidth: 2.1, dispersion: .64, parhelion: 14,
    outerArc: 0, pillar: 2.3,
  },
  'Double ring': {
    sundogs: 0, halo: 1.53, haloRadius: 22, haloWidth: 1.1, dispersion: 2.6,
    outerArc: 1.82, pillar: 0,
  },
} satisfies Record<string, Partial<Pick<Settings, typeof optics[number]>>>

export const airPrograms = {
  'Clear horizon': { aerialHaze: 0 },
  'Sea glass': { aerialHaze: .55, hazeHue: 174, hazeAltitude: 14, hazeClouds: .83 },
  'Frost': { aerialHaze: .91, hazeHue: 210, hazeAltitude: 19, hazeClouds: 1.26 },
  'Embers': { aerialHaze: 1.21, hazeHue: 16, hazeAltitude: 8, hazeClouds: .64 },
  'Rose hour': { aerialHaze: .74, hazeHue: 329, hazeAltitude: 23, hazeClouds: 1.07 },
} satisfies Record<string, Partial<SkyScene>>
