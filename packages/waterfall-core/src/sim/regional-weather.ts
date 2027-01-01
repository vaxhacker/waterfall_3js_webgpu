import { cycleKeys } from '@waterfallsim/studio/scene/forecast-cycle'
import type { Settings } from '@waterfallsim/studio/scene/settings'

/** Weather snapshots are patches on existing physical and rendering controls.
 * A scene serializes the result. There is no hidden region, clock or seed. */
type Shower = Pick<Settings, 'weather' | 'rain' | 'slant' | 'flakes' | 'fallSpeed' | 'fluff'>
type Air = Pick<Settings, 'wind' | 'gust' | 'gustPeriod' | 'breeze' | 'mistDrift'>
type Visibility = Pick<Settings, 'mist' | 'veil' | 'haze' | 'wetness'>
type RegionalWeather = {
  group: string
  name: string
  patch: Shower & Air & Visibility & Pick<Settings, 'lightning' | 'stormClouds' | 'weatherCycle'>
}

// The regional patches also preserve their existing ground haze adjustment
// for the fantasy texture. Its editor stays with that material.
export const forecastKeys = [
  'weather', 'rain', 'slant', 'fallSpeed', 'flakes', 'fluff',
  'wind', 'gust', 'gustPeriod', 'breeze', 'mistDrift',
  'mist', 'haze', 'wetness', 'lightning',
  ...cycleKeys,
] as const satisfies readonly (keyof Settings)[]

const precipitation = (
  weather: Shower['weather'],
  rain: number,
  slant: number,
  fallSpeed: number,
  flakes: number,
  fluff = 50,
): Shower => ({ weather, rain, slant, fallSpeed, flakes, fluff })
const current = (wind: number, gust: number, gustPeriod: number, breeze: number, mistDrift: number): Air => ({
  wind,
  gust,
  gustPeriod,
  breeze,
  mistDrift,
})
const visibility = (mist: number, veil: number, haze: number, wetness: number): Visibility => ({
  mist,
  veil,
  haze,
  wetness,
})
function place(group: string, name: string, sky: Shower, air: Air, water: Visibility, stormClouds = 80): RegionalWeather {
  // Even the strongest squalls start without flashes. Only the user or a
  // scene explicitly opting into lightning should turn them on.
  // A steady preset chosen during the dry interval must take effect
  // right away. The timing dials are still there if Repeat is turned on.
  return { group, name, patch: { ...sky, ...air, ...water, lightning: 0, weatherCycle: false, stormClouds } }
}

const clear = precipitation('Clear', 0, 0, 1, 1)
const coastal = 'Pacific coast'
const island = 'Island winters'
const tropical = 'Tropical rain'
const northern = 'Continental north'

export const regionalWeather: readonly RegionalWeather[] = [
  place(
    coastal,
    'Portlune · Fine drizzle',
    precipitation('Drizzle', 49, 0.6, 0.65, 0.7),
    current(0.4, 0.36, 16, 0.58, 0.45),
    visibility(64, 1.12, 1.23, 92),
  ),
  place(
    coastal,
    'Portlune · August air',
    clear,
    current(-0.7, 0.19, 19, 0.39, 0.42),
    visibility(16, 0.27, 0.5, 32),
  ),
  place(
    coastal,
    'San Frasico · Marine layer',
    clear,
    current(1.8, 0.43, 12, 0.74, 1.7),
    visibility(145, 1.94, 1.81, 76),
  ),
  place(
    coastal,
    'San Frasico · Clearing',
    clear,
    current(2.3, 0.65, 8, 0.91, 1.92),
    visibility(49, 1.25, 0.81, 58),
  ),

  place(
    island,
    'Reykjavikka · Gale',
    precipitation('Sideways rain', 54, -12.6, 1.2, 0.85),
    current(-3.2, 0.93, 4.5, 1.3, 2.4),
    visibility(86, 1.42, 1.41, 97),
    92,
  ),
  place(
    island,
    'Reykjavikka · Wet snow',
    precipitation('Snow', 44, -4.8, 1.15, 1.65, 38),
    current(-1.9, 0.82, 7.5, 1.2, 1.37),
    visibility(52, 1.2, 1.13, 90),
  ),
  place(
    island,
    'Sapporoa · Powder',
    precipitation('Snow', 53, 0.7, 0.6, 1.4, 96),
    current(0.4, 0.29, 18, 0.44, 0.28),
    visibility(41, 0.83, 1.27, 74),
    56,
  ),
  place(
    island,
    'Sapporoa · Snow squall',
    precipitation('Blizzard', 68, 8.2, 0.95, 1.05, 83),
    current(2.4, 0.78, 5.3, 0.95, 1.64),
    visibility(88, 1.51, 1.8, 83),
    98,
  ),

  place(
    tropical,
    'Miamist · Sea breeze',
    precipitation('Rain', 43, -2.3, 1.1, 1.15),
    current(-1.1, 0.66, 10, 0.75, 1.12),
    visibility(40, 0.91, 0.72, 77),
    38,
  ),
  place(
    tropical,
    'Miamist · Cloudburst',
    precipitation('Rain', 86, 4.6, 1.4, 1.5),
    current(1.9, 0.92, 5.2, 1.23, 1.8),
    visibility(79, 1.32, 1.38, 100),
    96,
  ),
  place(
    tropical,
    'Singapourra · Warm shower',
    precipitation('Rain', 71, 0.2, 1.25, 1.3),
    current(0.2, 0.55, 11, 0.55, 0.73),
    visibility(92, 1.33, 1.17, 96),
    72,
  ),
  place(
    tropical,
    'Mumbayou · Monsoon',
    precipitation('Sideways rain', 95, 10.1, 1.35, 1.15),
    current(2.8, 0.69, 8.6, 0.89, 1.75),
    visibility(116, 1.49, 1.72, 100),
    100,
  ),

  place(
    northern,
    'Yellowknell · Diamond air',
    clear,
    current(-0.2, 0.16, 21, 0.28, 0.15),
    visibility(12, 0.29, 0.2, 40),
  ),
  place(
    northern,
    'Yellowknell · Fine snow',
    precipitation('Snow', 17, 1.2, 0.8, 0.55, 59),
    current(0.7, 0.45, 14, 0.46, 0.52),
    visibility(28, 0.56, 0.7, 51),
    52,
  ),
]
