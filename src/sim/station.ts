import { sceneBase } from '@waterfallsim/studio/scene/scene-base'
import { excavated } from '@waterfallsim/studio/scene/liminal'
import { machineExcavated } from '@waterfallsim/studio/scene/machines'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const stationDefaults = {
  windowCoverage: 77,
  windowKelvin: 2620,
  windowVariation: 0.52,
  windowSpill: 1,
  hallDepth: 3.2,
  windowHaze: 0.36,
  windowReflection: 1,
  sashWidth: 29,
  gateLights: 0.84,
  gateKelvin: 3080,
  stackBeacons: 0.43,
  stationWear: 0.62,
  roofWorkers: 0,
  roofInterval: 72,
}

type StationKey = keyof typeof stationDefaults
export const stationControls = {
  windowCoverage: ['Lit window bays', 0, 100, 1, '%'],
  windowKelvin: ['Window temperature', 1500, 8500, 10, 'K'],
  windowVariation: ['Lighting variation', 0, 1, 0.01, ''],
  windowSpill: ['Window spill', 0, 3, 0.01, '×'],
  hallDepth: ['Interior depth', 0.5, 7, 0.05, 'm'],
  windowHaze: ['Clouded glass', 0, 1, 0.01, ''],
  windowReflection: ['Window reflections', 0, 3, 0.01, '×'],
  sashWidth: ['Steel glazing bars', 0, 80, 1, 'mm'],
  gateLights: ['Sluice lamps', 0, 4, 0.01, '×'],
  gateKelvin: ['Gate lamp color', 1500, 8500, 10, 'K'],
  stackBeacons: ['Chimney beacons', 0, 3, 0.01, '×'],
  roofWorkers: ['Roof workers', 0, 2, 1, ''],
  roofInterval: ['Shift interval', 30, 180, 1, 's'],
  stationWear: ['Station weathering', 0, 1, 0.01, ''],
} as const satisfies Record<StationKey, readonly [string, number, number, number, string]>

export const stationAdvice: Record<StationKey, string> = {
  windowCoverage: 'Bring banks of windows into service. Each bay and its reflected light fade in together.',
  windowKelvin:
    'Warm the hall with amber bulbs at low temperatures or cool it with daylight lamps at high temperatures.',
  windowVariation: 'Vary the brightness and color of the fixtures from one lit bay to the next.',
  windowSpill: 'Cast light through the glazing onto the brickwork, sills, steel and spillway.',
  hallDepth:
    'Move the machinery and rear wall farther behind the glass. Orbit to see the change in perspective.',
  windowHaze: 'Diffuse the lamps through cloudy panes and soften the silhouettes inside the hall.',
  windowReflection:
    'Adjust the strength of the sky reflected in each pane. The reflection increases at shallow angles.',
  sashWidth:
    'Set the width of the steel strips dividing the window panes. Zero leaves the arched frame clear.',
  gateLights: 'Light the concrete piers and spilling water from the hooded lamps at the sluice gates.',
  gateKelvin: 'Set the color temperature of the outdoor lamps independently of the windows.',
  stackBeacons: 'Light the red warning lamps below the chimney rims. Set zero for a dark skyline.',
  roofWorkers: 'Send one or two workers across the power station roof between the chimneys. Zero clears the walkway.',
  roofInterval: 'Set the time between crossings. Each crew walks at its own pace and the next shift returns from the opposite end.',
  stationWear: 'Build up rust on the steelwork, soot near the flues and runoff stains on the concrete.',
}

