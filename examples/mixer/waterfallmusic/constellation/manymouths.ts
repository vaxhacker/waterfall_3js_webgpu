import type { Dial, Module, Patch } from '@waterfallmusic/sdk/constellation/types'

export const outputs = [0, 1, 2, 3] as const
export const locals = [4, 5, 6, 7] as const
const readers = [...outputs, ...locals]
const durations = [0.5, 1, 4 / 3, 2, 3, 4, 8, 16]
const divisions = ['1/32', '1/16', '1/8 T', '1/8', '1/8 dotted', '1/4', '1/2', '1 bar']
const wrap = (v: number, n: number) => ((v % n) + n) % n
const unit = (v: number) => Math.max(0, Math.min(1, v))
export const stepKey = (n: number) => 'step' + (n + 1)
export const quantize = (v: number, grid: number) => (grid ? Math.round(unit(v) * grid) / grid : unit(v))
export const stepValue = (p: Patch, n: number) => quantize(p[stepKey(n)]! / 1000, p.grid!)

const cells = Array.from({ length: 32 }, (_, i) => i)
const destinations = [
  { key: '', label: 'Unassigned' },
  ...cells.map(i => ({ key: stepKey(i), label: 'Step ' + (i + 1) })),
  ...outputs.flatMap(i =>
    ['Loop', 'Offset', 'From', 'To'].map(name => ({
      key: name.toLowerCase() + i,
      label: 'Output ' + (i + 1) + ' · ' + name,
    })),
  ),
]

export const localTargets = destinations.map(item => item.label)

export function assign(p: Patch, reader: number, destination: number): Patch {
  const edit: Patch = {}
  for (const i of locals) if (p['map' + i] === destination) edit['map' + i] = 0
  edit['map' + reader] = destination
  return edit
}

/** The offset is the first cell of a wrapping window. A zero loop follows the whole pattern. */
export function readerAt(p: Patch, step: number, i: number) {
  const count = p.steps!
  const length = Math.min(count, p['loop' + i]! || count)
  const start = p['offset' + i]! % count
  const position = wrap(step + p['phase' + i]!, length)
  const slot = (start + position) % count
  const from = p['from' + i]!
  const to = p['to' + i]!
  return { start, length, position, slot, value: (from + stepValue(p, slot) * (to - from)) / 100 }
}

/**
 * Read the written cells first, then apply the local bank to a temporary copy.
 * Even a reader targeting a cell it reads has a well-defined value on a seek.
 * The two endpoints of a glide each get their own local assignments.
 */
export function patternAt(p: Patch, step: number): Patch {
  let live = p
  for (const i of locals) {
    const target = destinations[p['map' + i]!]!
    if (!target.key) continue
    if (live === p) live = { ...p }
    const { value } = readerAt(p, step, i)
    const key = target.key
    if (key.startsWith('step')) live[key] = Math.round(value * 1000)
    else if (key.startsWith('loop')) live[key] = 1 + Math.round(value * (p.steps! - 1))
    else if (key.startsWith('offset')) live[key] = Math.round(value * (p.steps! - 1))
    else live[key] = Math.round(value * 100)
  }
  return live
}

export function clockAt(p: Patch, tick: number, barSteps = 16) {
  const duration = p.division === 7 ? barSteps : durations[p.division!]!
  const time = (Number.isFinite(tick) ? tick : 0) / duration
  const step = Math.floor(time)
  const glide = p.glide! / 100
  return { step, mix: glide > 0 ? unit(1 - (1 - (time - step)) / glide) : 0 }
}

export function reading(p: Patch, tick: number, i: number, barSteps = 16) {
  const { step, mix } = clockAt(p, tick, barSteps)
  const live = i < 4 ? patternAt(p, step) : p
  const head = readerAt(live, step, i)
  if (!mix) return head
  const next = readerAt(i < 4 ? patternAt(p, step + 1) : p, step + 1, i)
  return { ...head, value: head.value + (next.value - head.value) * mix }
}

export function modulate(
  p: Patch,
  tick: number,
  i: number,
  _samples?: Float32Array,
  _target?: number,
  _attack?: unknown,
  barSteps = 16,
) {
  return unit(reading(p, tick, i, barSteps).value)
}

export function jump(p: Patch, tick: number, i: number, position: number, barSteps = 16): Patch {
  const { step } = clockAt(p, tick, barSteps)
  const { length } = reading(p, tick, i, barSteps)
  return { ['phase' + i]: wrap(position - step, length) }
}

