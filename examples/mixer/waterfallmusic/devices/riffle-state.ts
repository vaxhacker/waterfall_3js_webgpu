import type { Dial, Patch } from '@waterfallmusic/sdk/devices/types'

export const lanes = [
  'left',
  'right',
  'leftDir',
  'rightDir',
  'stutter',
  'gate',
  'pitch',
  'shift',
  'pan',
  'amp',
] as const
export type Lane = (typeof lanes)[number]
export const laneNames: Record<Lane, string> = {
  left: 'Left order',
  right: 'Right order',
  leftDir: 'Left direction',
  rightDir: 'Right direction',
  stutter: 'Stutter',
  gate: 'Gate',
  pitch: 'Pitch',
  shift: 'Shift',
  pan: 'Pan',
  amp: 'Amp',
}
export const diceModes = ['Reverse', 'Invert', 'Permute', 'Neighbor', 'Random', 'Left', 'Up', 'Down', 'Right']

const defaultSteps = 8
const columns = 32
const slots = 10
const seeds = 1024
const order = (lane: Lane) => lane === 'left' || lane === 'right'
const partner: Partial<Record<Lane, Lane>> = {
  left: 'right',
  right: 'left',
  leftDir: 'rightDir',
  rightDir: 'leftDir',
}

export function laneRange(lane: Lane, steps: number) {
  if (order(lane)) return { min: 1, max: steps, step: 1 }
  if (lane === 'leftDir' || lane === 'rightDir') return { min: 0, max: 2, step: 1 }
  if (lane === 'stutter') return { min: 1, max: 32, step: 1 }
  if (lane === 'pitch') return { min: -24, max: 24, step: 1 }
  if (lane === 'shift') return { min: -1000, max: 1000, step: 10 }
  return { min: lane === 'pan' ? -100 : 0, max: 100, step: 1 }
}

function neutral(lane: Lane, column: number) {
  if (order(lane)) return column + 1
  if (lane === 'gate' || lane === 'amp') return 100
  return lane === 'stutter' ? 1 : 0
}

const dial = (key: string, label: string, min: number, max: number, value: number): Dial => ({
  key,
  label,
  min,
  max,
  step: 1,
  value,
  advanced: true,
})
const choice = (key: string, label: string, choices: string[], value = 0): Dial => ({
  ...dial(key, label, 0, choices.length - 1, value),
  choices,
})
const toggle = (key: string, label: string, value: number) => choice(key, label, ['Off', 'On'], value)

const controls = [
  dial('steps', 'Steps', 2, columns, defaultSteps),
  toggle('link', 'Link channels', 1),
  dial('freeze', 'Hold step', 0, columns, 0),
  toggle('freezeFx', 'Hold effects', 0),
  { ...dial('smooth', 'Smooth', 0, 100, 5), unit: '%' },
  { ...dial('wet', 'Wet', 0, 100, 100), unit: '%' },
  { ...dial('gain', 'Gain', -24, 12, 0), unit: 'dB' },
  choice('tail', 'Repeat from', ['Attack', 'Tail'], 1),
  choice('division', 'Length', ['One bar', 'Half bar', 'Quarter bar']),
  choice('dice', 'Dice', diceModes, 2),
  { ...dial('seed', 'Draw', 0, seeds - 1, 0), hidden: true },
  ...lanes.filter(lane => !partner[lane]).map(lane => toggle(`${lane}On`, laneNames[lane], 1)),
]

// A numeric song patch holds all 32 columns, even while a shorter pattern plays.
// Store adjacent cells in base (number of rows), using only exact integers.
function makeRow(lane: Lane) {
  const { min, max, step } = laneRange(lane, columns)
  const base = (max - min) / step + 1
  let width = 1
  while (Number.isSafeInteger(base ** (width + 1))) width++
  const words: Dial[] = []
  for (let start = 0; start < columns; start += width) {
    const end = Math.min(start + width, columns)
    let value = 0
    for (let i = end - 1; i >= start; i--) value = value * base + (neutral(lane, i) - min) / step
    const label = `${laneNames[lane]} ${start + 1}–${end}`
    words.push({ ...dial(lane + start, label, 0, base ** (end - start) - 1, value), hidden: true })
  }
  return { base, width, words, min, step }
}

const rows = Object.fromEntries(lanes.map(lane => [lane, makeRow(lane)])) as Record<
  Lane,
  ReturnType<typeof makeRow>
>
const grid = lanes.flatMap(lane => rows[lane].words)

// A slot adds just one mixed-radix word for its scalar settings.
// The lane being viewed and the copy address stay with the editor.
const headerSize = controls.reduce((size, d) => size * (d.max - d.min + 1), 1)
if (!Number.isSafeInteger(headerSize)) throw RangeError('Pattern settings exceed one word')
const savedKey = (slot: number, index: number) => `s${slot}w${index}`
export const riffleDials: Dial[] = [
  choice(
    'lane',
    'Lane',
    lanes.map(lane => laneNames[lane]),
  ),
  dial('slot', 'Pattern', 1, slots, 1),
  { ...dial('copyFrom', 'Copied pattern', 0, slots, 0), hidden: true },
  ...controls,
  ...grid,
  ...Array.from({ length: slots }, (_, i) =>
    [{ label: 'Settings', max: headerSize - 1 }, ...grid].map(({ label, max }, j) => ({
      ...dial(savedKey(i + 1, j), `Pattern ${i + 1} ${label}`, -1, max, -1),
      hidden: true,
    })),
  ).flat(),
]

