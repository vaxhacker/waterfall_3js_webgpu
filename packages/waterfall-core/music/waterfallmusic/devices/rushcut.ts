import { choiceMenu } from '@waterfallmusic/sdk/choice'
import { noteLimit } from '@waterfallmusic/sdk/devices/types'
import { recording, readTake } from '@waterfallmusic/sdk/devices/tape'
import { halfBand, halfBandWeights, upperHalfBand } from '@waterfallmusic/sdk/guitar/half-band'
import type {
  AudioFrame,
  Device,
  Dial,
  Face,
  Hit,
  Patch,
  Score,
  Source,
} from '@waterfallmusic/sdk/devices/types'

const tracks = ['Kick', 'Snare', 'Hats', 'Rim']
const colors = ['#ffb056', '#ff7698', '#79f4fe', '#bcf887']
const keys = [36, 38, 42, 37]
const letters = ['kick', 'snare', 'hat', 'rim']
const divisions = [1, 2, 4, 8, 16, 32]
const intervals = [2, 1, 2 / 3, 0.5, 1 / 3, 0.25, 0.125]
const scales = ['×1', '×10']
const shapes = ['Log', 'Linear', 'Exp']
const levels = ['Rest', 'Ghost', 'Hit', 'Accent']
const laneKey = (index: number, field: string) => letters[index]! + field
const digits = (value: number) => String(value).padStart(2, '0')
const stepKey = (index: number, step: number) => laneKey(index, 'Step' + digits(step + 1))
const dial = (key: string, label: string, value: number, min: number, max: number, unit = ''): Dial => ({
  key,
  label,
  value,
  min,
  max,
  unit,
  step: 1,
  advanced: true,
})
const choice = (key: string, label: string, value: number, choices: string[]): Dial => ({
  ...dial(key, label, value, 0, choices.length - 1),
  choices,
})

function kit(rows: string[]): Patch {
  const out: Patch = {}
  rows.forEach((row, lane) => {
    ;[...row].forEach((n, i) => {
      out[stepKey(lane, i)] = Number(n)
    })
  })
  return out
}
const pattern = kit(['3000002000300020', '0000300101003001', '2021202120202021', '0001000000020100'])

function engine(lane: number) {
  const label = tracks[lane] + ' '
  const k = (field: string) => laneKey(lane, field)
  const param = (field: string, word: string, value: number, min: number, max: number, unit = '') =>
    dial(k(field), label + word, value, min, max, unit)
  const mode = (field: string, word: string, value: number, names: string[]) =>
    choice(k(field), label + word, value, names)
  const at = (...values: number[]) => values[lane]!
  return [
    mode('Play', 'clock', 0, ['Steps', 'Divide', 'Both', 'Mask', 'Mute']),
    mode('B', 'route B', at(0, 1, 3, 2), tracks),
    mode('Source', 'source', 0, ['Kit', 'Pad', 'Synth']),
    param('Pad', 'pad slot', lane + 1, 1, 16),
    param('Pitch', 'pitch / rate', at(-3, 16, 34, 27), -36, 48, 'st'),
    param('Wave', 'wave / fold', at(8, 23, 72, 35), 0, 100, '%'),
    param('PitchFall', 'pitch decay', at(48, 29, 17, 13), 1, 800, 'ms'),
    param('PitchEnv', 'pitch depth', at(33, 16, -4, 10), -48, 48, 'st'),
    mode('PitchShape', 'pitch curve', 2, shapes),
    param('Body', 'body decay', at(340, 147, 50, 74), 1, 1600, 'ms'),
    mode('BodyShape', 'body curve', 2, shapes),
    mode('Mode', 'FM mode', at(0, 1, 2, 2), ['Exp', 'Linear', 'Through zero']),
    param('Ratio', 'FM ratio', at(132, 222, 579, 346), 10, 1000, '%'),
    param('Depth', 'FM depth', at(9, 49, 75, 84), 0, 100, '%'),
    mode('Noise', 'noise', at(1, 1, 0, 0), ['LFSR', 'White', 'Pad']),
    param('Tail', 'noise decay', at(27, 228, 113, 69), 1, 1600, 'ms'),
    mode('TailShape', 'noise curve', 2, shapes),
    param('Color', 'color / rate', at(63, 90, 92, 61), 0, 100, '%'),
    mode('Filter', 'filter', at(0, 2, 1, 2), ['Low pass', 'High pass', 'Band pass']),
    param('Cut', 'cutoff', at(1080, 2450, 5650, 1610), 40, 18000, 'Hz'),
    param('Res', 'resonance', at(22, 35, 26, 54), 0, 100, '%'),
    param('Sweep', 'filter depth', at(21, -8, 8, 16), -48, 48, 'st'),
    param('Mix', 'noise blend', at(12, 72, 92, 36), 0, 100, '%'),
    param('Out', 'level', at(96, 90, 47, 54), 0, 100, '%'),
    mode('Boost', 'scale', 0, ['×1', '×2']),
    param('Pan', 'pan', at(0, -7, 32, -42), -100, 100, '%'),
    mode('Tap', 'monitor', 0, ['Mix', 'Raw body', 'Raw noise']),
    ...Array.from({ length: 16 }, (_, i) =>
      choice(stepKey(lane, i), label + digits(i + 1), pattern[stepKey(lane, i)]!, levels),
    ),
  ]
}

const buses = ['Kick', 'Snare', 'Hats', 'Rim', 'Flip', 'Latch']
const dials: Dial[] = [
  choice('gate', 'Train', 1, ['Kill', 'Gate']),
  dial('cue', 'Launch step', 1, 1, 24),
  choice('phase', 'First pulse', 1, ['Restart', 'Carry']),
  dial('start', 'Start cell', 1, 1, 16),
  choice('space', 'Spacing', 1, ['1/8', '1/16', '1/16 T', '1/32', '1/32 T', '1/64', '1/128']),
  choice('stretch', 'Spacing scale', 0, scales),
  dial('repeats', 'Repeats', 5, 0, 16),
  choice('multiply', 'Repeat scale', 0, scales),
  choice('link', 'Last pulse', 1, ['Open', 'Reply', 'Restart train', 'One shot']),
  choice('reply', 'Reply drum', 1, tracks),
  dial('delay', 'Gate delay', 66, 0, 1000, 'ms'),
  choice('delayScale', 'Delay scale', 0, scales),
  dial('width', 'Gate width', 75, 1, 1000, 'ms'),
  choice('widthScale', 'Width scale', 0, scales),
  choice('direction', 'Count', 0, ['Down', 'Up']),
  choice('reset', 'Dividers', 0, ['Free', 'Reset on first']),
  choice('output', 'Divider out', 0, ['Trig', 'Gate']),
  dial('prob', 'Route B', 29, 0, 100, '%'),
  choice('hold', 'Router', 0, ['Gate', 'Hold']),
  choice('listen', 'Pick up', 0, ['Triggers', 'Gates']),
  choice('data', 'Latch data', 0, ['Route B', 'Flip', 'Low', 'High', 'MIDI gate']),
  dial('latchDepth', 'Latch pitch', -2, -24, 24, 'st'),
  dial('flipDepth', 'Flip accent', 5, -60, 60),
  dial('rush', 'Flurries', 37, 0, 100, '%'),
  dial('cuts', 'Max cuts', 5, 1, 8),
  dial('drop', 'Cut pitch', -5, -24, 24, 'st'),
  dial('seed', 'Take', 348, 1, 9999),
  choice('page', 'Editor', 0, ['Steps', 'Patch bay', 'Drums']),
  choice('focus', 'Drum editor', 0, tracks),
  ...divisions.flatMap((d, i) => [
    dial('div' + i, buses[i] + ' division', d, 1, 32),
    dial('mod' + i, buses[i] + ' latch shift', 0, -31, 31),
  ]),
  ...tracks.flatMap((_, i) => engine(i)),
]
const controls = new Map(dials.map(d => [d.key, d]))

