import type { Settings } from '@waterfallsim/studio/scene/settings'
export const fixtures = ['key', 'fill', 'rim'] as const
type Lamp = (typeof fixtures)[number]
export const lampParts = [
  'Power',
  'X',
  'Y',
  'Z',
  'Hue',
  'Color',
  'Kelvin',
  'Tint',
  'Ballast',
  'Bar',
  'BarRoll',
  'Housing',
  'Radius',
  'Azimuth',
  'Tilt',
  'Cone',
  'Softness',
] as const
type Attribute = (typeof lampParts)[number]
export type LampKey = `${Lamp}${Attribute}`
type Control = readonly [string, number, number, number, string]
const attributes: Record<Attribute, Control> = {
  Power: ['Power', 0, 120, 0.1, ''],
  X: ['Position X', -18, 18, 0.1, 'm'],
  Y: ['Height', -2, 22, 0.1, 'm'],
  Z: ['Position Z', -20, 20, 0.1, 'm'],
  Hue: ['Hue', 0, 360, 1, '°'],
  Kelvin: ['Color temperature', 1700, 12000, 10, 'K'],
  Tint: ['Green bias', -1, 1, 0.01, 'EV'],
  Ballast: ['Fluorescent response', 0, 100, 1, '%'],
  Bar: ['Tube length', 0, 12, 0.05, 'm'],
  BarRoll: ['Tube rotation', -180, 180, 1, '°'],
  Housing: ['Visible tube', 0, 2, 0.01, '×'],
  Color: ['Saturation', 0, 1, 0.01, ''],
  Radius: ['Source radius', 0.05, 5, 0.05, 'm'],
  Azimuth: ['Aim azimuth', -180, 180, 1, '°'],
  Tilt: ['Aim elevation', -90, 90, 1, '°'],
  Cone: ['Beam half-angle', 5, 180, 1, '°'],
  Softness: ['Edge softness', 0.01, 1, 0.01, ''],
}
export const lampHelp: Record<Attribute, string> = {
  Power: 'Raise this above zero to light the scene. Intensity falls with distance.',
  X: 'Slide the source left or right across the falls.',
  Y: 'Raise the lamp for overhead lighting, or lower it for light across the surface.',
  Z: 'Positive values bring the lamp toward the viewing bank.',
  Hue: 'Rotate the light color around the spectrum.',
  Kelvin: 'Set the lamp white from warm tungsten to cool skylight. At 6500 K the white point is neutral.',
  Tint: 'Shift from magenta correction through neutral to the green cast of fluorescent light, at constant white brightness.',
  Ballast:
    'Follow the drift and failing starts in Fluorescent circuits. Zero keeps this lamp steady. Device reduced motion disables the changes.',
  Bar: 'Extend this source across a line perpendicular to its beam. Zero returns to the original point lamp.',
  BarRoll:
    'Swing the tube around its beam axis. Rotate a horizontal strip through 90° for a vertical streak.',
  Housing:
    'Set the brightness of the visible tube and end caps. Zero removes the fixture from the shot but leaves its light.',
  Color: 'Apply the selected hue as a filter over the lamp white.',
  Radius: 'Spread the highlight and soften the light close to its source.',
  Azimuth: 'Turn the beam left or right. Zero looks upstream.',
  Tilt: 'Point the beam upward or down toward the pool.',
  Cone: 'Narrow the cone for a spotlight. At 180° it shines in all directions.',
  Softness: 'Feather the transition at the edge of a spotlight.',
}
const sourceDefaults = { Kelvin: 6500, Tint: 0, Ballast: 0, Bar: 0, BarRoll: 0, Housing: 1 }
const initial: Record<Lamp, Record<Attribute, number>> = {
  key: {
    ...sourceDefaults,
    Power: 0,
    X: -4,
    Y: 6,
    Z: 3,
    Hue: 34,
    Color: 0.34,
    Radius: 0.8,
    Azimuth: 38,
    Tilt: -28,
    Cone: 65,
    Softness: 0.56,
  },
  fill: {
    ...sourceDefaults,
    Power: 0,
    X: 4,
    Y: 2,
    Z: 5,
    Hue: 187,
    Color: 0.65,
    Radius: 1.5,
    Azimuth: -32,
    Tilt: 0,
    Cone: 180,
    Softness: 0.66,
  },
  rim: {
    ...sourceDefaults,
    Power: 0,
    X: 1,
    Y: 7,
    Z: -5,
    Hue: 218,
    Color: 0.68,
    Radius: 0.55,
    Azimuth: 180,
    Tilt: -35,
    Cone: 80,
    Softness: 0.49,
  },
}
const entries = fixtures.flatMap((id) =>
  lampParts.map((part) => ({ key: `${id}${part}` as LampKey, id, part })),
)
export const lampDefaults = Object.fromEntries(
  entries.map(({ key, id, part }) => [key, initial[id][part]]),
) as Record<LampKey, number>
export const lampControls = Object.fromEntries(
  entries.map(({ key, part }) => [key, attributes[part]]),
) as Record<LampKey, Control>
export function lampUniforms(s: Settings, levels?: readonly number[]) {
  const rad = Math.PI / 180
  return fixtures.flatMap((id, i) => {
    // Zero azimuth points along −Z. Elevation leaves cos(el) of the unit vector in
    // the horizontal plane, so at a vertical aim the azimuth becomes
    // indeterminate.
    const az = s[`${id}Azimuth`] * rad,
      el = s[`${id}Tilt`] * rad
    return [
      s[`${id}X`],
      s[`${id}Y`],
      s[`${id}Z`],
      s[`${id}Power`] * (levels?.[i] ?? 1),
      Math.sin(az) * Math.cos(el),
      Math.sin(el),
      -Math.cos(az) * Math.cos(el),
      Math.cos(s[`${id}Cone`] * rad),
      s[`${id}Hue`] * rad,
      s[`${id}Color`],
      s[`${id}Radius`],
      s[`${id}Softness`],
    ]
  })
}
export function orbitalIrradiance(size: number, phase: number, power: number, latitude = 0) {
  const rad = Math.PI / 180
  // A disc of angular radius r projects to radius sin r on the unit viewing
  // sphere. Its area supplies the sin² r factor. The visible lit fraction is (1 +
  // cos α)/2, with cos α given by the sun direction toward the viewer.
  const litFraction = 0.5 + 0.5 * Math.cos(phase * rad) * Math.cos(latitude * rad)
  return power * Math.sin(size * rad) ** 2 * litFraction
}
