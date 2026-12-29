import { printDials } from '@waterfallsim/studio/scene/print-curve'
import { Color, SRGBColorSpace } from 'three'
import { parseHex } from '@waterfallsim/studio/scene/color'
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { inkAdvice, inkDefaults, inks, inkSwitches } from '@waterfallsim/studio/scene/paint-cycle'

// Stable material order, shared with the fragment entry points in zones.wgsl.
export const zones = ['Sky', 'Stone', 'Plants', 'Pool', 'Sheet', 'Spray', 'Props'] as const
export type Zone = (typeof zones)[number]
export const zoneLabels = {
  Sky: 'Sky',
  Stone: 'Stone & structures',
  Plants: 'Vegetation',
  Pool: 'Pool & river',
  Sheet: 'Waterfall',
  Spray: 'Spray & drops',
  Props: 'Props & wildlife',
} as const satisfies Record<Zone, string>
export const waterZones: readonly Zone[] = ['Pool', 'Sheet', 'Spray']
export const bands = [1, 2, 3, 4, 5, 6, 7, 8] as const
export type Band = (typeof bands)[number]
export const stops = [1, 2, 3, 4, 5] as const
export type Stop = (typeof stops)[number]
export const paletteAxes = ['Luminance', 'Hue', 'Height', 'Wetness', 'Speed'] as const

// Explorer, numeric inputs, keyboard controls, modulation routes and
// scene reader all consume the same bounds. Continuous percentages keep
// fractional steps so animation can move by less than one percent per frame.
const master = defineDials({
  gradeMix: [
    100,
    'Color mix',
    0,
    100,
    0.1,
    '%',
    'Blend the shared Color EQ, Palette and Tone. Material corrections and Tints keep their own strength.',
  ],
  eqMix: [
    100,
    'Color EQ mix',
    0,
    100,
    0.1,
    '%',
    'Blend the eight hue bands and the neutral correction into each material.',
  ],
  neutralCut: [
    8,
    'Neutral threshold',
    0,
    50,
    0.1,
    '%',
    'Protect low saturation colors from hue bands. The outer half of the threshold blends into the color bands.',
  ],
  neutralHue: [
    213,
    'Neutral hue',
    0,
    360,
    0.1,
    '°',
    'Set the hue for near-gray surfaces. Raise Neutral tint to see the color.',
  ],
  neutralTint: [
    0,
    'Neutral tint',
    0,
    100,
    0.1,
    '%',
    'Color white spray, clouds and other neutrals without shifting the saturated parts.',
  ],
  neutralBrightness: [
    0,
    'Neutral brightness',
    -3,
    3,
    0.01,
    'EV',
    'Change neutral brightness in stops. One stop doubles linear light.',
  ],
  paletteAmount: [
    0,
    'Palette mix',
    0,
    100,
    0.1,
    '%',
    'Map the scene through two to five color stops after the EQ, before individual material colors.',
  ],
  paletteContrast: [
    1,
    'Palette contrast',
    0.1,
    4,
    0.01,
    '×',
    'Expand or compress the input range around the palette midpoint.',
  ],
  palettePivot: [
    50,
    'Palette midpoint',
    0,
    100,
    0.1,
    '%',
    'Slide the middle of the input range. Luminance puts middle gray at fifty percent.',
  ],
  paletteDetail: [
    85,
    'Palette light retention',
    0,
    100,
    0.1,
    '%',
    'Keep the light and shade of the scene. At zero, use the exact brightness of the stops.',
  ],
  paletteNeutral: [
    100,
    'Palette on neutrals',
    0,
    100,
    0.1,
    '%',
    'Reduce palette influence on gray surfaces. The neutral threshold sets the boundary.',
  ],
  gradeFloor: [
    -8,
    'Mask minimum height',
    -8,
    24,
    0.01,
    'm',
    'Limit the grade below this world height. The pool surface is near zero and the brink is near 6.5 m.',
  ],
  gradeCeiling: [
    24,
    'Mask maximum height',
    -8,
    24,
    0.01,
    'm',
    'Limit the grade above this world height. The sky sits at the top of the range.',
  ],
  gradeHeightSoft: [
    0.5,
    'Mask height feather',
    0,
    8,
    0.01,
    'm',
    'Fade the grade into neighboring heights by this distance on either side.',
  ],
  gradeDry: [
    0,
    'Mask minimum wetness',
    0,
    100,
    0.1,
    '%',
    'Exclude dry material. Water is fully wet. Stone follows the local wet line.',
  ],
  gradeWet: [
    100,
    'Mask maximum wetness',
    0,
    100,
    0.1,
    '%',
    'Exclude wet material. Use a low ceiling to target dry stone and upper leaves.',
  ],
  gradeWetSoft: [10, 'Mask wetness feather', 0, 50, 0.1, '%', 'Feather the edges of the wetness range.'],
  gradeSlow: [
    0,
    'Mask minimum speed',
    0,
    30,
    0.01,
    'm/s',
    'Select moving water or spray by its local speed estimate. Static materials use zero.',
  ],
  gradeFast: [
    30,
    'Mask maximum speed',
    0,
    30,
    0.01,
    'm/s',
    'Reject fast motion. Use a low limit to separate calm surfaces from the moving sheet.',
  ],
  gradeSpeedSoft: [
    1,
    'Mask speed feather',
    0,
    10,
    0.01,
    'm/s',
    'Fade the grade into slower and faster motion at the edges of the range.',
  ],
})