// The two seeds advance only on explicit edits and survive patch recall.
function roll(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function moveHeads(p: Patch, tick: number, chaos: boolean, barSteps = 16): Patch {
  const edit: Patch = {}
  const next = (p.shuffle! + 1) % 65536
  const random = roll(Math.imul(next, 2654435761))
  if (chaos) edit.shuffle = next
  // Reposition local sources first, as one of them may alter an output loop.
  for (const bank of [locals, outputs]) {
    const current = { ...p, ...edit }
    for (const i of bank) {
      const { length, position } = reading(current, tick, i, barSteps)
      const to = chaos ? position + 1 + Math.floor(random() * (length - 1)) : 0
      Object.assign(edit, jump(current, tick, i, to, barSteps))
    }
  }
  return edit
}

export type Edit = 'Double' | 'Earlier' | 'Later' | 'Random'

export function editSequence(p: Patch, action: Edit): Patch {
  const n = p.steps!
  const edit: Patch = {}
  if (action === 'Double') {
    if (n > 16) return edit
    edit.steps = n * 2
    for (let i = 0; i < n; i++) edit[stepKey(i + n)] = p[stepKey(i)]!
  } else if (action === 'Random') {
    edit.seed = (p.seed! + 1) % 65536
    const random = roll(Math.imul(edit.seed, 2654435761))
    for (let i = 0; i < n; i++) edit[stepKey(i)] = Math.round(random() * 1000)
  } else {
    const shift = action === 'Earlier' ? 1 : -1
    for (let i = 0; i < n; i++) edit[stepKey(i)] = p[stepKey(wrap(i + shift, n))]!
  }
  return edit
}

const written = [
  92, 12, 44, 30, 71, 38, 6, 58, 100, 32, 19, 74, 47, 16, 63, 28, 85, 44, 18, 50, 62, 86, 13, 36, 76, 24, 4,
  34, 62, 22, 52, 80,
]
const field = (key: string, label: string, max: number, value = 0, min = 0): Dial => ({
  key,
  label,
  min,
  max,
  step: 1,
  value,
  hidden: true,
})

const dials: Dial[] = [
  {
    key: 'division',
    label: 'Division',
    min: 0,
    max: durations.length - 1,
    step: 1,
    value: 1,
    choices: divisions,
  },
  { key: 'glide', label: 'Glide', min: 0, max: 100, step: 1, value: 38, unit: '%' },
  field('steps', 'Steps', 32, 16, 1),
  field('grid', 'Grid intervals', 32),
  field('reader', 'Reader', 7),
  field('cell', 'Selected step', 31),
  field('shuffle', 'Chaos seed', 65535),
  field('seed', 'Drawing seed', 65535),
  ...cells.map(i => field(stepKey(i), 'Step ' + (i + 1), 1000, written[i]! * 10)),
  ...readers.flatMap(i => {
    const label = (i < 4 ? 'Output ' : 'Local ') + ((i % 4) + 1) + ' '
    return [
      field('loop' + i, label + 'loop', 32, [0, 5, 7, 11, 3, 5, 9, 0][i]!),
      field('offset' + i, label + 'offset', 31, [0, 3, 8, 12, 5, 9, 2, 0][i]!),
      field('phase' + i, label + 'phase', 31),
      field('from' + i, label + 'from', 100, [5, 6, 84, 16, 0, 15, 90, 25][i]!),
      field('to' + i, label + 'to', 100, [96, 88, 9, 100, 100, 90, 10, 70][i]!),
    ]
  }),
  ...locals.map(i => field('map' + i, 'Local ' + (i - 3) + ' target', destinations.length - 1)),
]

const base: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))

function line(values: number[]): Patch {
  return Object.fromEntries(values.map((v, i) => [stepKey(i), v * 10]))
}

export const device: Module = {
  patterns: true,
  tone: ['division', 'glide'],
  id: 'manymouths',
  title: 'Many Mouths Diner',
  kind: 'modulator',
  accent: '#7af2d2',
  help: 'One drawing feeds four outputs. Four local readers can move the steps and output ranges.',
  dials,
  modulate,
  presets: [
    { name: 'Cherry fizz', patch: { ...base } },
    {
      name: 'Night shift',
      patch: {
        ...base,
        division: 5,
        steps: 32,
        glide: 100,
        loop1: 12,
        loop2: 15,
        loop3: 24,
        offset3: 19,
        ...line([
          0, 4, 13, 24, 37, 55, 72, 91, 100, 84, 53, 41, 32, 27, 34, 46, 65, 72, 89, 94, 97, 87, 65, 54, 45,
          26, 15, 8, 2, 15, 27, 19,
        ]),
      },
    },
    {
      name: 'Blue plate',
      patch: {
        ...base,
        division: 3,
        grid: 4,
        steps: 12,
        glide: 0,
        map4: 1,
        map5: destinations.findIndex(d => d.key === 'offset1'),
        loop3: 4,
        offset3: 2,
        ...line([100, 0, 25, 50, 0, 75, 25, 100, 50, 75, 0, 25]),
      },
    },
  ],
}
