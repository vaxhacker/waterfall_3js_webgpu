import { soundVersion } from '@waterfallmusic/sdk/devices/types'
import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import {
  breakCard,
  held,
  loopCard,
  preparedSample,
  sampleDial,
} from '@waterfallmusic/sdk/constellation/legowelt'

export const lanes = ['player', 'slice', 'stretchStep', 'pitchStep', 'gate', 'ratchet'] as const
export type Lane = (typeof lanes)[number]
type Pattern = Record<Lane, readonly number[]>
const capacity = 16
const limits: Record<Lane, [string, number, number]> = {
  player: ['Player', 0, 4],
  slice: ['Slice', 1, 16],
  stretchStep: ['Stretch', 25, 400],
  pitchStep: ['Pitch', -12, 12],
  gate: ['Gate', 0, 100],
  ratchet: ['Ratchet', 1, 4],
}

const opening: Pattern = {
  player: [1, 2, 3, 4, 1, 0, 2, 4],
  slice: [1, 3, 2, 5, 1, 4, 2],
  stretchStep: [100, 150, 50, 100],
  pitchStep: [0, 0, 7, 0, 0, -5, 0, 12],
  gate: [98, 68, 90, 78],
  ratchet: [1, 1, 1, 2, 1, 1, 1, 1],
}

function sequence(pattern: Pattern) {
  const patch: Patch = {}
  for (const lane of lanes) {
    const cells = pattern[lane]
    patch[lane + 'Length'] = cells.length
    for (let i = 0; i < capacity; i++) patch[lane + i] = cells[i % cells.length]!
  }
  return patch
}

const initial = sequence(opening)
const dials: Dial[] = [
  soundVersion,
  ...['A', 'B', 'C', 'D'].map((label, i) => sampleDial('card' + i, 'Loop ' + label, held(i))),
  { key: 'slices', label: 'Slices', min: 2, max: 16, step: 1, value: 8 },
  { key: 'rate', label: 'Step rate', min: 0, max: 2, step: 1, value: 0, choices: ['1/16', '1/8', '1/4'] },
  { key: 'order', label: 'Order', min: 0, max: 1, step: 1, value: 0, choices: ['Forward', 'Scatter'] },
  { key: 'stretch', label: 'Stretch', min: 25, max: 400, step: 1, value: 100, unit: '%' },
  { key: 'pitch', label: 'Pitch', min: -24, max: 24, step: 1, value: 0, unit: ' st' },
  { key: 'soften', label: 'Soften', min: 1, max: 30, step: 1, value: 4, unit: ' ms' },
  ...lanes.flatMap(lane => {
    const [name, min, max] = limits[lane]
    const key = lane + 'Length'
    return [
      { key, label: name + ' length', min: 1, max: capacity, step: 1, value: initial[key]!, hidden: true },
      ...Array.from({ length: capacity }, (_, i) => ({
        key: lane + i,
        label: name + ' ' + (i + 1),
        min,
        max,
        step: 1,
        value: initial[lane + i]!,
        hidden: true,
      })),
    ]
  }),
]

