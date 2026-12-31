import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

export const capacity = 64
const base = [100, 70, 0, 90, 0, 40, 100, 0, 90, 0, 70, 40, 0, 100, 55, 0]
const speeds = [0.25, 1 / 3, 0.5, 3 / 4, 1, 1.5, 2]
const indices = Array.from({ length: capacity }, (_, i) => i)
const clamp = (v: number, max: number) => Math.min(max, Math.max(0, Math.round(v)))

// Each column stores its height and the bend to its right. Zero holds the
// height, 7 is a straight ramp and 1–6 / 8–13 approach either end faster.
export function gate(level: number, bend = 0) {
  return clamp(level, 100) + 101 * clamp(bend, 13)
}

export function column(p: Patch, index: number) {
  const code = p['g' + index]!
  return { level: code % 101, bend: Math.floor(code / 101) }
}

export function phase(p: Patch, tick: number) {
  return Math.max(0, tick * speeds[p.rate!]!) % p.length!
}

export function height(p: Patch, index: number, fraction: number) {
  const { level, bend } = column(p, index)
  if (!bend) return level
  const end = column(p, (index + 1) % p.length!).level
  return level + (end - level) * fraction ** (2 ** ((bend - 7) / 3))
}

/** From and To are independent. Reversing them inverts the pattern. */
export function mapAt(p: Patch, tick: number) {
  const x = phase(p, tick)
  const value = height(p, Math.floor(x), x % 1) / 100
  const mapped = (p.from! + (p.to! - p.from!) * value) / 100
  const rest = p.target === 2 ? 0.5 : 1
  return rest + ((mapped - rest) * p.depth!) / 100
}

export function resize(p: Patch, count: number): Patch {
  const length = Math.max(1, clamp(count, capacity))
  const stored = Math.max(p.stored!, p.length!)
  const edit: Patch = {
    length,
    stored: Math.max(length, stored),
    cursor: Math.min(p.cursor!, length - 1),
    anchor: Math.min(p.anchor!, length - 1),
  }
  for (let i = stored; i < length; i++) edit['g' + i] = p['g' + (i % stored)]!
  return edit
}

export function selection(p: Patch) {
  const cursor = Math.min(p.cursor!, p.length! - 1)
  const anchor = Math.min(p.anchor!, p.length! - 1)
  return { first: Math.min(cursor, anchor), last: Math.max(cursor, anchor) }
}

export function copy(p: Patch): Patch {
  const { first, last } = selection(p)
  const clip: Patch = { copied: last - first + 1 }
  for (let i = 0; i <= last - first; i++) clip['c' + i] = p['g' + (first + i)]!
  return clip
}

export function paste(p: Patch): Patch {
  const { first } = selection(p)
  const size = Math.min(p.copied!, p.length! - first)
  if (!size) return {}
  const edit: Patch = { anchor: first, cursor: first + size - 1 }
  for (let i = 0; i < size; i++) edit['g' + (first + i)] = p['c' + i]!
  return edit
}

export function paint(p: Patch, from: number, start: number, to: number, end: number): Patch {
  const edit: Patch = { cursor: to, anchor: p.tool === 3 ? from : to }
  if (p.tool === 3) return edit
  if (p.tool === 1) {
    edit['g' + to] = gate(column(p, to).level, 1 + (end * 12) / 100)
    return edit
  }
  for (let i = Math.min(from, to); i <= Math.max(from, to); i++) {
    const y = from === to ? end : start + ((end - start) * (i - from)) / (to - from)
    const snapped = (Math.round((y * p.rows!) / 100) * 100) / p.rows!
    edit['g' + i] = p.tool === 2 ? gate(y, 7) : gate(snapped)
  }
  return edit
}

// Build the skeleton from weighted four-column masks. Ghost pickups and
// shorter, louder closing strokes decorate the same skeleton as density rises.
export function roll(p: Patch): Patch {
  const seed = (p.order! + 1) % 10000
  let state = seed + 13
  function draw() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const edit: Patch = { order: seed, stored: p.length!, cursor: 0, anchor: 0 }
  const density = p.complexity! / 100
  const masks = [1, 5, 9, 4, 2, 10, 3, 13, 11, 7]
  let mask = 0
  for (const i of indices) {
    const beat = i % 4
    if (!beat) {
      mask = masks[Math.floor(draw() * (3 + 7 * density))]!
      if (i % 16 === 0) mask |= 1
    }
    const accent = (beat ? 65 : 88) + draw() * 24
    const ghost = draw() < (density - 0.25) * 0.65 ? 14 + draw() * 21 : 0
    const left = Math.min(p.length! - i, 16 - (i % 16))
    const fill = density >= 0.7 && left <= Math.round((density - 0.6) * 10)
    const level = fill ? 100 - 17 * (left - 1) : mask & (1 << beat) ? accent : ghost
    edit['g' + i] = i < p.length! ? gate(level) : 0
  }
  return edit
}