// Address each choice by pulse number so edits on one row never reseed the other rows.
function draw(seed: number, pulse: number, stream: number) {
  let n = Math.imul(seed, 179424673) ^ Math.imul(pulse + 1, 0x45d9f3b) ^ Math.imul(stream + 1, 0x9e3779b1)
  n = Math.imul(n ^ (n >>> 16), 0x21f0aaad)
  n = Math.imul(n ^ (n >>> 15), 0x735a2d97)
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296
}
const clamp = (n: number, lo: number, hi: number) => Math.min(Math.max(n, lo), hi)
const scale = (n: number) => (n ? 10 : 1)
const roundTime = (n: number) => Math.round(n * 1e9) / 1e9

interface Pulse {
  at: number
  first: boolean
  burst: boolean
  last: boolean
  duration: number
  step: number
  edges: boolean[]
  values: number[]
  flip: boolean
  latch: boolean
  route: number
  gateEdge: boolean
  gateEnd: number
}
interface Reply {
  at: number
  width: number
  trigger: number
}

// Keep both ends of the pass when thinning a dense row or drawing the clock.
function spread<T>(items: T[], limit: number) {
  if (items.length <= limit) return items
  const stride = (items.length - 1) / Math.max(1, limit - 1)
  return Array.from({ length: limit }, (_, i) => items[Math.round(i * stride)]!)
}

const chronological = (a: Hit, b: Hit) => a.at - b.at || b.velocity - a.velocity
function allocate(hits: Hit[]) {
  const limit = 512
  if (hits.length <= limit) return hits
  const main = hits.filter(h => h.articulation !== 'cut')
  if (main.length <= limit) {
    const rolls = hits.filter(h => h.articulation === 'cut')
    return main.concat(spread(rolls, limit - main.length)).sort(chronological)
  }
  // Fill sparse rows first, then divide the remaining slots evenly among
  // busier drums. This keeps a rare rim or snare from vanishing in a roll.
  const rows = tracks.map((_, i) => main.filter(h => h.lane === i)).sort((a, b) => a.length - b.length)
  const kept: Hit[] = []
  for (const [i, row] of rows.entries()) {
    const share = Math.floor((limit - kept.length) / (rows.length - i))
    kept.push(...spread(row, share))
  }
  return kept.sort(chronological)
}

// Timing stays in sixteenths until audio rendering. Only the one-shot gate
// circuits have a time constant in milliseconds.
export function plan(p: Patch, score: Score) {
  const pulses: Pulse[] = []
  const replies: Reply[] = []
  const notes: Hit[] = []
  const { length } = score
  const ms = score.tempo / 15000
  const space = intervals[p.space!]! * scale(p.stretch!)
  const delay = p.delay! * scale(p.delayScale!) * ms
  const width = (p.widthScale ? 1 + (p.width! - 1) * (9999 / 999) : p.width!) * ms
  const repeat = p.repeats! * scale(p.multiply!)
  const cue = (p.cue! - 1) % length
  let at = cue,
    delayed = 0
  let step = p.start! - 1,
    pos = 0,
    count = 0,
    latch = false,
    flip = false
  let held: Pulse | undefined
  const seed = p.seed!
  // A feedback restart advances by at least one millisecond. Run the
  // dividers for the entire loop before imposing the host note budget.
  const clockLimit = Math.ceil((length - cue) / ms)
  while (p.gate && ms > 0 && at < length && pulses.length < clockLimit) {
    const index = pulses.length
    const first = pos === 0,
      last = pos === repeat
    if (first && !p.phase) step = p.start! - 1
    if (first && p.reset) {
      count = 0
      flip = false
      latch = false
    }
    // A latched value affects the *next* divider clock, including its own divisor.
    const values = divisions.map((_, i) => clamp(p['div' + i]! + (latch ? p['mod' + i]! : 0), 1, 32))
    const edges = values.map(d => (count + p.direction!) % d === 0)
    const route = Number(draw(seed, index, 0) < p.prob! / 100)
    if (edges[4]) flip = !flip
    if (edges[5]) {
      latch =
        p.data === 0
          ? !!route
          : p.data === 1
            ? flip
            : p.data === 2
              ? false
              : p.data === 3
                ? true
                : score.notes.some(h => h.at <= at && h.at + h.length > at) ||
                  !!score.held?.some(h => h.at + h.length > at)
    }
    const gateEdge = !p.hold || route !== held?.route
    if (gateEdge && held) held.gateEnd = at
    const pulse = {
      at,
      step,
      first,
      last,
      burst: !first,
      duration: ms,
      edges,
      values,
      flip,
      latch,
      route,
      gateEdge,
      gateEnd: p.hold ? length : at + ms,
    }
    if (p.hold && gateEdge) held = pulse
    pulses.push(pulse)
    if (last && (p.link === 1 || p.link === 2))
      replies.push({ at: roundTime(at + delay), width, trigger: ms })
    count++
    step = (step + 1) % 16
    pos = last ? 0 : pos + 1
    if (last && p.link === 3) break
    if (last && p.link === 2) delayed++
    at = roundTime(cue + (pulses.length - delayed) * space + delayed * Math.max(delay, ms))
  }
  // Alternate routes can converge on the same voice. Coalesce simultaneous
  // attacks and reserve the main hits before adding ornamental rolls.
  const extras: Hit[] = []
  const add = (
    list: Hit[],
    lane: number,
    time: number,
    duration: number,
    velocity: number,
    pitch: number,
    articulation: string,
  ) => {
    const onset = roundTime(time)
    if (onset >= length) return
    list.push({
      at: onset,
      length: Math.min(duration, length - onset),
      lane,
      articulation,
      note: clamp(keys[lane]! + pitch, 0, 127),
      velocity: clamp(Math.round(velocity), 1, 127),
    })
  }
  for (const [i, q] of pulses.entries()) {
    if (p.listen && !q.gateEdge) continue
    const spacing = (pulses[i + 1]?.at ?? q.at + space) - q.at
    const pitch = q.latch ? p.latchDepth! : 0
    const gain = q.flip ? p.flipDepth! : 0
    const voices: number[] = []
    for (let lane = 0; lane < tracks.length; lane++) {
      const mode = p[laneKey(lane, 'Play')]!
      const programmed = p[stepKey(lane, q.step)]!
      const divided = q.edges[lane] ? 2 : 0
      const level =
        mode === 0
          ? programmed
          : mode === 1
            ? divided
            : mode === 2
              ? Math.max(programmed, divided)
              : mode === 3 && divided
                ? programmed
                : 0
      if (!level) continue
      const target = q.route ? p[laneKey(lane, 'B')]! : lane
      if (p[laneKey(target, 'Play')] === 4) continue
      const duration = p.listen
        ? q.gateEnd - q.at
        : p.output && divided && mode !== 0
          ? (q.values[lane]! * space) / 2
          : q.duration
      add(notes, target, q.at, duration, [0, 45, 89, 118][level]! + gain, pitch, q.route ? 'B' : 'A')
      voices.push(target)
    }
    if (voices.length && draw(seed, i, 1) < p.rush! / 100 && spacing > ms * 2) {
      const n = Math.min(Math.floor(spacing / ms) - 1, 1 + Math.floor(draw(seed, i, 2) * p.cuts!))
      const index = Math.floor(draw(seed, i, 3) * voices.length)
      const voice = voices[index]!
      const cross = q.route && draw(seed, i, 4) < 0.66
      for (let cut = 1; cut <= n; cut++) {
        const depth = cut / (n + 1)
        const lane = cross && cut % 2 === 1 && p.rimPlay !== 4 ? 3 : voice
        add(
          extras,
          lane,
          q.at + spacing * depth,
          ms,
          78 - 41 * depth + 14 * draw(seed, i, 5 + cut),
          pitch + Math.round(depth * p.drop!),
          'cut',
        )
      }
    }
  }
  if (p.link === 1 && p[laneKey(p.reply!, 'Play')] !== 4)
    for (const reply of replies) add(notes, p.reply!, reply.at, reply.width, 83, 0, 'reply')
  const laneAt: number[] = []
  const pitchAt: number[] = []
  const unique = notes
    .concat(extras)
    .sort(chronological)
    .filter(h => {
      if (laneAt[h.lane!] === h.at || pitchAt[h.note] === h.at) return false
      laneAt[h.lane!] = h.at
      pitchAt[h.note] = h.at
      return true
    })
  // A discarded attack must never choke the preceding gate.
  const out = allocate(unique)
  const lanes: Hit[] = []
  const pitches: Hit[] = []
  for (const h of out) {
    for (const prior of [lanes[h.lane!], pitches[h.note]]) {
      if (prior && prior.at + prior.length >= h.at)
        prior.length = Math.min(prior.length, (h.at - prior.at) * (1 - 1e-10))
    }
    lanes[h.lane!] = h
    pitches[h.note] = h
  }
  return { pulses, replies, notes: out }
}

