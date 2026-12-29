import type { Settings } from '@waterfallsim/studio/scene/settings'

/** The GPU overlay budget. This is the whole field, including particles
 * outside the camera frustum. */
export function precipitationCount(s: Settings) {
  const count = s.weather === 'Clear' ? 0 : s.weather === 'Drizzle' ? 2400 : s.weather === 'Blizzard' ? 28000 : 12500
  return Math.floor((count * s.rain) / 100)
}

export function precipitationDrift(s: Settings) {
  return s.slant + (s.weather === 'Blizzard' || s.weather === 'Sideways rain' ? 6 : 0)
}

/** Reference vertical velocity in weatherVS, before the per-particle factor. */
export function precipitationSpeed(s: Settings) {
  const base = s.weather === 'Clear' ? 0 : s.weather === 'Snow' || s.weather === 'Blizzard' ? 1.28 : 8.7
  // The base speeds are calibrated at Earth gravity. Falling a fixed distance takes
  // time proportional to 1 / sqrt(g), so this ratio is one at 9.81 m/s² and halves at
  // quarter gravity.
  return base * s.fallSpeed * Math.sqrt(s.gravity / 9.81)
}

export function snowing(s: Settings) {
  return s.weather === 'Snow' || s.weather === 'Blizzard'
}

/** Sample the live intensity, not the authored peak. Cloud builds ahead
 * of the heaviest drops and thins more slowly during clearing. */
export function stormCover(s: Settings) {
  if (s.weather === 'Clear' || !s.rain || !s.stormClouds) return 0
  const bank = s.weather === 'Drizzle' ? .55 : s.weather === 'Snow' ? .78 : 1
  return bank * (s.stormClouds / 100) * Math.sqrt(s.rain / 100)
}

const clearSky = [0, 0, 0, 0] as const

/** The grain texture repeats after 512 cells. Wrap the integrated wind
 * in double precision before the shader sees it. Remove the leaf drift
 * included in AirMotion so an edit never moves the clouds retroactively. */
export function stormSky(s: Settings, time: number, travel: Float64Array, remainder = 0) {
  const cover = stormCover(s)
  if (!cover) return clearSky
  const bias = .65 * time
  const wind = (travel[2] ?? bias) - bias + s.wind * remainder
  // On night palettes the same lamp supplies the diffuse moonlit fill.
  const beam = s.sky === 'Moonlight' || s.sky === 'Nebula' ? .64 : 1
  const shade = snowing(s) ? .48 : s.weather === 'Hail' ? .85 : .76
  return [cover, beam * shade * cover, (.048 * wind) % 512, (.018 * (time + remainder)) % 512] as const
}

// The same melt fraction feeds floor contacts, soil and the wetness film.
export function liquidFraction(s: Settings) {
  return snowing(s) ? Math.min(1, Math.max(0, s.airTemp / 2)) : 1
}

/** Exposed rocks, colour masks and wet-pattern growth see the same
 * water film. Lingering water does not create particles or new strikes. */
export function surfaceWater(s: Settings, retained: number) {
  const falling = s.weather === 'Clear' ? 0 : s.rain / 100 * liquidFraction(s)
  return Math.max(retained, falling)
}

/** Expected impacts on the pool during this step. The scene sensor,
 * forecast and contact generator use one budget. Scale the snow field
 * by its slower vertical speed and the blizzard's denser particle count. */
export function rainStrikes(s: Settings, dt: number) {
  switch (s.weather) {
    case 'Drizzle':
    case 'Rain':
    case 'Sideways rain':
    case 'Hail':
      return dt * s.rain * s.fallSpeed * Math.sqrt(s.gravity / 9.81) * (s.weather === 'Drizzle' ? 0.34 : 1.7)
    case 'Snow':
    case 'Blizzard':
      return dt * s.rain * (1.7 / 8.7) * precipitationSpeed(s) * (s.weather === 'Blizzard' ? 28000 / 12500 : 1)
    default:
      return 0
  }
}

/** The windBend gust at zero spatial offset in scene.wgsl. `apart` is how many
 * gusts a moved setting has put it apart from its product, see pace-clocks.ts. */
export function gustAtOrigin(s: Settings, t: number, apart = 0) {
  return 1 + s.gust * Math.sin((2 * s.pi * t * s.breeze) / s.gustPeriod + 2 * Math.PI * apart)
}