const hidden = (key: string, label: string, min: number, max: number, value = 0): Dial => ({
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
    key: 'rate',
    label: 'Step rate',
    min: 0,
    max: 6,
    step: 1,
    value: 4,
    choices: ['1/4', '1/8 dotted', '1/8', '1/8 triplet', '1/16', '1/16 triplet', '1/32'],
  },
  { key: 'smooth', label: 'Smooth', min: 0, max: 80, step: 1, value: 5, unit: ' ms' },
  { key: 'depth', label: 'Depth', min: 0, max: 100, step: 1, value: 100, unit: '%' },
  {
    key: 'target',
    label: 'Target',
    min: 0,
    max: 2,
    step: 1,
    value: 0,
    choices: ['Stereo gate', 'Low-pass', 'Pan'],
  },
  { key: 'from', label: 'From', min: 0, max: 100, step: 1, value: 0, unit: '%' },
  { key: 'to', label: 'To', min: 0, max: 100, step: 1, value: 100, unit: '%' },
  hidden('order', 'Order', 0, 9999, 38),
  hidden('complexity', 'Complexity', 0, 100, 60),
  hidden('rows', 'Height rows', 1, 16, 8),
  hidden('length', 'Length', 1, capacity, base.length),
  hidden('stored', 'Stored length', 1, capacity, base.length),
  hidden('tool', 'Tool', 0, 3),
  hidden('expanded', 'Expanded editor', 0, 1),
  hidden('anchor', 'Selection start', 0, capacity - 1),
  hidden('cursor', 'Selection end', 0, capacity - 1),
  hidden('copied', 'Clipboard size', 0, capacity),
  ...indices.flatMap(i => [
    hidden('g' + i, 'Gate ' + (i + 1), 0, gate(100, 13), base[i] ?? 0),
    hidden('c' + i, 'Copy ' + (i + 1), 0, gate(100, 13)),
  ]),
]
const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
function program(name: string, order: number, values: number[], options: Patch) {
  const patch: Patch = { ...defaults, order, stored: values.length, length: values.length, ...options }
  for (const i of indices) patch['g' + i] = values[i] ?? 0
  return { name, patch }
}

const presets = [
  program('Blue plate', 38, base, {}),
  program('Short stack', 39, [100, 0, 60, 85, 0, 20, 0, 95, 0, 70, 45, 0], {
    rate: 5,
    smooth: 2,
    complexity: 78,
  }),
  program('Slow pour', 40, [gate(8, 10), gate(62, 3), 100, gate(90, 4), gate(26, 9), 100, 74, gate(82, 6)], {
    rate: 2,
    smooth: 25,
    target: 1,
    from: 12,
    to: 96,
    complexity: 27,
  }),
  program(
    'Counter seat',
    41,
    [gate(0, 4), gate(100, 8), gate(35, 9), gate(90, 7), gate(10, 7), gate(75, 10)],
    { rate: 1, smooth: 12, target: 2, from: 90, to: 10, complexity: 46 },
  ),
]

/** The host supplies swung steps with their own lengths. The curve of a step
 * fills that length. Coming in later, it goes on from the place it has reached.
 * No audio delay, local tempo or independently running modulation clock. */
export function chopHouse(ctx: BaseAudioContext, output: AudioNode): Processor {
  const input = ctx.createGain()
  const direct = ctx.createGain()
  const filtered = ctx.createGain()
  const lowpass = ctx.createBiquadFilter()
  const pan = ctx.createStereoPanner()
  direct.gain.value = filtered.gain.value = 0
  lowpass.type = 'lowpass'
  lowpass.Q.value = -4
  input.connect(direct).connect(pan)
  input.connect(lowpass).connect(filtered).connect(pan)
  pan.connect(output)
  const parameters = [direct.gain, filtered.gain, lowpass.frequency, pan.pan]
  const ceiling = Math.min(18000, ctx.sampleRate * 0.45)
  return {
    input,
    update() {}, // Sample the routed patch on the next pulse.
    pulse(p, { step, time, seconds, late = 0 }) {
      const began = time - late
      for (const param of parameters) param.cancelScheduledValues(time)
      let previous = -1
      // 24 samples divide evenly into straight and triplet boundaries.
      for (let n = 0; n < 24; n++) {
        // Skip the parts that are over, within a nanosecond.
        if (began + (seconds * (n + 1)) / 24 < time + 1e-9) continue
        const value = mapAt(p, step + n / 24)
        if (value === previous) continue
        const first = previous < 0
        previous = value
        const at = Math.max(time, began + (seconds * n) / 24)
        const set = (param: AudioParam, v: number) => {
          if (p.smooth) param.setTargetAtTime(v, at, p.smooth / 1000)
          else param.setValueAtTime(v, at)
        }
        if (first) {
          set(filtered.gain, p.target === 1 ? 1 : 0)
          if (p.target !== 2) set(pan.pan, 0)
          if (p.target !== 0) set(direct.gain, p.target === 2 ? 0.5 : 0)
        }
        if (p.target === 1) set(lowpass.frequency, 40 * (ceiling / 40) ** value)
        else if (p.target === 2) set(pan.pan, value * 2 - 1)
        else set(direct.gain, value)
      }
    },
    cancelPulses(from) {
      for (const parameter of parameters) parameter.cancelScheduledValues(from)
    },
    close() {
      for (const parameter of parameters) parameter.cancelScheduledValues(ctx.currentTime)
      for (const node of [input, direct, lowpass, filtered, pan]) node.disconnect()
    },
  }
}

export const device: Module = {
  patterns: true,
  tone: ['rate', 'smooth', 'depth'],
  id: 'chophouse',
  kind: 'effect',
  title: 'Chop House Special',
  accent: '#ffba78',
  help: 'A stereo rhythm gate with stepped cuts, curved swells and a fresh pattern on every roll.',
  dials,
  presets,
  create: chopHouse,
}
