import { orreryDefaults, type Orrery } from '@waterfallsim/studio/scene/orrery'

// A program changes only the model. Surface maps, sky palette, bounce,
// world gravity, water and the separate Moonfall layer stay with the scene.
const program = (patch: Partial<Orrery>) => ({ ...orreryDefaults, orreryEnabled: true, ...patch })
const eclipse = program({
  orreryLatitude: 0,
  orreryHour: 73,
  orreryBearing: 90,
  orreryRate: 0,
  orreryMoonInclination: 5.15,
  orreryMoonEcc: 0,
  orreryMoonNode: 0,
  orreryMoonMean: 0,
  orrerySun: 3.1,
  orreryMoonRadius: 3.36,
  orreryPlanetRadius: 0,
})

// The observing moon spins synchronously on average. Reversing the node
// cancels the parent's axial tilt so an eccentric orbit still librates.
// https://ssd.jpl.nasa.gov/sats/elem/ and https://ssd.jpl.nasa.gov/planets/phys_par.html
function parent(period: number, eccentricity: number, tilt: number, year: number, radius: number) {
  return program({
    orreryMoonRadius: 0,
    orreryHour: -108,
    orreryLatitude: 0,
    orreryBearing: 90,
    orreryRate: 0.035,
    orrerySun: 0.3,
    orreryTilt: tilt,
    orreryYear: year,
    orrerySpin: Number((1 / period).toFixed(5)),
    orreryPlanetPeriod: period,
    orreryPlanetEcc: eccentricity,
    orreryPlanetInclination: tilt,
    orreryPlanetMean: 0,
    orreryPlanetNode: -180,
    orreryPlanetRadius: radius,
  })
}

export const orreryPrograms = [
  { name: 'Twin arcs', patch: program({}), description: 'Two inclined companions · slow spin' },
  { name: 'Totality', patch: eclipse, description: 'Held solar eclipse · planet hidden' },
  {
    name: 'Ring of fire',
    patch: { ...eclipse, orreryMoonRadius: 2.62 },
    description: 'Held annular eclipse · planet hidden',
  },
  {
    name: 'Copper moon',
    patch: {
      ...eclipse,
      orreryHour: -107,
      orreryMoonNode: -180,
      orreryShadow: 3.5,
      orrerySun: 1.2,
    },
    description: 'Held lunar eclipse · planet hidden',
  },
  {
    name: 'Spring tide',
    patch: {
      ...eclipse,
      orreryRate: 0.004,
      orreryMoonNode: -180,
      orreryHour: -107,
      orreryTide: 0.26,
      orreryShadow: 0,
    },
    description: 'Full Moon · 26 cm tide · planet hidden',
  },
  {
    name: 'Earth clock',
    patch: program({
      orrerySolar: true,
      orrerySun: 0.267,
      orreryMoonRadius: 0.259,
      orreryMoonInclination: 5.15,
      orreryMoonNode: -55,
      orreryMoonPeriod: 27.322,
      orreryMoonEcc: 0.055,
      orreryShadow: 0.95,
      orreryPlanetPeriod: 686.98,
      orreryPlanetEcc: 0.093,
      orreryPlanetInclination: 1.85,
      orreryPlanetNode: 49.6,
      orreryPlanetPeri: -73.5,
      orreryPlanetMean: -18,
      orreryPlanetRadius: 2,
    }),
    description: 'Earth day · Mars orbit · enlarged planet',
  },
  {
    name: 'Titan clock',
    patch: parent(15.945, 0.029, 26.73, 10759, 2.83),
    description: 'Saturn track · small moon hidden',
  },
  {
    name: 'Europa clock',
    patch: parent(3.551, 0.009, 3.13, 4332.59, 6.12),
    description: 'Jupiter track · small moon hidden',
  },
  {
    name: 'Retrograde',
    patch: program({
      orreryPlanetInclination: 146,
      orreryPlanetNode: 57,
      orreryPlanetEcc: 0.42,
      orreryPlanetPeriod: 5,
      orrerySpin: 0.0625,
      orreryRate: 0.025,
    }),
    description: 'High eccentricity · backward planet',
  },
]