// Recipes leave the camera, sky, stack height, exposure and modulation alone.
export const stationRecipes = [
  {
    name: 'Night shift',
    description: 'Amber pendants light the machinery, with cooler lamps along the spillway.',
    patch: { windows: 1.38, windowCoverage: 86, windowSpill: 1.26, gateKelvin: 4680 },
  },
  {
    name: 'Last light',
    description: 'A few dim windows remain above the old sluice. The gate lamps are off.',
    patch: {
      windows: 0.86,
      windowCoverage: 31,
      windowKelvin: 2050,
      windowHaze: 0.64,
      windowSpill: 1.58,
      gateLights: 0,
      stackBeacons: 0.19,
      stationWear: 0.94,
    },
  },
  {
    name: 'Cold start',
    description: 'Cool workshop lights shine through clear glass above warm sodium lamps.',
    patch: {
      windows: 1.06,
      windowKelvin: 7340,
      windowCoverage: 93,
      windowVariation: 0.22,
      windowHaze: 0.12,
      hallDepth: 4.9,
      gateLights: 1.27,
      gateKelvin: 1830,
      stationWear: 0.3,
    },
  },
  {
    name: 'Sodium fog',
    description: 'Low amber light diffuses through misted glass and catches on the steel.',
    patch: {
      windows: 1.61,
      windowKelvin: 1830,
      windowCoverage: 68,
      windowSpill: 1.84,
      windowHaze: 0.81,
      sashWidth: 37,
      gateLights: 1.09,
      gateKelvin: 2280,
    },
  },
  {
    name: 'Blackout',
    description: 'Switch off the hall, gate lamps and beacons. Watch the sky reflected in the glass.',
    patch: { windows: 0, windowCoverage: 0, gateLights: 0, stackBeacons: 0, windowReflection: 1.63 },
  },
] satisfies { name: string; description: string; patch: Partial<Settings> }[]

// The mesh and the lighting use the same dimensions, including the higher
// gallery above a live river. All lengths below are in world metres.
export const stationX = -0.72
export const wingOffset = 10.5
export const stackBase = 12.3
export const stackRise = (s: Settings) => 7.6 * s.stackHeight - 0.69
export const bridgeLevel = (river: boolean) => (river ? 8.35 : 7.55)
export const gateLamps = (river: boolean) =>
  [
    [4.09, 7.47, -2.28, 1],
    [6.26, 6.53, -3.14, 0.72],
    [2.4, bridgeLevel(river) - 0.33, -3.49, 0.64],
  ] as const

export const stationHalls = (river: boolean) =>
  [
    { pitch: 2.4, bottom: river ? 8.6 : 7.92, top: 11, z: -7.6, bays: 5 },
    { pitch: 1.5, bottom: 11.22, top: 12.6, z: -9.9, bays: 5 },
    { pitch: 0.9, bottom: 6.74, top: 9.1, z: -7.74, bays: 3 },
  ] as const

// Only the two static site plans need packing, even during modulation.
const sitePlan = (river: boolean) => [
  bridgeLevel(river),
  ...stationHalls(river).flatMap(({ pitch, bottom, top, z }) => [pitch, bottom + 0.28, top - 0.26, z]),
  ...gateLamps(river).flat(),
]
const riverPlan = sitePlan(true)
const intakePlan = sitePlan(false)
// The same cut that removes the station in landscape.ts must also remove
// the roof fittings and people. A fitted outdoor resort keeps the original intake.
export function stationRoof(s: Settings) {
  if (sceneBase(s) !== 'landscape' || s.region !== 'Power station' || s.citySluice > 0 || s.cityBasin > 0) return false
  return s.resortEnabled ? s.hallBypass || !s.hallBays : !excavated(s) && !machineExcavated(s)
}

export function stationUniforms(s: Settings, elapsed = 0, shift = 0) {
  return [
    s.windowCoverage / 100,
    s.windowKelvin,
    s.windowVariation,
    s.windowSpill,
    s.hallDepth,
    s.windowHaze,
    s.windowReflection,
    s.sashWidth / 1000,
    s.gateLights,
    s.gateKelvin,
    s.stackBeacons,
    s.stationWear,
    stationX,
    wingOffset,
    stackBase + stackRise(s),
    ...(s.riverEnabled ? riverPlan : intakePlan),
    s.roofWorkers,
    s.roofInterval,
    elapsed + (shift === 0 ? 2.6 : 0),
    shift,
  ]
}
