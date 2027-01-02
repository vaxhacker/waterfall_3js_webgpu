import type { Dial, Generator, Hit, Patch } from '@waterfallmusic/sdk/generators/types'
import { scales, type ScaleName } from '@waterfallmusic/sdk/scales'

const slots = [1, 2, 3, 4]
const degrees = [1, 2, 3, 4, 5, 6, 7, 8]
const numbers = (count: number, first = 1) => Array.from({ length: count }, (_, i) => first + i)
const twoDigits = (n: number) => String(n).padStart(2, '0')

// One oscillator per divider. C½ changes state halfway through a sixteenth.
const counters = [0.5, ...numbers(10), 12, 14, 16, 18, 20, ...numbers(11, 6).map(n => n * 4)]
const firstTap = 3 + counters.length
export const sources = [
  'OFF',
  'ON',
  'RND',
  ...counters.map(n => (n === 0.5 ? 'C½' : 'C' + twoDigits(n))),
  ...numbers(32).map(n => 'S' + twoDigits(n)),
]

// The manual describes the three gates but leaves their 36 assignments open.
// Use six ordered input pairs, each with six possible combining gates.
const pairs = [
  ['XOR', 'XOR'],
  ['AND', 'AND'],
  ['OR', 'OR'],
  ['AND', 'XOR'],
  ['XOR', 'AND'],
  ['OR', 'XOR'],
] as const
const gates = ['XOR', 'AND', 'OR', 'XNOR', 'NAND', 'NOR'] as const
const truth = { XOR: 0b0110, AND: 0b1000, OR: 0b1110, XNOR: 0b1001, NAND: 0b0111, NOR: 0b0001 }
export const parityNames = pairs.flatMap(([a, b]) => gates.map(c => a + '/' + b + ' → ' + c))

function feedback(parity: number, theme: number) {
  const [a, b] = pairs[Math.floor((parity - 1) / gates.length)]!
  const c = gates[(parity - 1) % gates.length]!
  const left = (truth[a] >>> (theme & 3)) & 1
  const right = (truth[b] >>> (theme >>> 2)) & 1
  return (truth[c] >>> (left | (right << 1))) & 1
}

// The preset scale list is local to Music. Programmed slots store absolute pitches.
const factory: ScaleName[] = [
  'Major',
  'Minor',
  'Dorian',
  'Phrygian',
  'Lydian',
  'Mixolydian',
  'Locrian',
  'Harmonic Minor',
  'Melodic Minor',
  'Major Pentatonic',
  'Minor Pentatonic',
  'Major Blues',
  'Minor Blues',
  'Whole Tone',
  'Half-Whole',
]
const userScales = numbers(83, 17)
const scaleNames = [...factory, 'Chromatic', ...userScales.map(n => 'User ' + n)]
const bars = [1, 2, 4, 8, 16, 32, 64]
const cycles = ['FRE', ...numbers(16).map(n => n + 'b'), ...bars.map(n => n + 'B')]

function field(key: string, label: string, value: number, min: number, max: number): Dial {
  return { key, label, value, min, max, step: 1, hidden: true }
}
function choice(key: string, label: string, choices: string[], value = 0, min = 0): Dial {
  return { ...field(key, label, value, min, min + choices.length - 1), choices }
}
function logic(key: string, label: string, initial: string[]) {
  return initial.map((source, i) =>
    choice(key + (i + 1), label + ' ' + (i + 1), sources, sources.indexOf(source)),
  )
}
const controls = [
  ...logic('melody', 'Melody', ['C01', 'C02', 'C04', 'C08']),
  ...logic('rhythm', 'Rhythm', ['ON', 'ON']),
  field('density', 'Density', 255, 0, 255),
  choice('gate', 'Gate', ['GT1', 'GT2', 'S/H']),
  ...logic('velocity', 'Velocity', ['ON', 'ON', 'ON', 'ON']),
  ...logic('theme', 'Theme', ['C01', 'C03', 'S05', 'S09']),
  choice('parity', 'Parity', parityNames, 1, 1),
  ...slots.map(i => choice('direction' + i, 'Direction ' + i, ['Forward', 'Reverse'])),
  choice('cycle', 'Cycle', cycles),
  choice('scale', 'Scale', scaleNames, 1, 1),
  field('transpose', 'Transpose', 0, -36, 36),
  field('x', 'Global transpose', 36, 36, 84),
  choice('stepSource', 'Note input', ['Internal', 'Track transpose', 'Track scale']),
  field('seed', 'Random seed', 0, 0, 9999),
]
// Patch changes leave the connected input and user's program bank intact.
export const sound = controls.filter(d => d.key !== 'stepSource').map(d => d.key)
export const dials: Dial[] = [
  ...controls,
  ...slots.map(i => field('shift' + i, 'Transpose ' + i, [0, 7, 12, -12][i - 1]!, -36, 36)),
  ...slots.map(i => choice('loop' + i, 'Cycle ' + i, cycles, [0, 4, 8, 16][i - 1]!)),
  ...slots.map(i => choice('bank' + i, 'Scale ' + i, scaleNames, [1, 2, 3, 16][i - 1]!, 1)),
  ...slots.map(i => choice('rule' + i, 'Parity ' + i, parityNames, [1, 4, 7, 13][i - 1]!, 1)),
  ...userScales.flatMap(scale =>
    degrees.map(i => field('user' + scale + '_' + i, 'Scale ' + scale + ' note ' + i, 36, 0, 127)),
  ),
]

