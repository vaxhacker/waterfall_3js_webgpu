import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const inkWeaves = ['Bayer', 'Checker', 'Hatch', 'Stipple'] as const
export const inkLanes = ['A', 'B', 'C'] as const
type Lane = (typeof inkLanes)[number]

const knobs = {
  Start: [
    0,
    'First',
    0,
    100,
    0.1,
    '%',
    'Start of the cycling range along the palette. Endpoints snap to the closest ink.',
  ],
  End: [
    100,
    'Last',
    0,
    100,
    0.1,
    '%',
    'End of the cycling range. Set both ends to the same ink to disable this range.',
  ],
  Speed: [
    0,
    'Rate',
    -2,
    2,
    0.001,
    '',
    'Turns per second or per beat. Negative values run backwards and zero holds the current position.',
  ],
  Phase: [
    0,
    'Offset',
    0,
    100,
    0.1,
    '%',
    'Move through one entire cycle. Set the rate to zero and map an LFO here for a custom motion.',
  ],
} as const

type Control = keyof typeof knobs
const ranges = {} as Record<
  `palette${Control}${Lane}`,
  readonly [number, string, number, number, number, string, string]
>
const presets = { A: [12, 88, 0.055], B: [0, 0, 0], C: [100, 100, 0] } as const
for (const lane of inkLanes) {
  for (const [i, key] of (Object.keys(knobs) as Control[]).entries()) {
    const [value, title, lo, hi, step, unit, tip] = knobs[key]
    ranges[`palette${key}${lane}`] = [
      presets[lane][i] ?? value,
      lane + ' · ' + title,
      lo,
      hi,
      step,
      unit,
      'Range ' + lane + ' · ' + tip,
    ]
  }
}
export const inks = defineDials({
  paletteIndexed: [
    0,
    'Indexed mix',
    0,
    100,
    0.1,
    '%',
    'Turn a smooth palette into numbered inks. Raise Palette mix to see them on the scene.',
  ],
  paletteSteps: [
    32,
    'Inks',
    2,
    256,
    1,
    '',
    'Number of colors in the indexed palette. The three ranges follow when this count changes.',
  ],
  paletteDither: [
    36,
    'Dither',
    0,
    100,
    0.1,
    '%',
    'Spread the boundaries between inks over a fine screen. Zero leaves pure flat bands.',
  ],
  palettePitch: [
    1,
    'Dot size',
    1,
    12,
    1,
    'px',
    'Size of a dither cell in output pixels. The pattern stays still while the colors turn.',
  ],
  paletteSlew: [
    85,
    'Step fade',
    0,
    100,
    0.1,
    '%',
    'Percentage of each step spent fading between adjacent inks. Zero gives a hard register change.',
  ],
  ...ranges,
})

export const inkSwitches = {
  paletteSync: 'Rates in beats',
  paletteFoldA: 'A · Pendulum',
  paletteFoldB: 'B · Pendulum',
  paletteFoldC: 'C · Pendulum',
}
const pendulum = ' travels to the last offset and back without jumping across the seam.'
export const inkAdvice = {
  ...inks.advice,
  paletteSync:
    'Read all three cycle rates as turns per beat of the master tempo. Switching units preserves the phase.',
  paletteWeave:
    'Use a four by four matrix, alternating checks, diagonal hatching or fixed speckles between neighboring inks.',
  paletteFoldA: 'Range A' + pendulum,
  paletteFoldB: 'Range B' + pendulum,
  paletteFoldC: 'Range C' + pendulum,
}

export const inkDefaults = {
  ...inks.defaults,
  paletteSync: false,
  paletteFoldA: false,
  paletteFoldB: false,
  paletteFoldC: false,
  paletteWeave: 'Bayer' as (typeof inkWeaves)[number],
}
type InkSettings = typeof inkDefaults
export const isInkKey = (key: string): key is keyof InkSettings => Object.hasOwn(inkDefaults, key)

export type InkTurns = readonly [number, number, number]
export type ReadInk = () => InkTurns | undefined
export const stillInks: InkTurns = [0, 0, 0]
function wrap(n: number) {
  return n - Math.floor(n)
}
/** Integrate automation in simulation time. Never retime earlier frames when
 * a rate or tempo changes. Snapshot tuples are immutable across Photo forks. */
export function advanceInks(s: InkSettings & { tempo: number }, dt: number, turns: InkTurns): InkTurns {
  if (dt === 0 || s.paletteIndexed <= 0) return turns
  // At −1/4 turn per beat, half a second at 120 BPM moves back 1/4 turn. The next
  // half second at 60 BPM moves back just 1/8. From zero, subtracting floor in
  // wrap leaves the phase at 5/8.
  const span = dt * (s.paletteSync ? s.tempo / 60 : 1)
  return [
    wrap(turns[0] + s.paletteSpeedA * span),
    wrap(turns[1] + s.paletteSpeedB * span),
    wrap(turns[2] + s.paletteSpeedC * span),
  ]
}

/** One vec4 per range. Resolve all time math on the CPU once per frame.
 * A later range owns an overlap. Equal endpoints are inert. */
export function inkRanges(s: InkSettings, turns: InkTurns) {
  const last = Math.round(s.paletteSteps) - 1
  return inkLanes.map((lane, i) => {
    const a = Math.round((s[`paletteStart${lane}`] * last) / 100)
    const b = Math.round((s[`paletteEnd${lane}`] * last) / 100)
    const phase = wrap(turns[i]! + s[`palettePhase${lane}`] / 100)
    const length = Math.abs(a - b)
    // Five inks have four gaps between the endpoints. A pendulum traverses four
    // gaps each way. A loop has a fifth gap from last to first. Swapping Start and
    // End preserves the motion because only their distance enters here.
    const shift = s[`paletteFold${lane}`] ? (1 - Math.abs(phase * 2 - 1)) * length : phase * (length + 1)
    const step = Math.floor(shift)
    const fade = s.paletteSlew / 100
    // Fade occupies the end of each step. With 50% slew, phase 0.75 within a step
    // is halfway through the fade, so neighboring inks contribute equally.
    const blend = fade <= 0 ? 0 : Math.max(0, 1 - (1 - (shift - step)) / fade)
    return [Math.min(a, b), Math.max(a, b), step, blend] as const
  })
}

const noInk = new Array<number>(20).fill(0)
export function inkUniforms(s: InkSettings, turns: InkTurns) {
  if (s.paletteIndexed <= 0) return noInk
  return [
    s.paletteIndexed / 100,
    Math.round(s.paletteSteps) - 1,
    s.paletteDither / 100,
    Math.round(s.palettePitch),
    inkWeaves.indexOf(s.paletteWeave),
    0,
    0,
    0,
    ...inkRanges(s, turns).flat(),
  ]
}

/** Mirror gradeInkPair for the live strip. Return consecutive source indices
 * and a crossfade. Interpolating indices would flash every hue on wrap. */
export function inkPair(
  ranges: ReturnType<typeof inkRanges>,
  index: number,
): readonly [number, number, number] {
  // Each range alone permutes its inks. Overlap can duplicate an ink. If A
  // advances 0…4 by one and B holds 1…3 still, the visible indices are [1, 1, 2,
  // 3, 0].
  for (let i = ranges.length - 1; i >= 0; i--) {
    const [first, last, offset, blend] = ranges[i]!
    if (first === last || index < first || index > last) continue
    const from = first + ((index - first + offset) % (1 + last - first))
    return [from, from === last ? first : from + 1, blend]
  }
  return [index, index, 0]
}