type Dial = Parameters<typeof defineDials>[0][string]
const bandDials = {
  Center: [
    0,
    'Center',
    0,
    360,
    0.1,
    '°',
    'Select the source hue. Red wraps around both ends of the spectrum.',
  ],
  Width: [
    90,
    'Width',
    2,
    360,
    0.1,
    '°',
    'Set the full span in degrees. A width of 90° reaches 45° on each side.',
  ],
  Q: [
    1,
    'Q',
    0.1,
    8,
    0.01,
    '',
    'Shape the shoulders. High Q concentrates the adjustment near the center. Low Q holds it out toward the edges.',
  ],
  Feather: [
    100,
    'Feather',
    0,
    100,
    0.1,
    '%',
    'Soften the outer portion of this band. Zero makes a hard cut.',
  ],
  Shift: [
    0,
    'Hue shift',
    -180,
    180,
    0.1,
    '°',
    'Rotate these hues around the wheel while preserving the original luminance.',
  ],
  Saturation: [
    0,
    'Saturation',
    -100,
    100,
    0.1,
    '%',
    'Pull this band toward gray or deepen its saturation. At −100% a single band fully desaturates its center.',
  ],
  Vibrance: [
    0,
    'Vibrance',
    -100,
    100,
    0.1,
    '%',
    'Change muted colors more strongly than already saturated colors.',
  ],
  Brightness: [
    0,
    'Brightness',
    -3,
    3,
    0.01,
    'EV',
    'Raise or lower brightness in exposure stops. One stop doubles linear light.',
  ],
  Amount: [
    100,
    'Amount',
    0,
    100,
    0.1,
    '%',
    'Scale the adjustments of this band without changing its width or shape.',
  ],
} as const satisfies Record<string, Dial>
const zoneDials = {
  Crayon: [
    0, 'Color strength', 0, 100, 0.1, '%',
    'Blend color into just this material. Zero restores the uncolored surface while keeping the chosen color.',
  ],
  CrayonHue: [195, 'Color hue', 0, 360, 0.1, '°', 'Rotate the color around the wheel.'],
  CrayonSaturation: [86, 'Color saturation', 0, 100, 0.1, '%', 'Move the color from neutral gray to full color.'],
  CrayonLightness: [54, 'Color lightness', 0, 100, 0.1, '%', 'Choose a dark or pale color while keeping surface shading.'],
  // These three controls are only read from older scenes.
  Blend: [
    100,
    'Blend',
    0,
    100,
    0.1,
    '%',
    'Blend this material’s EQ, trims and palette together. Zero protects the material.',
  ],
  Eq: [
    100,
    'Color EQ',
    0,
    100,
    0.1,
    '%',
    'Adjust the strength of the hue bands and neutral correction on this material.',
  ],
  Palette: [100, 'Palette', 0, 100, 0.1, '%', 'Scale the global palette mix on this material alone.'],
  Shift: [
    0,
    'Hue shift',
    -180,
    180,
    0.1,
    '°',
    'Rotate hues on this material in addition to the band shifts.',
  ],
  Saturation: [
    0,
    'Saturation',
    -100,
    100,
    0.1,
    '%',
    'Change saturation across the entire material, independently of the hue bands.',
  ],
  Brightness: [
    0,
    'Brightness',
    -3,
    3,
    0.01,
    'EV',
    'Adjust exposure on this material after coloring it. One stop doubles the light.',
  ],
} as const satisfies Record<string, Dial>
const stopDials = {
  Position: [
    0,
    'Position',
    0,
    100,
    0.1,
    '%',
    'Move this stop along the palette. Stops keep their numbers when they pass each other.',
  ],
  Hue: [0, 'Hue', 0, 360, 0.1, '°', 'Rotate this stop around the color wheel.'],
  Saturation: [0, 'Saturation', 0, 100, 0.1, '%', 'Move from a gray stop to pure color.'],
  Lightness: [
    0,
    'Lightness',
    0,
    100,
    0.1,
    '%',
    'Adjust the lightness of this palette stop from black to white.',
  ],
} as const satisfies Record<string, Dial>