// Each voice owns three independent decays. The short release on a choke
// smooths rapid retriggers without changing the sequence of MIDI gates.
export function contour(time: number, shape: number) {
  if (time >= 1) return 0
  const x = 1 - time
  return shape === 0 ? Math.sqrt(x) : shape === 1 ? x : x * x * x * x
}
export function deviation(mode: number, amount: number) {
  return mode === 0 ? 2 ** amount : mode === 1 ? Math.max(0, 1 + amount) : 1 + amount
}
// A sample of the wave is its mean over the time of that sample, not its value at
// one point. What lies between two points would come back as false tones. The
// mean is the difference of the area under the curve, divided by the step.
//
// The blend goes from sine over triangle and saw to a rounded pulse. Each area
// starts anew with every turn, because each wave has as much above zero as below.
const pulseSteps = 512
const pulseAt = (t: number) => Math.tanh(6 * Math.sin(t * Math.PI * 2))
/** The pulse at 512 places of a turn, as the rise of its area from one to the next. */
const pulseSlope = Float64Array.from(
  { length: pulseSteps + 1 },
  (_, i) => pulseAt(i / pulseSteps) / pulseSteps,
)
/** Area under the pulse at 512 places of a turn, by Simpson's rule. */
const pulseArea = (() => {
  const out = new Float64Array(pulseSteps + 1)
  for (let i = 0; i < pulseSteps; i++) {
    const ends = pulseAt(i / pulseSteps) + pulseAt((i + 1) / pulseSteps)
    out[i + 1] = out[i]! + (ends + 4 * pulseAt((i + 0.5) / pulseSteps)) / (6 * pulseSteps)
  }
  return out
})()
/** Area under the triangle of fold, which repeats every four. */
function foldArea(level: number) {
  const v = level + 1 - 4 * Math.floor((level + 1) / 4) - 1
  return v < 1 ? (v * v) / 2 : 2 * v - (v * v) / 2 - 1
}
const sineArea = (t: number) => -Math.cos(t * Math.PI * 2) / (2 * Math.PI)
const triangleArea = (t: number) => foldArea(4 * t) / 4
const sawArea = (t: number) => (t < 0.5 ? t * t : (t - 1) * (t - 1))
function roundArea(t: number) {
  // A cubic through the areas of two places, whose slopes are the pulse itself.
  const at = t * pulseSteps,
    i = Math.min(pulseSteps - 1, Math.floor(at)),
    x = at - i
  const a = pulseArea[i]!,
    rise = pulseArea[i + 1]! - a
  const from = pulseSlope[i]!,
    to = pulseSlope[i + 1]!
  return a + x * (from + x * (3 * rise - 2 * from - to + x * (from + to - 2 * rise)))
}
function waveArea(phase: number, amount: number) {
  const t = phase - Math.floor(phase)
  if (amount < 1) return sineArea(t) * (1 - amount) + triangleArea(t) * amount
  if (amount < 2) return triangleArea(t) * (2 - amount) + sawArea(t) * (amount - 1)
  return sawArea(t) * (3 - amount) + roundArea(t) * (amount - 2)
}
/** The wave itself at one place. */
function waveAt(phase: number, amount: number) {
  const t = phase - Math.floor(phase)
  const triangle = foldAt(4 * t),
    saw = t < 0.5 ? 2 * t : 2 * t - 2
  if (amount < 1) return Math.sin(t * Math.PI * 2) * (1 - amount) + triangle * amount
  if (amount < 2) return triangle * (2 - amount) + saw * (amount - 1)
  return saw * (3 - amount) + pulseAt(t) * (amount - 2)
}
const foldAt = (level: number) => 1 - Math.abs(level + 1 - 4 * Math.floor((level + 1) / 4) - 2)
/** The mean of a curve between two places, from its area. Two places closer than
 * `least` are too close to divide by. There the curve itself is as good. */
