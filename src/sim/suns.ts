import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { distantStar, type OrreryFrame } from '@waterfallsim/studio/scene/orrery'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { bowSource } from '@waterfallsim/studio/scene/water-light'

export const suns = defineDials({
  sunBPower: [
    0,
    'Second sun',
    0,
    5,
    0.01,
    '×',
    'Set the intensity of a second distant light. Zero removes its disc, reflections, sundogs and rainbows.',
  ],
  sunBAzimuth: [
    -18,
    'Second sun bearing',
    -180,
    180,
    0.1,
    '°',
    'Place the companion around the pool. Zero is directly behind the waterfall.',
  ],
  sunBAlt: [
    17,
    'Second sun altitude',
    -45,
    90,
    0.1,
    '°',
    'Raise the second disc above the horizon or set it below the water.',
  ],
  sunBSize: [
    3.1,
    'Second sun radius',
    0.1,
    19,
    0.1,
    '°',
    'Change the angular radius and the width of the reflected highlight.',
  ],
  sunBHue: [
    29,
    'Second sun hue',
    0,
    360,
    1,
    '°',
    'Tint the second stellar disc, scattering and surface light.',
  ],
  sunBTint: [0.71, 'Second sun saturation', 0, 1, 0.01, '', 'Blend a white star with the chosen color.'],
  sunBHalo: [
    0.82,
    'Second corona',
    0,
    4,
    0.01,
    '×',
    'Widen the scattering around the second sun while preserving a sharp limb.',
  ],
  sunBSpill: [
    1,
    'Second sunlight',
    0,
    3,
    0.01,
    '×',
    'Light surfaces, ice crystals and spray from the second sun. Zero leaves only its disc and corona.',
  ],
  sunBTrack: [
    0,
    'Second sun tracking',
    -2,
    2,
    0.01,
    '×',
    'With Orrery on, 1 follows the stars from the bearing and altitude at day zero. Zero holds the disc in place. Negative reverses the drift.',
  ],
  sunCPower: [
    0,
    'Third sun',
    0,
    5,
    0.01,
    '×',
    'Add a third light and its disc to the sky. Set zero to remove both.',
  ],
  sunCAzimuth: [
    21,
    'Third sun bearing',
    -180,
    180,
    0.1,
    '°',
    'Rotate the third light around the pool. Zero faces the spillway.',
  ],
  sunCAlt: [
    10,
    'Third sun altitude',
    -45,
    90,
    0.1,
    '°',
    'Move the third disc up and down. Near the horizon its light fades smoothly.',
  ],
  sunCSize: [
    1.8,
    'Third sun radius',
    0.1,
    19,
    0.1,
    '°',
    'Adjust the third disc and how widely it reflects on shiny surfaces.',
  ],
  sunCHue: [
    207,
    'Third sun hue',
    0,
    360,
    1,
    '°',
    'Choose a stellar color independent of the other two sources.',
  ],
  sunCTint: [
    0.87,
    'Third sun saturation',
    0,
    1,
    0.01,
    '',
    'Keep a neutral third sun or saturate it with the selected hue.',
  ],
  sunCHalo: [0.63, 'Third corona', 0, 4, 0.01, '×', 'Spread light into the sky around the third disc.'],
  sunCSpill: [
    1,
    'Third sunlight',
    0,
    3,
    0.01,
    '×',
    'Light surfaces, ice crystals and spray from the third sun. Zero leaves only its disc and corona.',
  ],
  sunCTrack: [
    0,
    'Third sun tracking',
    -2,
    2,
    0.01,
    '×',
    'With Orrery on, 1 follows the stars from the bearing and altitude at day zero. Zero holds the disc in place. Negative reverses the drift.',
  ],
})
export const sunRecipes = {
  'Amber twin': {
    sunBPower: 1.27,
    sunBAlt: 13.1,
    sunBSize: 4.3,
    sunBHue: 24,
    sunBTint: 0.88,
    sunBHalo: 0.87,
  },
  'Blue companion': {
    sunBPower: 1.15,
    sunBAlt: 15,
    sunBSize: 2.7,
    sunBHue: 209,
    sunBTint: 0.86,
    sunBHalo: 1.03,
  },
  'Red giant': {
    sunBPower: 0.68,
    sunBAzimuth: 12,
    sunBSize: 10.1,
    sunBAlt: 14.7,
    sunBHue: 6,
    sunBTint: 0.98,
    sunBHalo: 1.24,
  },
  'Triple system': { sunBPower: 0.73, sunCPower: 0.94, sunBHue: 6, sunBAlt: 18, sunCAlt: 21, sunCHue: 200 },
  'Single star': {},
} satisfies Record<string, Partial<Settings>>