export type BandKey = `eq${Band}${keyof typeof bandDials}`
export type ZoneKey = `zone${Zone}${keyof typeof zoneDials}`
export type StopKey = `palette${Stop}${keyof typeof stopDials}`
type SwitchKey =
  | `palette${2 | 3 | 4}Omit`
  | `eq${Band}${'Bypass' | 'Solo'}`
  | 'gradeBypass'
  | 'gradeInvert'
  | 'paletteReverse'
  | keyof typeof inkSwitches

const dials = {} as Record<BandKey | ZoneKey | StopKey, Dial>
function labeled([value, label, min, max, step, unit, help]: Dial, group: string, initial = value): Dial {
  return [initial, group + ' · ' + label, min, max, step, unit, group + ' · ' + help]
}
const parts = <T extends object>(table: T) => Object.keys(table) as (keyof T)[]
export const bandParts = parts(bandDials)
export const zoneParts = parts(zoneDials)
export const stopParts = parts(stopDials)
for (const id of bands) {
  for (const k of bandParts) {
    dials[`eq${id}${k}`] = labeled(bandDials[k], 'Band ' + id, k === 'Center' ? (id - 0.5) * 45 : undefined)
  }
}
for (const id of zones) {
  for (const k of zoneParts) dials[`zone${id}${k}`] = labeled(zoneDials[k], zoneLabels[id])
}
const original = [
  [0, 235, 53, 11],
  [23, 219, 46, 33],
  [50, 180, 61, 40],
  [74, 156, 55, 70],
  [100, 52, 100, 92],
] as const
for (const id of stops) {
  for (const [i, k] of stopParts.entries()) {
    dials[`palette${id}${k}`] = labeled(stopDials[k], 'Stop ' + id, original[id - 1]![i])
  }
}
const rotary = defineDials(dials)
export const gradeSwitches = {
  ...inkSwitches,
  gradeBypass: 'Bypass shared grade',
  gradeInvert: 'Invert color mask',
  paletteReverse: 'Reverse palette',
  palette2Omit: 'Omit stop 2',
  palette3Omit: 'Omit stop 3',
  palette4Omit: 'Omit stop 4',
  ...Object.fromEntries(
    bands.flatMap((id) => [
      [`eq${id}Bypass`, 'Bypass band ' + id],
      [`eq${id}Solo`, 'Solo band ' + id],
    ]),
  ),
} as Record<SwitchKey, string>
const switchDefaults = Object.fromEntries(parts(gradeSwitches).map((key) => [key, false])) as Record<
  SwitchKey,
  boolean
>
export const gradeDefaults = {
  ...master.defaults,
  ...rotary.defaults,
  ...switchDefaults,
  ...inkDefaults,
  ...printDials.defaults,
  paletteAxis: 'Luminance' as (typeof paletteAxes)[number],
}
export type GradeSettings = typeof gradeDefaults
export type GradeKey = keyof GradeSettings
export const gradeControls = { ...master.controls, ...rotary.controls, ...inks.controls, ...printDials.controls }
export const gradeAdvice = {
  ...master.advice,
  ...inkAdvice,
  ...printDials.advice,
  ...rotary.advice,
  ...(Object.fromEntries(
    bands.flatMap((id) => [
      [`eq${id}Bypass`, 'Mute this band while keeping its settings.'],
      [`eq${id}Solo`, 'Apply corrections from the soloed bands only. Bypass takes precedence.'],
    ]),
  ) as Record<`eq${Band}${'Bypass' | 'Solo'}`, string>),
  gradeBypass: 'Bypass Color EQ, Palette and Tone. Material corrections and Tints stay on.',
  gradeInvert: 'Grade the area outside the combined height, moisture and speed ranges.',
  paletteAxis: 'Choose the palette input. Height runs from −8 to 24 m, wetness from dry to saturated, and speed from 0 to 30 m/s.',
  paletteReverse: 'Read the stops from the other end without renumbering them.',
  palette2Omit: 'Take stop 2 out of the gradient without losing its color or position.',
  palette3Omit: 'Take stop 3 out of the gradient without losing its color or position.',
  palette4Omit: 'Take stop 4 out of the gradient without losing its color or position.',
}
export const gradeKeys = parts(gradeDefaults)
export const isGradeKey = (key: string): key is GradeKey => Object.hasOwn(gradeDefaults, key)
// A source hue is a location on the circle. A shift is a signed gain.
// Wrapping a shift at 180° would flip a half-strength band from +90° to
// −90° in one frame. Interpolate that control through zero instead.
export const gradeAngle = (key: string) =>
  isGradeKey(key) && (key.endsWith('Center') || key.endsWith('Hue'))