function unpack(p: Patch, lane: Lane) {
  const { words, base, width, min, step } = rows[lane]
  const values: number[] = []
  for (const field of words) {
    let n = p[field.key] ?? field.value
    for (let i = 0; i < width && values.length < columns; i++) {
      const digit = n % base
      values.push(min + step * digit)
      n = (n - digit) / base
    }
  }
  return values
}

function linkedLane(p: Patch, lane: Lane): Lane {
  if (p.link === 0) return lane
  if (lane === 'right') return 'left'
  return lane === 'rightDir' ? 'leftDir' : lane
}

export function readLane(p: Patch, lane: Lane): number[] {
  const steps = p.steps ?? defaultSteps
  const values = unpack(p, linkedLane(p, lane)).slice(0, steps)
  // Fold source indices into the shorter cycle without rewriting the stored row.
  return order(lane) ? values.map(value => 1 + ((value - 1) % steps)) : values
}

function write(p: Patch, lane: Lane, values: number[]): Patch {
  const { words, base, width, min, step } = rows[lane]
  const result: Patch = {}
  const pair = partner[lane]
  words.forEach((field, i) => {
    const cells = values.slice(i * width, (i + 1) * width)
    const packed = cells.reduceRight((n, value) => n * base + (value - min) / step, 0)
    result[field.key] = packed
    if ((p.link ?? 1) && pair) result[pair + i * width] = packed
  })
  return result
}

// Short grids fold the displayed slices. Leave holes for untouched cells
// so editLane keeps their full source indices when packing the row again.
export function editedCells(before: readonly number[], after: readonly number[]) {
  const edits: number[] = []
  after.forEach((value, i) => {
    if (value !== before[i]) edits[i] = value
  })
  return edits
}

export function editLane(p: Patch, lane: Lane, values: number[]): Patch {
  const steps = p.steps ?? defaultSteps
  const { min, max, step } = laneRange(lane, steps)
  const row = unpack(p, linkedLane(p, lane))
  values.slice(0, steps).forEach((value, i) => {
    if (Number.isFinite(value)) row[i] = Math.min(max, Math.max(min, Math.round(value / step) * step))
  })
  return write(p, lane, row)
}

export function resetLane(p: Patch, lane: Lane): Patch {
  return write(
    p,
    lane,
    Array.from({ length: columns }, (_, i) => neutral(lane, i)),
  )
}

export function setLink(p: Patch, on: boolean): Patch {
  if (!on && p.link === 0) return {}
  // Linked edits always start from the left, including any hidden columns.
  return {
    link: Number(on),
    ...write({ link: 0 }, 'right', unpack(p, 'left')),
    ...write({ link: 0 }, 'rightDir', unpack(p, 'leftDir')),
  }
}

export function rollLane(p: Patch, lane: Lane, mode: number): Patch {
  const values = readLane(p, lane)
  const { min, max, step } = laneRange(lane, values.length)
  const seed = ((p.seed ?? 0) + 1) % seeds
  let state = Math.imul(seed, 0x9e3779b1)
  function draw(count: number) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor((state / 4294967296) * count)
  }
  const random = () => min + step * draw((max - min) / step + 1)
  let next = values
  switch (diceModes[mode]) {
    case 'Reverse':
      next = values.reverse()
      break
    case 'Invert':
      next = values.map(v => min + max - v)
      break
    case 'Permute':
      next = []
      while (values.length) next.unshift(...values.splice(draw(values.length), 1))
      break
    case 'Neighbor': {
      let at = random()
      next = values.map((_, i) => {
        if (i) at = Math.min(max, Math.max(min, at + step * (draw(5) - 2)))
        return at
      })
      break
    }
    case 'Random':
      next = values.map(random)
      break
    case 'Left':
      next = values.slice(1).concat(values.slice(0, 1))
      break
    case 'Up':
      next = values.map(v => (v === max ? min : v + step))
      break
    case 'Down':
      next = values.map(v => (v === min ? max : v - step))
      break
    case 'Right':
      next = values.slice(-1).concat(values.slice(0, -1))
      break
    default:
      return {}
  }
  return { ...editLane(p, lane, next), seed }
}

export function resetPattern(_p: Patch): Patch {
  return Object.fromEntries([...controls, ...grid].map(d => [d.key, d.value]))
}

function save(p: Patch, slot: number): Patch {
  const header = controls.reduceRight((n, d) => n * (d.max - d.min + 1) + ((p[d.key] ?? d.value) - d.min), 0)
  const out: Patch = { [savedKey(slot, 0)]: header }
  grid.forEach((d, i) => {
    out[savedKey(slot, i + 1)] = p[d.key] ?? d.value
  })
  return out
}

function recall(p: Patch, slot: number): Patch {
  let n = p[savedKey(slot, 0)] ?? -1
  if (n < 0) return resetPattern(p)
  const out: Patch = {}
  for (const d of controls) {
    const digit = n % (d.max - d.min + 1)
    out[d.key] = d.min + digit
    n = (n - digit) / (d.max - d.min + 1)
  }
  grid.forEach((d, i) => {
    const word = p[savedKey(slot, i + 1)] ?? -1
    out[d.key] = word < 0 ? d.value : word
  })
  return out
}

// Only changing pattern stores the working edit. Reloading a song or clicking
// its already selected pattern must leave the current grid alone.
export function switchSlot(p: Patch, slot: number): Patch {
  const from = p.slot ?? 1
  if (slot === from || !Number.isInteger(slot) || slot < 1 || slot > slots) return {}
  return { ...save(p, from), ...recall(p, slot), slot }
}

export function pasteSlot(p: Patch): Patch {
  const source = p.copyFrom
  if (!source || source === (p.slot ?? 1)) return {}
  const copy = recall(p, source)
  return { ...copy, ...save(copy, p.slot ?? 1) }
}