const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
const presets: Module['presets'] = [
  { name: 'Dockside shuffle', patch: defaults },
  {
    name: 'Three against five',
    patch: {
      ...defaults,
      slices: 5,
      rate: 1,
      card0: held(2),
      card1: held(4),
      card2: held(6),
      card3: held(7),
      ...sequence({
        player: [1, 2, 3],
        slice: [1, 2, 3, 4, 5],
        stretchStep: [75, 100, 150],
        pitchStep: [0, -7, 0],
        gate: [100, 60, 88, 40, 90],
        ratchet: [1, 2, 1, 1, 3],
      }),
    },
  },
  {
    name: 'Mooring bells',
    patch: {
      ...defaults,
      slices: 12,
      rate: 2,
      stretch: 260,
      pitch: -7,
      soften: 26,
      card0: held(7),
      card1: held(6),
      card3: held(5),
      ...sequence({
        player: [1, 4, 2, 3],
        slice: [1, 2, 1, 3, 1, 4],
        stretchStep: [100, 200, 80],
        pitchStep: [0, 7, 12, 0, 5],
        gate: [100, 94],
        ratchet: [1],
      }),
    },
  },
  {
    name: 'Spray off the bow',
    patch: {
      ...defaults,
      slices: 6,
      order: 1,
      stretch: 48,
      pitch: 5,
      soften: 2,
      ...sequence({
        player: [1, 2, 0, 4, 3, 1],
        slice: [1, 2, 4, 1, 3],
        stretchStep: [100, 60, 240],
        pitchStep: [0, -12, 7, -5],
        gate: [90, 50, 75],
        ratchet: [1, 2, 1, 4],
      }),
    },
  },
  // One-bar drum breaks in sixteen slices, one per sixteenth, so they follow
  // the song's tempo and keep their pitch.
  {
    name: 'Harbor break',
    patch: {
      ...defaults,
      slices: 16,
      soften: 2,
      card0: breakCard(9),
      card1: breakCard(12),
      card2: breakCard(4),
      card3: breakCard(14),
      ...sequence({
        player: [1],
        slice: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
        stretchStep: [100],
        pitchStep: [0],
        gate: [100],
        ratchet: [1],
      }),
    },
  },
  {
    name: 'Two crews one crane',
    patch: {
      ...defaults,
      slices: 16,
      soften: 2,
      card0: breakCard(0),
      card1: breakCard(3),
      card2: breakCard(11),
      card3: breakCard(7),
      ...sequence({
        player: [1, 1, 1, 1, 2, 2, 1, 1, 1, 1, 3, 3, 2, 2, 4, 4],
        slice: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 3, 4, 13, 14, 15, 16],
        stretchStep: [100],
        pitchStep: [0],
        gate: [100, 92],
        ratchet: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 3],
      }),
    },
  },
  {
    name: 'Cargo in the wrong hold',
    patch: {
      ...defaults,
      slices: 16,
      order: 1,
      soften: 3,
      card0: breakCard(10),
      card1: breakCard(6),
      card2: breakCard(8),
      card3: breakCard(15),
      ...sequence({
        player: [1, 1, 2, 1, 3, 1, 4, 2],
        slice: [1, 5, 9, 13, 3, 7, 11, 15],
        stretchStep: [100, 100, 60],
        pitchStep: [0, 0, 0, -5, 0, 0, 0, 7],
        gate: [100, 80, 100, 55],
        ratchet: [1, 1, 1, 2, 1, 1, 1, 4],
      }),
    },
  },
  // Repeating sequences, cut the same way.
  {
    name: 'Arcade on the pier',
    patch: {
      ...defaults,
      slices: 16,
      card0: loopCard(0),
      card1: loopCard(3),
      card2: loopCard(9),
      card3: loopCard(10),
      ...sequence({
        player: [1],
        slice: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
        stretchStep: [100],
        pitchStep: [0],
        gate: [100],
        ratchet: [1],
      }),
    },
  },
  {
    name: 'Radio from the next boat',
    patch: {
      ...defaults,
      slices: 16,
      card0: loopCard(2),
      card1: loopCard(5),
      card2: loopCard(4),
      card3: loopCard(11),
      ...sequence({
        player: [1, 1, 1, 1, 2, 2, 1, 1, 3, 3, 1, 1, 4, 4, 2, 2],
        slice: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
        stretchStep: [100],
        pitchStep: [0, 0, 0, 0, 0, 0, 0, 12],
        gate: [100, 74],
        ratchet: [1, 1, 1, 1, 1, 1, 1, 2],
      }),
    },
  },
]

/** Address each row from the same host tick. The display, a seek and a fresh
 * offline render can all recover the same draw without consuming an RNG. */
export function indexAt(p: Patch, lane: Lane, tick: number) {
  const length = p[lane + 'Length']!
  const step = Math.floor(Math.max(0, tick) / 2 ** p.rate!)
  if (!step || !p.order) return step % length
  let n = step ^ Math.imul(1 + lanes.indexOf(lane), 0x9e3779b9)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) % length
}

export function selection(p: Patch, tick: number) {
  const read = (lane: Lane) => p[lane + indexAt(p, lane, tick)]!
  return {
    player: read('player'),
    slice: 1 + ((read('slice') - 1) % p.slices!),
    stretch: (p.stretch! * read('stretchStep')) / 100,
    pitch: p.pitch! + read('pitchStep'),
    gate: read('gate'),
    ratchet: read('ratchet'),
  }
}

/** Find a matching phase near an absolute position in this slice only.
 * Search coarsely over the overlap, then refine within one coarse stride. */
function align(signal: Float32Array, tail: number, target: number, hop: number, radius: number) {
  if (tail === target) return target
  const limit = signal.length - 2 * hop
  const stride = Math.max(1, Math.floor(hop / 32))
  const left = Math.max(0, target - radius)
  const right = Math.min(limit, target + radius)
  let best = target,
    score = -Infinity
  function compare(start: number) {
    let cross = 0,
      energy = 0
    for (let j = 0; j < hop; j += stride) {
      const a = signal[tail + j]!
      const b = signal[start + j]!
      cross += 2 * a * b
      energy += a * a + b * b
    }
    const value = cross / (energy + 1e-12) - (0.04 * Math.abs(start - target)) / radius
    if (value > score) {
      best = start
      score = value
    }
  }
  compare(target)
  const coarse = Math.max(1, Math.ceil(radius / 32))
  for (let start = left; start <= right; start += coarse) compare(start)
  const center = best
  for (let i = Math.max(left, center - coarse + 1); i <= Math.min(right, center + coarse - 1); i++) compare(i)
  return best
}

/** One cycle spans the entire chosen slice. Read samples at native speed
 * within each grain. Only the position of the next grain follows stretch.
 * Crossfading also joins the end to the start on faster repeating scans. */