export function resetGrade(keys: readonly GradeKey[]) {
  return Object.fromEntries(keys.map((k) => [k, gradeDefaults[k]])) as Partial<GradeSettings>
}

export function palettePatch(id: Stop, value: string): Partial<GradeSettings> {
  const hex = parseHex(value)
  if (!hex) return {}
  const { h, s, l } = new Color(hex).getHSL({ h: 0, s: 0, l: 0 }, SRGBColorSpace)
  return {
    [`palette${id}Hue`]: 360 * h,
    [`palette${id}Saturation`]: Math.min(100, 100 * s),
    [`palette${id}Lightness`]: Math.min(100, 100 * l),
  }
}

export function stopColor(s: GradeSettings, id: Stop, color: Color) {
  return color.setHSL(
    s[`palette${id}Hue`] / 360,
    s[`palette${id}Saturation`] / 100,
    s[`palette${id}Lightness`] / 100,
    SRGBColorSpace,
  )
}
export const paletteHex = (s: GradeSettings, id: Stop) =>
  '#' + stopColor(s, id, new Color()).getHexString(SRGBColorSpace)

// Keeping two permanent anchors makes every imported state a valid ramp.
export const omission = (id: Stop) => (id === 1 || id === 5 ? undefined : (`palette${id}Omit` as const))
export const included = (s: GradeSettings, id: Stop) => {
  const key = omission(id)
  return !key || !s[key]
}
export const sortedStops = (s: GradeSettings) =>
  stops.filter((id) => included(s, id)).sort((a, b) => s[`palette${a}Position`] - s[`palette${b}Position`])

export function soloed(s: GradeSettings) {
  return bands.some((id) => s[`eq${id}Solo`])
}
export const bandEnabled = (s: GradeSettings, id: Band, solo = soloed(s)) =>
  !s[`eq${id}Bypass`] && (!solo || s[`eq${id}Solo`])

/** Bind the four controls once per trace. Keep the expression in sync
 * with gradeWeight in zones.wgsl. */
export function bandSampler(s: GradeSettings, id: Band) {
  const center = s[`eq${id}Center`]
  const width = s[`eq${id}Width`]
  const feather = Math.max(0.00001, s[`eq${id}Feather`] / 100)
  const q = s[`eq${id}Q`]
  return (hue: number) => {
    // Adding 540° shifts by half a turn and keeps the remainder positive.
    // Subtracting 180° after wrapping gives the shorter arc. A hue of 1° is only
    // 2° from a center at 359°.
    const arc = Math.abs(((hue - center + 540) % 360) - 180)
    const edge = 1 - (2 * arc) / width
    const t = Math.max(0, Math.min(1, edge / feather))
    // The cubic has zero slope at both ends of the feather. Halfway through it w =
    // 1/2, so the response is 1/(1 + Q). Q = 4 gives 20% there, while Q = 1/4
    // gives 80%. The center and outer edge stay fixed.
    const w = t * t * (3 - 2 * t)
    return w / (w + (1 - w) * q)
  }
}

export function bandWeight(s: GradeSettings, id: Band, hue: number) {
  return bandSampler(s, id)(hue)
}

// Transient inspection tools never enter an exported scene, tour or preset.
export type GradePreview =
  | { kind: 'original' | 'mask' | 'eq' | 'palette' | 'neutral' }
  | { kind: 'band'; band: Band }
  | { kind: 'zone'; zone: Zone }