function mean(
  area: (at: number) => number,
  curve: (at: number) => number,
  from: number,
  to: number,
  least = 1e-5,
) {
  const step = to - from
  return Math.abs(step) < least ? curve((from + to) / 2) : (area(to) - area(from)) / step
}
/** The wave from one place in its turn to another, at a blend from 0 to 3. The saw
 * jumps half a turn in. A small step over that jump still needs the area, or it would
 * land on one side. A saw that modulation holds right before it stays on its own side. */
export const waveBetween = (from: number, to: number, amount: number) =>
  mean(
    at => waveArea(at, amount),
    at => waveAt(at, amount),
    from,
    to,
    Math.floor(from + 0.5) === Math.floor(to + 0.5) ? 1e-5 : 1e-11,
  )

// The way to the rate of the host and into the last stage. Twelve weights pass 23.7 kHz
// and stop 24.3 kHz at 48 kHz. With the usual eight, a harmonic right under half the
// rate met its own mirror image in the last stage, and the two beat at a few 100 Hz.
const lastHalfBand = halfBandWeights(12, 0.005)

// The last stage bends the sum of all voices like tape. At twice the rate, and with
// the mean of the curve again, an accent brings no false tones back.
const span = 64
const doubled = new Float64Array(span * 2),
  part = new Float64Array(span)
const tanhArea = (u: number) => Math.abs(u) + Math.log1p(Math.exp(-2 * Math.abs(u))) - Math.LN2
function saturate(sound: Float32Array) {
  const path = halfBand(lastHalfBand)
  let last = 0
  for (let start = 0; start < sound.length; start += span) {
    const count = Math.min(span, sound.length - start)
    path.up(sound, start, count, doubled)
    for (let i = 0; i < count * 2; i++) {
      const next = doubled[i]! * 1.32
      doubled[i] = mean(tanhArea, Math.tanh, last, next)
      last = next
    }
    path.down(doubled, count, part, 0)
    for (let i = 0; i < count; i++) sound[start + i] = part[i]!
  }
}

// The oscillator and the folder run at 320 kHz or more, 64 host samples at a time.
// Devices render one after the other, so all hits can use the same buffers.
const fine = new Float64Array(span * 8),
  tones = new Float64Array(span)

function play(p: Patch, f: AudioFrame, h: Hit, lane: number, start: number, until: number, slot?: Source) {
  const get = (key: string) => p[laneKey(lane, key)]!
  const r = f.rate
  const body = (get('Body') * r) / 1000,
    tail = (get('Tail') * r) / 1000
  const fall = (get('PitchFall') * r) / 1000,
    pitchEnv = get('PitchEnv')
  const bodyCurve = get('BodyShape'),
    pitchCurve = get('PitchShape'),
    tailCurve = get('TailShape')
  const vel = h.velocity / 127
  const gain = Math.pow(vel, 1.15) * 0.57
  const pan = ((get('Pan') + 100) * Math.PI) / 400
  const l = Math.cos(pan) * gain,
    right = Math.sin(pan) * gain
  const shape = get('Wave') * 0.03,
    ratio = get('Ratio') / 100,
    depth = get('Depth') * 0.04
  const freq = f.root * 2 ** ((h.note + get('Pitch') - 69) / 12)
  const mode = get('Mode'),
    blend = get('Mix') / 100,
    tap = get('Tap')
  const out = (get('Out') * (get('Boost') + 1)) / 100
  const color = get('Color') / 100,
    noiseType = get('Noise')
  const filter = get('Filter'),
    cutoff = get('Cut'),
    sweep = get('Sweep') / 12
  const damping = 1.95 - (1.8 * get('Res')) / 100
  const pad = slot?.left.length && slot.right.length ? slot : undefined
  const sample = get('Source') === 1 && pad ? pad : recording([4, 5, 6, 8][lane]!)
  const fromKit = get('Source') !== 2
  const speed = (sample.rate / r) * (freq / (440 * 2 ** ((keys[lane]! - 69) / 12)))
  const read = (source: Source, pos: number) => {
    if (source.left === source.right) return readTake(source, pos)
    // Straight lines between samples, as readTake does for one channel.
    const i = Math.floor(pos),
      x = pos - i
    const a = (source.left[i] ?? 0) + (source.right[i] ?? 0),
      b = (source.left[i + 1] ?? 0) + (source.right[i + 1] ?? 0)
    return 0.5 * (a + (b - a) * x)
  }
  let phase = 0,
    mod = 0,
    position = 0,
    pressed = 0
  const times = r < 80000 ? 8 : 4
  // One filter for each halving on the way down, the last one the steepest.
  const steps = times === 8 ? [halfBand(upperHalfBand), halfBand(upperHalfBand)] : [halfBand(upperHalfBand)]
  const last = halfBand(lastHalfBand)
  const drive = 1 + shape * 3
  /** Fill `tones` with the body of the next `count` samples, before its decay. */
  function strikeBody(first: number, count: number) {
    for (let i = 0; i < count; i++) {
      const amp = contour((first + i) / body, bodyCurve)
      const jump = 2 ** ((pitchEnv * contour((first + i) / fall, pitchCurve)) / 12)
      const strength = depth * (0.24 + 0.76 * amp)
      const step = Math.min(0.475, (freq / r) * ratio * jump) / times
      for (let k = 0; k < times; k++) {
        const speedFM = deviation(mode, strength * Math.sin(mod * 2 * Math.PI))
        mod += step
        let next: number
        if (fromKit) {
          next = read(sample, position) * drive
          fine[i * times + k] = mean(foldArea, foldAt, pressed, next)
          pressed = next
          position = Math.max(0, position + (speed * jump * speedFM) / times)
        } else {
          next = phase + clamp((freq / r) * jump * speedFM, -0.475, 0.475) / times
          fine[i * times + k] = waveBetween(phase, next, shape)
          phase = next
        }
      }
    }
    // Each step writes behind what it has read, so one buffer is enough.
    let left = (count * times) / 2
    for (const step of steps) {
      step.down(fine, left, fine, 0)
      left /= 2
    }
    last.down(fine, count, tones, 0)
  }
  let white = 0,
    low = 0,
    band = 0,
    reg = 0x5aed
  let state = 1 + Math.floor(draw(p.seed!, start, lane + 17) * 2147483646)
  let divider = 1,
    grit = 0
  const choke = Math.min(until, f.left.length) - start
  const duration = Math.min(choke, Math.ceil(Math.max(body, tail)))
  const soften = Math.max(1, Math.min(choke / 4, r * 0.002))
  const smooth = 0.04 + 0.96 * color * color
  const hz = 2 ** (5 * color - 3)
  for (let i = 0; i < duration; i++) {
    const amp = contour(i / body, bodyCurve)
    const noiseEnv = contour(i / tail, tailCurve)
    if (!(i % span)) strikeBody(i, Math.min(span, duration - i))
    const tone = tones[i % span]!
    let raw: number
    if (pad && noiseType === 2) {
      raw = read(pad, i * (pad.rate / r) * hz)
    } else if (noiseType === 0) {
      divider += 0.035 + 0.555 * color * color
      if (divider >= 1) {
        divider -= 1
        reg = (reg >>> 1) ^ (reg & 1 ? 0xb400 : 0)
        grit = reg & 1 ? 0.65 : -0.65
      }
      raw = grit
    } else {
      state ^= state << 13
      state ^= state >>> 17
      state ^= state << 5
      white += smooth * (state / 2147483648 - white)
      raw = white
    }
    // A trapezoidal state variable filter keeps resonance bounded while the
    // envelope moves the cutoff, including on low-rate preview buffers.
    const g = Math.tan(Math.PI * clamp((cutoff / r) * 2 ** (noiseEnv * sweep), 0.0001, 0.44))
    const b = (band + g * (raw - low)) / (1 + g * (g + damping))
    const lp = low + g * b
    band = 2 * b - band
    low = 2 * lp - low
    const air = filter === 0 ? lp : filter === 1 ? raw - lp - damping * b : b
    const osc = tone * amp,
      noise = air * noiseEnv
    const mix = tap === 1 ? osc : tap === 2 ? noise : out * ((1 - blend) * osc + blend * noise)
    const fade = Math.min(1, i / Math.max(1, r * 0.00028), (choke - 1 - i) / soften)
    const at = i + start,
      y = mix * fade
    f.left[at] = f.left[at]! + y * l
    f.right[at] = f.right[at]! + y * right
  }
}