const source = (name: string) => sources.indexOf(name)
export const presets: Generator['presets'] = [
  { name: 'First Light', patch: {} },
  {
    // Triadex programming manual, pp. 2–3. The even-parity feedback uses
    // only taps shared by both machines. The melody stays on Music's scale.
    name: 'Muse feedback',
    patch: {
      theme1: source('OFF'),
      theme2: source('S01'),
      theme3: source('S03'),
      theme4: source('S06'),
      parity: 4,
      melody1: source('S01'),
      melody2: source('S03'),
      melody3: source('S06'),
    },
  },
  {
    name: 'Fireflies',
    patch: {
      scale: 11,
      melody1: source('S01'),
      melody2: source('S03'),
      melody3: source('S08'),
      melody4: source('C12'),
      rhythm1: source('C03'),
      rhythm2: source('S02'),
      density: 180,
      velocity3: source('S06'),
    },
  },
  {
    name: 'Glass Steps',
    patch: {
      scale: 3,
      cycle: 4,
      direction2: 1,
      direction4: 1,
      melody1: source('C03'),
      melody2: source('C05'),
      rhythm1: source('C01'),
      rhythm2: source('C02'),
      gate: 1,
      velocity3: source('C03'),
      velocity4: source('C04'),
    },
  },
  {
    name: 'Driftwood',
    patch: {
      scale: 8,
      transpose: -5,
      melody1: source('S04'),
      melody2: source('S07'),
      melody3: source('C06'),
      rhythm1: source('C03'),
      rhythm2: source('C05'),
      gate: 2,
      density: 200,
      theme1: source('RND'),
      parity: 9,
      seed: 17,
    },
  },
]

export function cycleSteps(patch: Patch, length = 16) {
  const cycle = patch.cycle!
  return cycle <= 16 ? cycle * 4 : bars[cycle - 17]! * length
}

export function scaleNotes(patch: Patch): number[] {
  const scale = patch.scale!
  if (scale > 16) return degrees.map(i => patch['user' + scale + '_' + i]!)
  if (scale === 16) return degrees.map(i => 35 + i)
  const pitches: readonly number[] = scales[factory[scale - 1]!]
  return degrees.map(i => 36 + pitches[(i - 1) % pitches.length]! + 12 * Math.floor((i - 1) / pitches.length))
}

// Position-addressed draws keep the same step on a seek, preview or bounce.
function draw(seed: number, step: number, stream: number) {
  let bits = Math.imul(seed + 1, 0x9e3779b1) ^ Math.imul(step + 1, 0x85ebca77) ^ stream
  bits = Math.imul(bits ^ (bits >>> 16), 0x7feb352d)
  bits = Math.imul(bits ^ (bits >>> 15), 0x846ca68b)
  return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296
}

type Gate = 'Rest' | 'Half' | 'Full' | 'Hold' | '32nd'
function gate(type: number, density: number, rhythm: number, seed: number, step: number): Gate {
  // The manual gives endpoints and gate types, but no density table. Each
  // rhythm state opens one quarter of the range, starting with both bits on.
  if (!density || (density < 255 && density <= (3 - rhythm + draw(seed, step, 1)) * 64)) return 'Rest'
  if (rhythm === 3) return type === 2 ? 'Hold' : 'Full'
  return type === 1 && rhythm === 2 ? '32nd' : 'Half'
}

interface Trace {
  register: number
  melody: number
  rhythm: number
  velocity: number
  theme: number
  degree: number
  note?: number
  direction: number
  step: number
  gate: Gate
}

/** Read the register before clocking it. Each song bar is independently
 * addressable, including when the transport starts inside a feedback pattern. */