export function gradeUniforms(s: GradeSettings, preview?: GradePreview) {
  const mode = preview
    ? ['original', 'mask', 'eq', 'palette', 'neutral', 'band', 'zone'].indexOf(preview.kind)
    : 0
  const index =
    preview?.kind === 'zone' ? zones.indexOf(preview.zone) : preview?.kind === 'band' ? preview.band - 1 : 0
  const solo = soloed(s)
  const band = new Array<number>(32).fill(0)
  const tone = new Array<number>(32).fill(0)
  let used = 0
  for (const id of bands) {
    const amount = bandEnabled(s, id, solo) ? s[`eq${id}Amount`] / 100 : 0
    const hue = s[`eq${id}Shift`]
    const saturation = s[`eq${id}Saturation`]
    const vibrance = s[`eq${id}Vibrance`]
    const brightness = s[`eq${id}Brightness`]
    if (
      preview?.kind === 'band'
        ? id !== preview.band
        : !amount || !(hue || saturation || vibrance || brightness)
    )
      continue
    const i = 4 * used++
    band[i] = s[`eq${id}Center`] / 360
    // The shader uses turns. Dividing by the half-width in turns gives 360 × 2 /
    // width. An 8° band reaches zero 4° to either side of center.
    band[i + 1] = 720 / s[`eq${id}Width`]
    band[i + 2] = Math.max(0.00001, s[`eq${id}Feather`] / 100)
    band[i + 3] = s[`eq${id}Q`]
    tone[i] = (amount * hue) / 360
    tone[i + 1] = (amount * saturation) / 100
    tone[i + 2] = (amount * vibrance) / 100
    tone[i + 3] = amount * brightness
  }
  const drive: number[] = []
  const pigment: number[] = []
  const rgb = new Color()
  const shared = !preview && !s.gradeBypass && s.gradeMix > 0
  const sendEq = mode || (shared && (used || s.neutralTint || s.neutralBrightness))
  const zone: number[] = []
  let active = false
  for (const id of zones) {
    const blend = s[`zone${id}Blend`] / 100
    const eq = sendEq ? (s[`zone${id}Eq`] * s.eqMix) / 10000 : 0
    const palette = (shared || mode) ? (s[`zone${id}Palette`] * s.paletteAmount) / 10000 : 0
    const hue = s[`zone${id}Shift`] / 360
    const saturation = s[`zone${id}Saturation`] / 100
    const exposure = s[`zone${id}Brightness`]
    const pressure = s[`zone${id}Crayon`] / 100
    if (pressure) {
      rgb.setHSL(s[`zone${id}CrayonHue`] / 360, s[`zone${id}CrayonSaturation`] / 100,
        s[`zone${id}CrayonLightness`] / 100, SRGBColorSpace)
      pigment.push(rgb.r, rgb.g, rgb.b, pressure)
    } else pigment.push(0, 0, 0, 0)
    const enabled = !!(pressure || hue || saturation || exposure ||
      (blend && (palette || eq)))
    active ||= enabled
    drive.push(blend, eq, palette, +enabled)
    zone.push(hue, saturation, 0, exposure)
  }
  const palette: number[] = []
  const activeStops = sortedStops(s)
  // Repeat the last stop to fill the fixed five-vec4 shader block.
  for (let i = 0; i < stops.length; i++) {
    const id = activeStops[Math.min(i, activeStops.length - 1)]!
    stopColor(s, id, rgb)
    palette.push(rgb.r, rgb.g, rgb.b, s[`palette${id}Position`] / 100)
  }
  const range = (a: number, b: number, fade: number) => [
    Math.min(a, b),
    Math.max(a, b),
    Math.max(fade, 0.00001),
    0,
  ]
  const apply = mode > 0 || active
  return [
    +apply,
    s.gradeMix / 100,
    Math.max(0.0001, s.neutralCut / 100),
    used,
    s.neutralHue / 360,
    s.neutralTint / 100,
    s.neutralBrightness,
    +s.gradeInvert,
    mode,
    index,
    paletteAxes.indexOf(s.paletteAxis),
    +s.paletteReverse,
    s.paletteContrast,
    s.palettePivot / 100,
    s.paletteDetail / 100,
    s.paletteNeutral / 100,
    ...range(s.gradeFloor, s.gradeCeiling, s.gradeHeightSoft),
    ...range(s.gradeDry / 100, s.gradeWet / 100, s.gradeWetSoft / 100),
    ...range(s.gradeSlow, s.gradeFast, s.gradeSpeedSoft),
    ...band,
    ...tone,
    ...drive,
    ...zone,
    ...pigment,
    ...palette,
  ]
}