function render(p: Patch, frame: AudioFrame) {
  frame.left.fill(0)
  frame.right.fill(0)
  if (!p.gate) return
  const notes = frame.scheduled ? frame.notes : plan(p, frame).notes
  // Host banks omit empty slots. Use array positions only for unnumbered pools.
  const numbered = frame.sources.some(s => /^pad-\d+$/.test(s.id))
  const slots = tracks.map((_, lane) => {
    const pad = p[laneKey(lane, 'Pad')]!
    return numbered ? frame.sources.find(s => s.id === 'pad-' + pad) : frame.sources[pad - 1]
  })
  const next = tracks.map(() => frame.left.length)
  const frames = (frame.rate * 15) / frame.tempo
  for (let i = Math.min(noteLimit(frame), notes.length) - 1; i >= 0; i--) {
    const h = notes[i]!
    const lane = h.lane !== undefined && tracks[h.lane] ? h.lane : Math.max(0, keys.indexOf(h.note))
    const start = Math.round(h.at * frames)
    if (start < 0 || start >= frame.left.length || p[laneKey(lane, 'Play')] === 4) continue
    play(p, frame, h, lane, start, next[lane]!, slots[lane])
    next[lane] = start
  }
  saturate(frame.left)
  saturate(frame.right)
}

const presets: Device['presets'] = [
  { name: 'Blue sluice', patch: {} },
  {
    name: 'Plain circuit',
    patch: {
      ...kit(['3000000020000020', '0000300000003000', '2020202020202020', '0000000100000001']),
      repeats: 15,
      phase: 0,
      prob: 0,
      rush: 0,
      link: 0,
      flipDepth: 0,
      latchDepth: 0,
      kickBody: 430,
      hatTail: 73,
    },
  },
  {
    name: 'Slip relay',
    patch: {
      ...kit(['3000010000200000', '0000200000003000', '2011202021102020', '0100000202000010']),
      space: 3,
      repeats: 4,
      phase: 1,
      prob: 46,
      rush: 59,
      cuts: 3,
      kickPitch: -6,
      snareWave: 51,
      snareMode: 2,
      snareDepth: 72,
      snareTail: 112,
      hatPan: 58,
      rimPan: -65,
      div4: 2,
      div5: 3,
      flipDepth: -17,
      data: 1,
      latchDepth: 3,
      seed: 3121,
      reply: 3,
      delay: 46,
    },
  },
  {
    name: 'Turbine teeth',
    patch: {
      kickPlay: 1,
      snarePlay: 1,
      hatPlay: 1,
      rimPlay: 1,
      div0: 7,
      div1: 11,
      div2: 2,
      div3: 5,
      div4: 5,
      div5: 7,
      mod1: -3,
      mod3: 1,
      output: 1,
      data: 1,
      latchDepth: 5,
      flipDepth: -19,
      link: 0,
      space: 5,
      rush: 17,
      prob: 54,
      seed: 817,
      kickDepth: 42,
      kickMix: 29,
      rimMode: 1,
      rimWave: 81,
      rimTail: 122,
      hatFilter: 2,
    },
  },
  {
    name: 'After rain',
    patch: {
      ...kit(['3000002000000000', '0000300000000000', '0201200000000000', '0001020000000000']),
      phase: 0,
      repeats: 6,
      link: 2,
      delay: 320,
      rush: 18,
      cuts: 3,
      prob: 71,
      kickBody: 551,
      kickDepth: 3,
      snareFilter: 0,
      snareCut: 810,
      snareTail: 474,
      snareTailShape: 1,
      hatTail: 391,
      hatPan: -62,
      rimPitch: 23,
      rimBody: 280,
      rimTail: 195,
      rimPan: 53,
      seed: 472,
      data: 2,
    },
  },
  {
    name: 'Triplet shear',
    patch: {
      ...kit(['3000010000300000', '0002010030003001', '2112211212112201', '0200100200000120']),
      space: 2,
      repeats: 7,
      prob: 44,
      phase: 0,
      rush: 65,
      cuts: 6,
      drop: 14,
      flipDepth: -12,
      div4: 3,
      div5: 2,
      kickMode: 1,
      kickDepth: 22,
      kickPitchEnv: 18,
      snareTail: 94,
      snareWave: 61,
      snareFilter: 1,
      hatNoise: 1,
      hatTail: 70,
      rimMix: 61,
      seed: 7,
      delay: 15,
    },
  },
]

const front = ['space', 'repeats', 'prob', 'rush', 'cuts', 'drop']
for (const key of front) controls.get(key)!.advanced = false