function play(
  patch: Patch,
  length: number,
  input: readonly Hit[],
  bar: number,
  until: number,
  tick?: number,
) {
  const hits: Hit[] = []
  let snapshot: Trace | undefined
  const start = bar * length
  const stop = tick === undefined ? length : Math.floor(tick) + 1
  const cycle = cycleSteps(patch, length)
  const directions = slots.map(i => patch['direction' + i]!)
  const melodyBits = slots.map(i => patch['melody' + i]!)
  const rhythmBits = [patch.rhythm1!, patch.rhythm2!]
  const velocityBits = slots.map(i => patch['velocity' + i]!)
  const themeBits = slots.map(i => patch['theme' + i]!)
  const inputs = [...melodyBits, ...rhythmBits, ...velocityBits]
  const halfClock = inputs.includes(3)
  const needsRegister = tick !== undefined || inputs.some(source => source >= firstTap)
  const seed = patch.seed!
  const scale = scaleNotes(patch)
  const incoming = patch.stepSource
    ? input
        .filter(h => h.velocity > 0 && h.note >= 0 && h.note <= 127 && h.at < length && h.length > 0)
        .sort((a, b) => a.at - b.at || a.note - b.note)
    : []
  let root = patch.stepSource === 1 ? undefined : patch.x
  let index = 0
  let register = 0
  let position = 0
  let random = 0
  let half = 0
  let openGate = false
  function read(bits: number[]) {
    let result = 0
    for (let i = 0; i < bits.length; i++) {
      const source = bits[i]!
      let bit = source
      if (source === 2) bit = random
      if (source === 3) bit = half
      if (source > 3 && source < firstTap) bit = Math.floor(position / counters[source - 3]!) & 1
      if (source >= firstTap) bit = (register >>> (source - firstTap)) & 1
      result |= bit << i
    }
    return result
  }

  // Without feedback only the last 32 input bits can affect a tap. Feedback
  // needs the full prefix, bounded by Music's 16 bars of at most 24 steps.
  const feedbackLoop = themeBits.some(source => source >= firstTap)
  const first = !needsRegister ? start : feedbackLoop ? 0 : Math.max(0, start - 32)
  for (let clock = first; clock < start + stop; clock++) {
    const step = cycle ? clock % cycle : clock
    const direction = directions[cycle ? Math.floor(clock / cycle) % 4 : 0]!
    position = direction ? -step : step
    random = Number(draw(seed, clock, 0) >= 0.5)
    // Theme latches just before the next shift, when C½ is high. Show
    // that same sample throughout the step, even with no half-step voices.
    half = 1
    const theme = needsRegister ? read(themeBits) : 0
    const next = needsRegister ? ((register << 1) | feedback(patch.parity!, theme)) >>> 0 : 0
    if (clock >= start) {
      for (let part = 0; part < (halfClock ? 2 : 1); part++) {
        half = part
        const at = clock - start + part / 2
        if (at >= length || at >= until || (tick !== undefined && at > tick)) break
        // Seconds converted back to steps can put a grid strike a few
        // floating-point units late, e.g. 3 * 0.1 / 0.1 at 150 BPM.
        while (index < incoming.length && incoming[index]!.at <= at + 1e-7) {
          if (patch.stepSource === 1) root = incoming[index]!.note
          index++
        }
        const melody = read(melodyBits)
        const velocity = read(velocityBits)
        const rhythm = read(rhythmBits)
        const degree = (melody & 7) + 1
        const octave = melody >= 8 ? (patch.scale === 16 && patch.stepSource !== 2 ? 8 : 12) : 0
        // A note arriving later in this bar must never change an earlier attack.
        const played = Math.min(index, 8)
        const base =
          patch.stepSource === 2 && played ? incoming[(degree - 1) % played]!.note : scale[degree - 1]!
        const pitch = base + octave + (root ?? 36) - 36 + patch.transpose!
        // A MIDI velocity of zero means note-off. Give all 16 levels a positive attack.
        const level = velocity * 8 + 7
        const active = root !== undefined && (!patch.stepSource || index > 0) && pitch >= 0 && pitch <= 127
        const decision = active ? gate(patch.gate!, patch.density!, rhythm, seed, clock) : 'Rest'
        // A half gate releases at the midpoint. Only a new rhythm bit can
        // open another half gate there, even if pitch changes at C½.
        const kind = part && decision === 'Half' && !rhythmBits.includes(3) ? 'Rest' : decision
        const previous = hits.at(-1)
        const sameNote = previous && previous.note === pitch && previous.velocity === level
        const hold = openGate && (kind === 'Hold' || (part === 1 && kind === 'Full' && sameNote))
        openGate = kind === 'Hold' || kind === 'Full'
        const span = Math.min(halfClock || kind === 'Half' ? 0.5 : 1, length - at, until - at)
        // A bar rendered on its own has a playable first note. The song joins
        // this to the previous gate when both bars belong to the same pass.
        if (hold && previous && previous.at + previous.length === at) previous.length += span
        else if (kind !== 'Rest') {
          const hit: Hit = {
            at,
            length: span,
            note: pitch,
            velocity: level,
            ...(at === 0 && start > 0 && kind === 'Hold' && { continuation: true as const }),
          }
          if (kind === '32nd' && !halfClock) {
            hit.length = Math.min(span, 0.5)
            if (span > 0.5) hits.push(hit, { ...hit, at: at + 0.5, length: span - 0.5 })
            else hits.push(hit)
          } else hits.push(hit)
        }
        if (tick !== undefined) {
          const last = hits.at(-1)
          const now = last && tick >= last.at && tick < last.at + last.length ? last : undefined
          snapshot = {
            register,
            melody,
            rhythm,
            velocity,
            theme,
            degree,
            direction,
            step,
            gate: kind,
            ...(now && { note: now.note }),
          }
        }
      }
    }
    register = next
  }
  return { hits, snapshot }
}

export function generate(patch: Patch, length: number, input: readonly Hit[] = [], bar = 0, until = length) {
  return play(patch, length, input, bar, until).hits
}

export function trace(patch: Patch, length: number, tick: number, input: readonly Hit[] = [], bar = 0) {
  const at = Math.max(0, Math.min(length - 1e-9, tick))
  return play(patch, length, input, bar, length, at).snapshot!
}
