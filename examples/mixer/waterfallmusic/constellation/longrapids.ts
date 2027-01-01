import type { Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'

export const banks = ['A', 'B', 'C', 'D'] as const
export type Bank = (typeof banks)[number]
export const widths = [1, 2, 3, 4, 6, 8, 16] as const // quarter divisions
export const steps = Array.from({ length: 16 }, (_, i) => i)
const denominators = [1, 2, 4, 8, 16, 32, 64]
const feel = [1, 1.5, 2 / 3]
const clamp = (v: number) => Math.min(1, Math.max(0, v))
// A tiny negative offset can round to exactly one when wrapped.
const wrap = (v: number) => (v - Math.floor(v)) % 1

// The fraction belongs to the machine. Each memory keeps the complete contour,
// its bounds and its timing in units of that fraction, independent of tempo.
export const division = (p: Patch) => (16 * p.numerator! * feel[p.kind!]!) / denominators[p.denominator!]!

export function total(p: Patch, bank: Bank) {
  let sum = 0
  for (let i = 0; i < p[bank + 'count']!; i++) sum += widths[p[bank + 'width' + i]!]!
  return sum
}

export function period(p: Patch, bank: Bank) {
  return (division(p) * (p[bank + 'lock']! || total(p, bank)) * p[bank + 'stretch']!) / 400
}

// Invert the playhead warp once per boundary. Interpolation then lasts a
// predictable amount of clock time even near the steep end of the curve.
export function boundary(x: number, bend: number) {
  const amount = Math.abs(bend) / 25
  if (!amount) return x
  const span = Math.expm1(amount)
  return bend > 0 ? Math.log1p(x * span) / amount : Math.expm1(x * amount) / span
}

export function pattern(p: Patch, bank: Bank) {
  const sum = total(p, bank)
  const ticks = period(p, bank)
  const unit = division(p) / ticks
  const count = p[bank + 'count']!
  const level = (i: number) => p[bank + 'level' + i]! / 100
  const scale = (value: number) => (p[bank + 'low']! + (p[bank + 'high']! - p[bank + 'low']!) * value) / 100
  let offset = 0
  let end = 0
  const blocks = Array.from({ length: count }, (_, i) => {
    const start = end
    const width = p[bank + 'width' + i]!
    offset += widths[width]!
    end = i === count - 1 ? 1 : boundary(offset / sum, p[bank + 'bend']!)
    const ramp = Math.min(end - start, (unit * p[bank + 'smooth']!) / 100)
    return {
      start,
      end,
      width,
      ramp,
      level: level(i),
      from: scale(level((i + count - 1) % count)),
      to: scale(level(i)),
    }
  })
  return { bank, ticks, blocks, delay: wrap((unit * p[bank + 'shift']!) / 100) }
}

export type Pattern = ReturnType<typeof pattern>

export function reading(line: Pattern, tick: number) {
  const position = wrap(tick / line.ticks - line.delay)
  const index = line.blocks.findIndex(b => position < b.end)
  const b = line.blocks[index]!
  const amount = b.ramp ? clamp((position - b.start) / b.ramp) : 1
  return { position, index, value: clamp(b.from + amount * (b.to - b.from)) }
}

// Bank selection stays independent of the moving lamp. A transport seek can
// locate any point in the chain with no mutable playback or controller state.
export function play(p: Patch, tick: number) {
  let bank = banks[p.bank!]!
  if (p.chain) {
    const lengths = banks.map(b => period(p, b))
    const span = lengths.reduce((a, b) => a + b, 0)
    tick %= span
    if (tick < 0) tick += span
    for (let i = 0; i < banks.length; i++) {
      bank = banks[i]!
      if (tick < lengths[i]! || i === banks.length - 1) break
      tick -= lengths[i]!
    }
  }
  const line = pattern(p, bank)
  const sample = reading(line, tick)
  // During a chain the first ramp enters from the preceding reel's
  // actual exit, including the shift of both reels. A zero ramp is a cut.
  if (p.chain) {
    const entry = reading(line, 0)
    const block = line.blocks[entry.index]!
    const ramp = Math.min(block.ramp, block.end - entry.position)
    if (tick < ramp * line.ticks) {
      const previous = pattern(p, banks[(banks.indexOf(bank) + banks.length - 1) % banks.length]!)
      const exit = reading(previous, previous.ticks * (1 - 1e-10)).value
      const end = reading(line, Math.max(0, ramp - 1e-10) * line.ticks).value
      sample.value = exit + (end - exit) * (tick / (ramp * line.ticks))
    }
  }
  return { line, ...sample }
}

export function copy(p: Patch, source: Bank, target: Bank) {
  const edit: Patch = {}
  for (const key of Object.keys(p)) {
    if (key.startsWith(source)) edit[target + key.slice(1)] = p[key]!
  }
  return edit
}

// Count all completions for each remaining sum. Even 7^16 fits exactly in
// a JS integer. A weighted draw avoids forcing the short widths to the end.
function distribute(count: number, sum: number, random: () => number) {
  const ways: number[][] = [[1]]
  for (let n = 1; n <= count; n++) {
    const previous = ways[n - 1]!
    ways.push(
      Array.from({ length: sum + 1 }, (_, s) =>
        widths.reduce<number>((v, width) => v + (previous[s - width] ?? 0), 0),
      ),
    )
  }
  if ((ways[count]![sum] ?? 0) < 2) return
  let rank = Math.floor(random() * ways[count]![sum]!)
  return Array.from({ length: count }, (_, i) =>
    widths.findIndex(width => {
      const options = ways[count - i - 1]![sum - width] ?? 0
      if (rank < options) {
        sum -= width
        return true
      }
      rank -= options
      return false
    }),
  )
}

export type Edit = 'rollWidths' | 'rollLevels' | 'equal' | 'flat'
export function revise(p: Patch, bank: Bank, action: Edit) {
  const edit: Patch = {}
  const count = p[bank + 'count']!
  let seed = p.seed!
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const lock = p[bank + 'lock']!
  // After a step-count edit there may be no exact partition. The same
  // proportional scaling used for manual edits still preserves the loop.
  const exact = action === 'rollWidths' && lock ? distribute(count, lock, random) : undefined
  for (let i = 0; i < count; i++) {
    if (action === 'rollWidths') edit[bank + 'width' + i] = exact?.[i] ?? Math.floor(random() * widths.length)
    if (action === 'rollLevels') edit[bank + 'level' + i] = Math.floor(random() * 101)
    if (action === 'equal') edit[bank + 'width' + i] = 3
    if (action === 'flat') edit[bank + 'level' + i] = p[bank + 'level0']!
  }
  if (seed !== p.seed) edit.seed = seed
  return edit
}

function roll(levels: number[], lengths: number[], settings: Patch) {
  const result: Patch = {
    count: levels.length,
    lock: lengths.reduce((a, b) => a + b, 0),
    stretch: 100,
    shift: 0,
    bend: 0,
    smooth: 18,
    low: 0,
    high: 100,
    ...settings,
  }
  for (const i of steps) {
    result['level' + i] = levels[i % levels.length]!
    result['width' + i] = widths.findIndex(w => w === (lengths[i] ?? 4))
  }
  return result
}

const reels = [
  roll([86, 42, 69, 23, 93, 57, 31, 65], [4, 2, 6, 3, 6, 2, 3, 6], {}),
  roll([7, 26, 52, 79, 98, 63, 36], [2, 3, 3, 4, 8, 6, 2], { bend: 42, smooth: 100, low: 12, high: 90 }),
  roll([95, 12, 67, 19, 35, 93, 14, 59, 22, 64, 34, 76], [6, 2, 2, 6, 4, 4, 8, 2, 2, 6, 4, 2], {
    shift: 50,
    smooth: 0,
    low: 8,
    high: 84,
  }),
  roll([90, 65, 30, 20, 39, 85], [3, 6, 2, 8, 4, 1], {
    bend: -37,
    smooth: 64,
    stretch: 200,
    high: 18,
    low: 91,
  }),
]

function program(name: string, bank: number, denominator: number, kind: number, chain = 0) {
  const patch: Patch = { bank, chain, numerator: 1, denominator, kind, digits: 0, copy: 0, seed: 739 }
  banks.forEach((b, i) => {
    for (const [key, v] of Object.entries(reels[i]!)) patch[b + key] = v
  })
  return { name, patch }
}

const presets = [
  program('Rubber stamp', 0, 3, 0),
  program('Taffy pull', 1, 3, 1),
  program('Ratchet', 2, 3, 2),
  program('Four spools', 0, 4, 0, 1),
]
const dial = (key: string, label: string, max: number, min = 0, hidden = true): Dial => ({
  key,
  label,
  min,
  max,
  step: 1,
  value: presets[0]!.patch[key]!,
  hidden,
})

export const trims = [
  ['stretch', 'Stretch', 400, 25],
  ['shift', 'Shift', 100, 0],
  ['bend', 'Bend', 100, -100],
  ['smooth', 'Smooth', 100, 0],
  ['low', 'Range start', 100, 0],
  ['high', 'Range end', 100, 0],
] as const

export const device: Module = {
  routable: banks.flatMap(b => trims.map(([key]) => b + key)),
  patterns: true,
  tone: ['numerator', 'denominator', 'kind'],
  id: 'longrapids',
  title: 'Rapids Stretch-O-Matic',
  kind: 'modulator',
  accent: '#ffbe62',
  help: 'Stretch colored steps over a locked loop. Each reel keeps its edits. Chain plays all four in order.',
  presets,
  dials: [
    dial('numerator', 'Numerator', 16, 1, false),
    {
      ...dial('denominator', 'Denominator', denominators.length - 1, 0, false),
      choices: denominators.map(String),
    },
    { ...dial('kind', 'Division', 2, 0, false), choices: ['Straight', 'Dotted', 'Triplet'] },
    dial('bank', 'Reel', 3),
    dial('chain', 'Chain', 1),
    dial('copy', 'Copy', 1),
    dial('digits', 'Digits', 1),
    dial('seed', 'Roll seed', 4294967295),
    ...banks.flatMap(b => [
      dial(b + 'count', b + ' steps', 16, 1),
      dial(b + 'lock', b + ' locked quarters', 256),
      ...trims.map(([key, name, max, min]) => dial(b + key, b + ' ' + name, max, min)),
      ...steps.flatMap(i => [
        dial(b + 'level' + i, b + ' level ' + (i + 1), 100),
        dial(b + 'width' + i, b + ' width ' + (i + 1), widths.length - 1),
      ]),
    ]),
  ],
  modulate: (p, tick) => play(p, tick).value,
}
