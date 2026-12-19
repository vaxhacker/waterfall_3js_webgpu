import { defineDials } from './dials'
import type { Settings } from './settings'

export const suns = defineDials({
  sunBPower: [
    0,
    'Second sun',
    0,
    5,
    0.01,
    '×',
    'Set the intensity of a second distant light. Zero switches off the disc and its contribution to surfaces.',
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
    'Scale the secondary diffuse and specular lighting independently of its visible surface.',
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
    'Control light from the third sun on surfaces independently of its sky brightness.',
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
export function sunsUniforms(s: Settings) {
  const pack = (id: 'B' | 'C') => {
    const az = s[`sun${id}Azimuth`] * rad,
      alt = s[`sun${id}Alt`] * rad
    const power = s[`sun${id}Power`]
    const hue = s[`sun${id}Hue`] * rad,
      tint = s[`sun${id}Tint`]
    const color = (offset: number) => 1 - tint + tint * (0.5 + 0.5 * Math.cos(hue + offset)) ** 3
    return [
      Math.sin(az) * Math.cos(alt),
      Math.sin(alt),
      -Math.cos(az) * Math.cos(alt),
      power,
      color(0),
      color((-2 * Math.PI) / 3),
      color((2 * Math.PI) / 3),
      s[`sun${id}Size`] * rad,
      s[`sun${id}Halo`],
      s[`sun${id}Spill`],
      0,
      0,
    ]
  }
  return [...pack('B'), ...pack('C')]
}