const rad = Math.PI / 180
const wedge = Math.PI / 3

// Minimum deviation for a 60° vertical prism, in the horizontal plane.
// Bravais' effective index grows with source elevation. At grazing
// incidence there is no longer a ray through the two faces.
// https://www.guntherkonnen.com/documents/61/1983_polintdistrhalos_JOSA.pdf
export function parhelionAzimuth(altitude: number, haloAngle = 22, indexShift = 0) {
  const n = 2 * Math.sin((haloAngle * rad + wedge) / 2) + indexShift
  const cos = Math.cos(altitude * rad)
  const ray = 0.5 * Math.sqrt(1 + (n * n - 1) / (cos * cos))
  return ray < 1 ? (2 * Math.asin(ray) - wedge) / rad : undefined
}

type StarId = 'B' | 'C'
export function companionAt(s: Settings, id: StarId, frame?: OrreryFrame) {
  return distantStar(s, s[`sun${id}Azimuth`], s[`sun${id}Alt`], s[`sun${id}Size`], s[`sun${id}Track`], frame)
}

const off = [0, 0, 0, 0] as const
const noLight = { star: [...off, ...off, ...off], plate: off, bow: off }
const noSuns = [...noLight.star, ...noLight.star, ...off, ...off, ...off, ...off, ...off]
export function sunsUniforms(s: Settings, frame?: OrreryFrame) {
  if (!(s.sunBPower || s.sunCPower || s.sundogs || s.pillar)) return noSuns
  const plate = (altitude: number) => {
    if (!s.sundogs) return [0, 0, 0, altitude * rad]
    // An unavailable ray packs the limiting bearing of 120°. The
    // shader fades into it separately for each wavelength.
    const bearing = (shift: number) =>
      (parhelionAzimuth(altitude, s.haloRadius, shift * s.dispersion) ?? 120) * rad
    return [bearing(-0.004), bearing(0), bearing(0.006), altitude * rad]
  }
  const pack = (id: StarId) => {
    const power = s[`sun${id}Power`]
    if (!power) return noLight
    const disc = companionAt(s, id, frame)
    const hue = s[`sun${id}Hue`] * rad,
      tint = s[`sun${id}Tint`]
    const color = (offset: number) => 1 - tint + tint * (0.5 + 0.5 * Math.cos(hue + offset)) ** 3
    const radiance = s[`sun${id}Spill`] * power
    const spill = radiance * disc.daylight
    const source = s.bowTurn || s.bowTilt ? bowSource(s, disc) : disc.axis
    return {
      star: [
        ...disc.axis,
        power,
        color(0),
        color((-2 * Math.PI) / 3),
        color((2 * Math.PI) / 3),
        disc.radius * rad,
        s[`sun${id}Halo`],
        spill,
        radiance,
        disc.daylight,
      ],
      plate: plate(disc.altitude),
      bow: [...source, spill],
    }
  }
  const b = pack('B'),
    c = pack('C')
  return [
    ...b.star,
    ...c.star,
    ...plate(frame?.star.altitude ?? s.elevation),
    ...b.plate,
    ...c.plate,
    ...b.bow,
    ...c.bow,
  ]
}