function face(s: Face) {
  const { html, svg, change, patch: p } = s
  const { pulses, notes, replies } = plan(p, s)
  let live: Pulse | undefined
  for (const pulse of pulses) if (pulse.at <= s.tick) live = pulse
  const focus = p.focus!
  const point = () => 1 + (Math.max(0, Math.ceil(s.now?.() ?? -1)) % s.length)
  const set = (key: string, value: number) => change({ [key]: value })
  const label = (key: string) => controls.get(key)!.label
  const element = (key: string, caption = label(key)) => {
    const d = controls.get(key)!
    const name = 'Rush Cut ' + d.label
    const value = p[key]!
    const pick = (e: Event) => set(key, Number((e.currentTarget as HTMLInputElement).value))
    return html`<label class="rc-param"><span>${caption}</span>
      ${
        d.choices
          ? (s.illustratedDial?.(d, value, v => set(key, v), name) ??
            choiceMenu(html, { ...d, label: name }, value, v => set(key, v)))
          : html`<output>${value}${d.unit}</output>
      <input aria-label=${name} type="range" min=${d.min} max=${d.max} step="1"
       .value=${String(value)} @input=${pick}>`
      }
    </label>`
  }
  const led = (on: boolean, name: string) => html`<span class="rc-lamp" data-on=${Number(on)}>${name}</span>`
  const bar = (key: string, names: string[]) => html`<div class="rc-bank">
    ${names.map(
      (name, i) => html`<button type="button" aria-pressed=${p[key] === i ? 'true' : 'false'}
      @click=${() => set(key, i)}>${name}</button>`,
    )}
  </div>`
  const displayX = (v: number) => (v * 640) / s.length
  const stepGrid = (start: number) => {
    const positions = Array.from({ length: 8 }, (_, j) => start + j)
    return html`<div class="rc-grid">
      <span class="rc-legend">${start ? 'II' : 'I'}</span>
      ${positions.map(i => html`<span data-head=${Number(live?.step === i)}>${digits(i + 1)}</span>`)}
      ${tracks.map(
        (track, lane) => html`<button class="rc-track" type="button" style=${'--lamp:' + colors[lane]}
         aria-label=${'Edit ' + track + ' drum'} @click=${() => change({ page: 2, focus: lane })}>${track}</button>
        ${positions.map(i => {
          const key = stepKey(lane, i)
          const strength = p[key]!
          const name = track + ' ' + (i + 1) + ' · ' + levels[strength]
          return html`<button class="rc-pad" type="button" style=${'--lamp:' + colors[lane]}
           title=${name} aria-label=${name} data-beat=${Number(i % 4 === 0)} data-level=${strength}
           data-head=${Number(live?.step === i)} aria-pressed=${strength ? 'true' : 'false'}
           @click=${() => set(key, [2, 0, 3, 1][strength]!)}>
            <i></i><i></i><i></i>
          </button>`
        })}
      `,
      )}
    </div>`
  }
  const voicePanel = () => {
    const key = (field: string) => laneKey(focus, field)
    const knob = (field: string) => element(key(field), label(key(field)).slice(tracks[focus]!.length + 1))
    const envs = ['Body', 'PitchFall', 'Tail']
    const duration = Math.max(...envs.map(e => p[key(e)]!))
    const curves = ['BodyShape', 'PitchShape', 'TailShape']
    return html`
      ${bar('focus', tracks)}
      <div class="rc-curves">
        <svg viewBox="0 0 360 76" preserveAspectRatio="none" aria-label="Body, pitch and noise decay envelopes" role="img">
          ${[10, 28, 46, 64].map(y => svg`<path stroke="#2b506d" d=${'M0 ' + y + 'h360'} vector-effect="non-scaling-stroke"/>`)}
          ${envs.map((e, i) => {
            const scaleX = p[key(e)]! / duration
            const shape = p[key(curves[i]!)]!
            const d = Array.from(
              { length: 61 },
              (_, j) =>
                (j ? 'L' : 'M') + (4 + (350 * scaleX * j) / 60) + ' ' + (68 - 60 * contour(j / 60, shape)),
            ).join(' ')
            return svg`<path stroke=${colors[i]} stroke-width="2" vector-effect="non-scaling-stroke" fill="none" d=${d}/>`
          })}
        </svg>
        <div><strong>${duration} ms</strong>
        ${['Body', 'Pitch', 'Noise'].map((v, i) => html`<span style=${'color:' + colors[i]}>${v}</span>`)}</div>
      </div>
      <div class="rc-faders">${['Source', 'Pad', 'Pitch', 'Wave', 'Body', 'BodyShape', 'PitchEnv', 'PitchFall', 'PitchShape', 'Mode', 'Ratio', 'Depth'].map(knob)}</div>
      <div class="rc-faders">${['Noise', 'Color', 'Tail', 'TailShape', 'Filter', 'Cut', 'Res', 'Sweep'].map(knob)}</div>
      <div class="rc-faders">${['Mix', 'Out', 'Boost', 'Pan', 'Tap'].map(knob)}</div>
    `
  }
  const logic = () => html`
    <div class="rc-faders">${['direction', 'reset', 'output', 'data', 'latchDepth', 'flipDepth', 'hold', 'listen'].map(k => element(k))}</div>
    <div class="rc-divs">
    ${buses.map(
      (bus, i) => html`<div>
        <div class="rc-status">${led(!!live?.edges[i], bus)}<b>÷ ${live?.values[i] ?? p['div' + i]}</b></div>
        ${element('div' + i, 'Divide')}${element('mod' + i, 'Latch ±')}
        ${
          i < 4
            ? html`${element(laneKey(i, 'Play'), 'Clock')}${element(laneKey(i, 'B'), 'Route B')}`
            : html`<div class="rc-state">${led(i === 4 ? !!live?.flip : !!live?.latch, i === 4 ? 'Toggle' : 'Data')}</div>`
        }
    </div>`,
    )}
    </div>
    <div class="rc-faders">${['link', 'reply', 'delay', 'delayScale', 'width', 'widthScale', 'stretch', 'multiply', 'seed', 'start', 'cue'].map(k => element(k))}</div>
  `
  return html`
    <style>
      .rcut {
        --line:#040b23;
        --aqua:#73faff;
        --shine:#bfe7ff;
        --dark:#050e27;
        font:700 12px/1.2 Arial,sans-serif;
        color:#eef8ff;
        display:grid;
        grid-template-columns:minmax(0,1fr);
        gap:8px;
        background:
          repeating-linear-gradient(0deg,#ffffff08 0 1px,#0000 1px 3px),
          linear-gradient(152deg,#6282c1 0%,#1f4c9f 12%,#153173 40%,#0f2459 70%,#36589a);
        box-shadow:inset 0 2px 1px #b1d6ff88,inset 0 -4px 1px #08184199,0 2px 5px #0009;
        border:1px solid var(--line);
        border-radius:8px;
        padding:clamp(6px,1.15cqi,14px);
        text-shadow:0 1px #09153e;
      }
      .rcut * {box-sizing:border-box;min-width:0}
      .rcut button {
        color:#e6faff;
        font:bold 12px/1.15 Arial,sans-serif;
        text-shadow:0 1px 2px #001441;
        border:1px solid #031436;
        border-radius:4px;
        min-height:32px;
        padding:4px 5px;
        cursor:pointer;
        background:linear-gradient(#5079bb,#254f95 48%,#1e4281 50%,#112d64);
        box-shadow:inset 0 1px #bddeff7a,0 2px 2px #0008;
      }
      .rcut button:hover{filter:brightness(1.18)}
      .rcut button:active{transform:translateY(1px)}
      .rcut :is(button,select, music-dropdown,input):focus-visible {outline:2px solid #fff993;outline-offset:1px;z-index:1}
      .rcut .rc-top {display:grid;grid-template-columns:clamp(104px,18cqi,166px) minmax(0,1fr);gap:7px}
      .rcut button.rc-water {
        display:flex;
        justify-content:space-between;
        flex-direction:column;
        align-items:stretch;
        padding:0;
        overflow:hidden;
        background:
          linear-gradient(160deg,#0020594d,#1d67aa44),
          repeating-linear-gradient(#05184d33 0 1px,#0000 1px 3px),
          var(--cascade) center / cover;
        border:2px solid #071a41;
        box-shadow:inset 0 1px 11px #00122e,0 1px #8ea8eb;
      }
      .rcut .rc-water b {
        align-self:flex-start;
        padding:5px 9px;
        font:italic 900 13px Arial,sans-serif;
        background:#0b1f4f;
        border-radius:0 0 10px 0;
        color:#fff;
        letter-spacing:.07em;
      }
      .rcut .rc-water span {
        font:bold 12px monospace;
        letter-spacing:.06em;
        background:#051533;
        border-top:1px solid #7dc3ff;
        padding:6px 0;
        color:#b3feff;
      }
      .rcut .rc-screen,.rcut .rc-curves {
        border-radius:5px;
        border:3px solid #050f2a;
        background:
          linear-gradient(162deg,#6bd6ff26 0%,transparent 37%),
          repeating-linear-gradient(transparent 0 2px,#040b2140 2px 3px),
          linear-gradient(#021226,#0b3150 65%,#041b35);
        box-shadow:inset 1px 2px 5px #0009,0 1px #bce5ff77;
        color:var(--aqua);
        padding:5px 8px;
        font:bold 12px/1.25 monospace;
      }
      .rcut .rc-curves {display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px}
      .rcut .rc-curves div {display:grid;align-content:space-around}
      .rcut .rc-screen svg,.rcut .rc-curves svg{display:block;width:100%;height:clamp(72px,10cqi,112px)}
      .rcut .rc-screen svg{margin:4px 0}
      .rcut .rc-status,.rcut .rc-lights {
        display:flex;
        flex-wrap:wrap;
        gap:4px 10px;
        align-items:center;
        justify-content:space-between;
      }
      .rcut .rc-status b {color:#ffe991}
      .rcut .rc-lights {border-top:1px solid #376086;padding-top:4px}
      .rcut .rc-lamp {display:inline-flex;align-items:center;gap:5px;color:#b0cde7}
      .rcut .rc-lamp::before {
        content:"";
        width:7px;
        height:7px;
        border:1px solid #020e2a;
        border-radius:50%;
        background:#194062;
        box-shadow:0 1px #6683a966;
      }
      .rcut .rc-lamp[data-on="1"]{color:#e5ffff}
      .rcut .rc-lamp[data-on="1"]::before{
        background:radial-gradient(circle at 40% 32%,white,#6dffff 35%,#079fa7);
        box-shadow:0 0 5px #50faff;
      }
      .rcut .rc-actions,.rcut .rc-bank {display:flex;gap:5px}
      .rcut .rc-actions button,.rcut .rc-bank button{flex:1;letter-spacing:.04em}
      .rcut .rc-bank {background:#071735;border-radius:5px;padding:3px;gap:3px;box-shadow:0 1px #758ed677}
      .rcut .rc-bank button {text-transform:uppercase;font-size:11px}
      .rcut .rc-actions button[aria-pressed=true],.rcut .rc-bank button[aria-pressed=true] {
        background:linear-gradient(#d6fbff,#91f6ff 48%,#5bdee9 50%,#4bb1d4);
        text-shadow:0 1px #ffffff7a;
        color:#041a46;
        box-shadow:inset 0 1px #fff,0 0 5px #5be1ff66;
      }
      .rcut .rc-actions .rc-kill[aria-pressed=true] {background:linear-gradient(#ffd2bd,#ff856a)}
      .rcut .rc-actions .rc-phase {flex:1.6}
      .rcut .rc-table {
        display:grid;
        grid-template-columns:repeat(2,minmax(0,1fr));
        gap:4px;
        background:#08173a;
        padding:4px;
        border-radius:5px;
        border:1px solid #020d22;
        box-shadow:inset 0 3px 5px #0007,0 1px #a0c1ff61;
      }
      .rcut .rc-grid {
        display:grid;
        grid-template-columns:minmax(44px,1.6fr) repeat(8, minmax(0,1fr));
        gap:4px 3px;
        align-items:stretch;
      }
      .rcut .rc-grid span {color:#b5d2ed;text-align:center;font:bold 12px monospace;padding:2px 0}
      .rcut .rc-grid .rc-legend {color:#7892bd}
      .rcut .rc-grid span[data-head="1"]{background:#a8fcff;color:#03253e;text-shadow:none;border-radius:3px}
      .rcut button.rc-track {
        font:bold 12px Arial,sans-serif;
        padding:2px;
        color:var(--lamp);
        box-shadow:inset 3px 0 var(--lamp);
        background:linear-gradient(#243f6b,#102443);
        border:0;
      }
      .rcut .rc-pad {
        display:flex;
        flex-direction:column-reverse;
        align-items:center;
        justify-content:center;
        gap:2px;
        border-radius:4px;
        padding:0;
        border:1px solid #061227;
        height:clamp(32px,4.4cqi,43px);
        background:linear-gradient(#2d4774 0%,#1a2e53 60%,#1e3359);
        box-shadow:inset 0 1px 1px #9ecaff60,0 2px 2px #0006;
      }
      .rcut .rc-pad[data-beat="1"] {box-shadow:inset 0 2px #a5d8ff90,0 2px 2px #0008}
      .rcut .rc-pad[data-head="1"] {border-color:#aeffff}
      .rcut .rc-pad i {width:60%;height:4px;border-radius:1px;background:#0e2142;box-shadow:0 1px #a1d3ff27}
      .rcut .rc-pad[data-level="3"] {background:color-mix(in srgb,var(--lamp) 25%,#0c1831)}
      .rcut .rc-pad[data-level="3"] i,.rcut .rc-pad[data-level="2"] i:nth-child(-n+2),.rcut .rc-pad[data-level="1"] i:first-child {
        background:var(--lamp);
        box-shadow:0 0 5px color-mix(in srgb,var(--lamp) 70%,transparent),inset 0 1px #ffffff80;
      }
      .rcut .rc-faders,.rcut .rc-divs {
        display:grid;
        grid-template-columns:repeat(auto-fit,minmax(min(125px,100%),1fr));
        gap:2px;
        background:#0a1b40;
        border:1px solid var(--line);
        border-radius:4px;
      }
      .rcut .rc-param {
        display:grid;
        grid-template-columns:minmax(0,1fr) auto;
        gap:4px;
        align-content:center;
        text-transform:none;
        font:bold 12px/1.25 Arial,sans-serif;
        color:#e4eeff;
        padding:6px;
        background:linear-gradient(#2c4a85,#182f62);
        box-shadow:inset 1px 1px #ffffff23;
      }
      .rcut .rc-param face-picker,.rcut .rc-param :is(select, music-dropdown),.rcut .rc-param input {grid-column:1/-1;margin:0;width:100%;min-height:28px;accent-color:#79f5ff}
      .rcut .rc-param input {
        --ridge:linear-gradient(90deg,#6781a1,#f3faff 23%,#173d63 39%,#52feff 42% 58%,#173d63 61%,#bdd7ef 74%,#294a75);
        appearance:none;
        cursor:ew-resize;
        background:
          linear-gradient(#02102a,#0e2952) center / 100% 6px no-repeat,
          repeating-linear-gradient(90deg,#a7d3f5 0 1px,transparent 1px 10%) center / calc(100% - 14px) 11px no-repeat;
      }
      .rcut .rc-param input::-webkit-slider-thumb{
        appearance:none;
        width:15px;
        height:21px;
        border-radius:3px;
        background:var(--ridge);
        border:1px solid #06102b;
        box-shadow:1px 2px 3px #000a;
      }
      .rcut .rc-param input::-moz-range-thumb{
        width:15px;
        height:21px;
        border-radius:3px;
        background:var(--ridge);
        border:1px solid #06102b;
        box-shadow:1px 2px 3px #000a;
      }
      .rcut .rc-param :is(select, music-dropdown),.rcut .rc-param output {--drop-focus:#fff993;
        font:bold 12px monospace;
        background:#04182d;
        color:#88fcff;
        border:1px solid #041124;
        border-radius:2px;
        padding:2px;
      }
      .rcut .rc-divs {grid-template-columns:repeat(6,minmax(0,1fr))}
      .rcut .rc-divs .rc-status,.rcut .rc-state {padding:6px;font:bold 11px monospace}
      @container (width < 680px) {
        .rcut .rc-table {grid-template-columns:minmax(0,1fr);gap:10px}
        .rcut .rc-divs {grid-template-columns:repeat(3,minmax(0,1fr))}
        .rcut .rc-faders {grid-template-columns:repeat(auto-fit,minmax(min(110px,100%),1fr))}
      }
      @container (width < 430px) {
        .rcut .rc-top {grid-template-columns:minmax(0,1fr)}
        .rcut .rc-divs {grid-template-columns:repeat(2,minmax(0,1fr))}
        .rcut button.rc-water {flex-direction:row;align-items:center;min-height:40px}
        .rcut .rc-water span,.rcut .rc-water b {padding:5px;border:0;align-self:center}
        .rcut .rc-grid {gap:3px 2px;grid-template-columns:39px repeat(8,minmax(0,1fr))}
        .rcut .rc-lights,.rcut .rc-status {gap:5px;font-size:11px}
        .rcut .rc-actions button,.rcut button.rc-track {font-size:11px;letter-spacing:0}
      }
    </style>
    <div class="rcut">
      <div class="rc-top">
        <button type="button" class="rc-water" aria-label="New flurry take" title="New flurry take" @click=${() => set('seed', 1 + ((p.seed! + 1666) % 9999))}>
          <b>RESEED</b>
          <span>TAKE ${String(p.seed).padStart(4, '0')}</span>
        </button>
        <div class="rc-screen">
          <div class="rc-status">
            <span>${notes.length} HITS</span>
            <span>${pulses.filter(q => q.first).length} GROUPS</span>
            <b>CELL ${live ? digits(live.step + 1) : '--'}</b>
          </div>
          <svg viewBox="0 0 640 100" preserveAspectRatio="none" role="img" aria-label="Burst groups and four drum rows with roll velocities">
            ${Array.from({ length: s.length }, (_, i) => svg`<path stroke=${i % 4 ? '#295276' : '#517b98'} d=${'M' + displayX(i) + ' 0v100'} vector-effect="non-scaling-stroke"/>`)}
            ${[27, 50, 73, 96].map(y => svg`<path stroke="#395777" d=${'M0 ' + y + 'h640'} vector-effect="non-scaling-stroke"/>`)}
            ${spread(pulses, 512).map(
              q => svg`<path stroke=${q.first ? '#dcfeff' : q.last ? '#ffe883' : '#398dc3'} stroke-width="2"
               d=${'M' + (displayX(q.at) + 1) + ' 0v' + (q.first ? 9 : 4)} vector-effect="non-scaling-stroke"/>`,
            )}
            ${notes.map(h => {
              const x = displayX(h.at) + 1,
                y = 27 + 23 * h.lane!
              const rise = (17 * h.velocity) / 127
              return svg`<path fill=${colors[h.lane!]!} opacity=".38" d=${'M' + x + ' ' + y + 'v-' + rise + 'l' + Math.max(5, rise * 1.4) + ' ' + rise + 'z'}/>
                <path stroke=${colors[h.lane!]!} stroke-width=${h.articulation === 'cut' ? 1.5 : 3}
                 d=${'M' + x + ' ' + y + 'v-' + rise} vector-effect="non-scaling-stroke"/>`
            })}
            ${spread(
              replies.filter(q => q.at < s.length),
              512,
            ).map(
              q =>
                svg`<rect x=${displayX(q.at)} y="97" height="3" width=${Math.max(displayX(q.width), 2)} fill="#ffe991"/>`,
            )}
            <path stroke="#e3ffff" d=${'M' + displayX(s.tick) + ' 0v100'} vector-effect="non-scaling-stroke"/>
          </svg>
          <div class="rc-lights">
            ${led(!!live?.first, 'First')}${led(!!live?.burst, 'Burst')}${led(!!live?.last, 'Last')}
            ${led(live?.route === 1, 'B')}${led(!!live?.flip, 'Flip')}${led(!!live?.latch, 'Data')}
          </div>
        </div>
      </div>
      <div class="rc-actions">
        <button type="button" aria-pressed=${p.gate ? 'true' : 'false'} @click=${() => change({ gate: 1, cue: point() })}>Gate</button>
        <button type="button" class="rc-kill" aria-pressed=${p.gate ? 'false' : 'true'} @click=${() => set('gate', 0)}>Kill</button>
        <button type="button" title="Set first step here" aria-label="Reset phase" @click=${() => change({ start: 1, cue: point() })}>Reset</button>
        <button type="button" class="rc-phase" aria-label="Restart on first" aria-pressed=${p.phase ? 'false' : 'true'}
          @click=${() => set('phase', 1 - p.phase!)}>${p.phase ? 'Carry' : 'Restart'}</button>
      </div>
      ${bar('page', ['Steps', 'Patch bay', 'Drums'])}
      ${p.page === 0 ? html`<div class="rc-table">${stepGrid(0)}${stepGrid(8)}</div>` : p.page === 1 ? logic() : voicePanel()}
    </div>`
}

export const device: Device = {
  id: 'rushcut',
  title: 'Rush Cut',
  kind: 'generator',
  surface: '#102752',
  accent: '#76edff',
  help: 'Tap a step for a hit, accent, ghost or rest. Carry keeps the pattern moving across bursts. Restart returns each group to the same cell.',
  dials,
  presets,
  process: (p, score) => ({ notes: plan(p, score).notes }),
  render,
  face,
}