export function stretchSlice(out: Float32Array, signal: Float32Array, cycle: number, rate: number) {
  const n = signal.length
  if (!n || !(cycle > 0)) return
  if (cycle === n && out.length <= n) {
    out.set(signal.subarray(0, out.length))
    return
  }
  const hop = Math.floor(Math.min(n / 4, out.length / 4, Math.max(8, cycle / 4), rate * 0.012))
  if (!hop) {
    for (let i = 0; i < out.length; i++) out[i] = signal[i % n]!
    return
  }
  const radius = Math.max(1, Math.min(hop, Math.round(rate * 0.006)))
  let tail = 0
  for (let at = 0; at < out.length; at += hop) {
    const target = Math.min(n - hop * 2, Math.floor(((at % cycle) / cycle) * n))
    const start = at ? align(signal, tail, target, hop, radius) : 0
    const count = Math.min(hop, out.length - at)
    for (let j = 0; j < count; j++) {
      const a = signal[tail + j]!
      const t = j / hop
      out[at + j] = a + (signal[start + j]! - a) * t * t * (3 - 2 * t)
    }
    tail = start + hop
  }
}

function create(context: BaseAudioContext, output: AudioNode): Processor {
  const active = new Set<AudioBufferSourceNode>()
  const recent = new Map<string, AudioBuffer>()
  let closed = false
  let down = -1,
    downTime = 0
  /** A sixteenth without swing, in seconds. */
  let straight = 0

  function render(p: Patch, cut: ReturnType<typeof selection>, span: number, speed: number) {
    const card = p['card' + (cut.player - 1)]!
    const { signal, rate } = preparedSample(card)
    const start = Math.floor(((cut.slice - 1) * signal.length) / p.slices!)
    const end = Math.floor((cut.slice * signal.length) / p.slices!)
    // Compensate for the source node's transposition before the stretch pass.
    // The player traverses the same slice in the same host time at any pitch.
    const frames = span * rate * speed
    const length = Math.max(3, Math.round((frames * cut.gate) / 100))
    const cycle = Math.max(1, Math.round((frames * cut.stretch) / 100))
    const edge = Math.min((length - 1) / 2, (rate * speed * p.soften!) / 1000)
    const key = [card, start, end, length, cycle, edge].join('/')
    const previous = recent.get(key)
    if (previous) return previous
    const buffer = context.createBuffer(1, length, rate)
    const data = buffer.getChannelData(0)
    stretchSlice(data, signal.subarray(start, end), cycle, rate)
    for (let i = 0; i < length; i++) {
      const gain = Math.min(1, i / edge, (length - i - 1) / edge)
      data[i] = data[i]! * 0.55 * gain
    }
    if (recent.size >= 12) recent.delete(recent.keys().next().value!)
    recent.set(key, buffer)
    return buffer
  }

  return {
    update(_patch, _root, tempo) {
      // Every attack samples the current routed patch.
      straight = 15 / tempo
    },
    pulse(p, { step, time, seconds, root }) {
      if (closed || !(seconds > 0) || !(root > 0) || !Number.isFinite(seconds + time + root)) return
      const period = 2 ** p.rate!
      if (step % period) return
      // The song gives every step its swung length, and swing only moves the odd
      // ones. Longer steps last a straight number of sixteenths. Songs from
      // before soundVersion measured both by the swung length.
      const sixteenth = p.soundVersion && straight ? straight : seconds
      let span = period > 1 ? sixteenth * period : seconds
      // The host has already swung the odd attack. Shorten the remaining
      // ratchets so they never spill past the next straight downbeat.
      if (step % 2 === 0) {
        down = step
        downTime = time
      } else if (down === step - 1 && time > downTime && time < downTime + sixteenth * 2) {
        span = Math.min(span, sixteenth * 2 - (time - downTime))
      }
      const cut = selection(p, step)
      if (!cut.player || !cut.gate || !(span > 0)) return
      const speed = (root / 110) * 2 ** (cut.pitch / 12)
      const interval = span / cut.ratchet
      const buffer = render(p, cut, interval, speed)
      for (let i = 0; i < cut.ratchet; i++) {
        const when = time + i * interval
        if (when + interval <= context.currentTime) continue
        const voice = context.createBufferSource()
        voice.buffer = buffer
        voice.playbackRate.value = speed
        voice.connect(output)
        active.add(voice)
        voice.onended = () => {
          voice.disconnect()
          active.delete(voice)
        }
        voice.start(Math.max(context.currentTime, when))
      }
    },
    close() {
      closed = true
      for (const voice of active) {
        voice.onended = null
        voice.stop()
        voice.disconnect()
      }
      active.clear()
      recent.clear()
    },
  }
}

export const device: Module = {
  id: 'chopmarina',
  title: 'Chop Suey Marina',
  accent: '#76e6c7',
  kind: 'instrument',
  patterns: false,
  help: 'Player and Slice run on separate loops. Stretch fits a slice to one hit at 100%. Shorter scans repeat. Pitch transposes each cut independently.',
  dials,
  presets,
  create,
}
