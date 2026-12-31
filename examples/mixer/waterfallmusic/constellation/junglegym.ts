import { soundVersion } from '@waterfallmusic/sdk/devices/types'
import type {
  Pulse,
  DeviceDial as Dial,
  PulsePattern as Module,
  DevicePatch as Patch,
} from '@waterfallmusic/sdk/constellation/parameters'

export const voices = [
  { name: 'Kick', note: 36 },
  { name: 'Snare', note: 38 },
  { name: 'Closed hat', note: 42 },
  { name: 'Open hat', note: 46 },
  { name: 'Rim', note: 37 },
  { name: 'Low tom', note: 45 },
] as const
const kick = 0,
  snare = 1,
  closed = 2,
  open = 3,
  rim = 4,
  tom = 5
const barSteps = 16
export const phrase = 4 * barSteps

// Each cell stores a rest (-1), automatic stroke (0) or exact MIDI velocity.
export function editKey(lane: number, at: number) {
  return `hit${lane}_${at % phrase}`
}

const initial = {
  voices: 6,
  anchors: 78,
  density: 64,
  ghosts: 56,
  chaos: 36,
  fill: 54,
  accents: 72,
  gate: 65,
  velocity: 98,
  seed: 27,
}
type Settings = typeof initial

function percent(key: keyof Settings, label: string, min = 0): Dial {
  return { key, label, min, max: 100, value: initial[key], step: 1, unit: '%' }
}

const dials: Dial[] = [
  soundVersion,
  { key: 'voices', label: 'Voices', min: 2, max: voices.length, value: initial.voices, step: 1 },
  percent('anchors', 'Anchors'),
  percent('density', 'Density'),
  percent('ghosts', 'Ghosts'),
  percent('chaos', 'Chaos'),
  percent('fill', 'Fill'),
  percent('accents', 'Accents'),
  percent('gate', 'Gate', 10),
  { key: 'velocity', label: 'Velocity', min: 1, max: 127, value: initial.velocity, step: 1 },
  { key: 'seed', label: 'Take', min: 0, max: 9999, value: initial.seed, step: 1, hidden: true },
  { key: 'lane', label: 'Edit voice', min: 0, max: voices.length - 1, value: 0, step: 1, hidden: true },
  { key: 'bar', label: 'Edit bar', min: 0, max: 3, value: 0, step: 1, hidden: true },
  ...voices.flatMap(({ name }, lane) =>
    Array.from({ length: phrase }, (_, at) => ({
      key: editKey(lane, at),
      label: `${name} step ${at + 1}`,
      min: -1,
      max: 127,
      value: 0,
      step: 1,
      hidden: true,
    })),
  ),
]

const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
function take(name: string, patch: Partial<Settings>) {
  return { name, patch: { ...defaults, ...patch } }
}

export const device: Module = {
  id: 'junglegymbox',
  title: 'Jungle Gym Mini',
  kind: 'instrument',
  patterns: false,
  accent: '#c9ed70',
  help: 'Anchors hold the backbeat in place. Density adds strokes between the anchors. Fills answer at the ends of phrases.',
  dials,
  presets: [
    take('Canopy run', {}),
    take('Bare branches', {
      seed: 811,
      voices: 3,
      anchors: 100,
      density: 34,
      ghosts: 20,
      chaos: 8,
      fill: 0,
      velocity: 105,
      accents: 45,
      gate: 82,
    }),
    take('Bark and wire', {
      seed: 175,
      voices: 5,
      anchors: 53,
      density: 85,
      ghosts: 96,
      chaos: 50,
      fill: 38,
      velocity: 91,
      accents: 95,
      gate: 31,
    }),
    take('Vine whip', {
      seed: 4431,
      anchors: 16,
      density: 94,
      ghosts: 60,
      chaos: 89,
      fill: 100,
      velocity: 101,
      accents: 84,
      gate: 58,
    }),
  ],
}

// Address each decision separately. Editing a note or muting a lane never
// consumes a random number that belongs to the remainder of the break.
function draw(seed: number, step: number, stream: number) {
  let n = Math.imul(seed + 1, 0x9e3779b1) + Math.imul(step * 32 + stream, 0x85ebca77)
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function playBar(p: Patch, start: number, length: number, notes: Pulse[]) {
  const read = (key: keyof Settings) => p[key] ?? initial[key]
  const seed = read('seed')
  const count = Math.max(2, Math.min(voices.length, Math.round(read('voices'))))
  const density = read('density') / 100
  const chaos = read('chaos') / 100
  const accents = read('accents') / 100
  const ghosts = read('ghosts') / 100
  const fill = read('fill') / 100
  const velocity = read('velocity')
  const gate = read('gate') / 100
  const end = Math.min(length, start + barSteps)
  const bar = start / barSteps
  const turn = end === length || bar % 4 === 3 ? 4 : bar % 2 === 1 ? 2 : 0

  // Echo the first bar's decisions until Chaos redraws individual slots.
  function roll(step: number, stream: number) {
    const at = start + step
    return draw(seed, draw(seed, at, 0) < chaos ? at : step, stream)
  }

  // Each backbeat can lean into or away from the kick. Their ranges never
  // cross. The downbeat stays in place even at minimum anchor strength.
  function anchor(step: number, early: number, late: number) {
    if (roll(step, 1) < read('anchors') / 100) return step
    return roll(step, 2) < 0.5 ? early : late
  }
  const first = anchor(4, 3, 5)
  const answer = anchor(10, 7, 8)
  const last = anchor(12, 11, 14)

  const levels = Array<number>(voices.length)
  let previous: number = kick
  let previousStep = -1
  for (let at = start; at < end; at++) {
    const step = at - start
    const left = end - at
    const adjacent = previousStep === step - 1
    const offbeat = step % 4 === 2
    const odd = step % 2 === 1
    const pickup = step + 1 === first || step + 1 === last
    const fixed = step === 0 || step === answer || step === first || step === last
    levels.fill(0)

    // Compose the full break before thinning it. Density can reveal new
    // strokes without moving any of the existing attacks or their accents.
    let lane: number = step === 0 || step === answer ? kick : snare
    let strength = 1.16
    let chance = 1
    let ghost = false
    if (!fixed) {
      const stick = roll(step, 3)
      if (left <= turn && roll(step, 4) < fill) {
        // A closing roll trades hands, then lands harder on the final tick.
        if (previous === snare && count > tom) lane = tom
        else if (count > rim && stick < 0.42) lane = rim
        else lane = previous === snare && stick < 0.55 ? kick : snare
        chance = 1 + (fill * (4 - left)) / 4
        strength = 1.15 - 0.12 * (left - 1)
      } else if (pickup || (odd && adjacent && previous === kick)) {
        ghost = true
        strength = 0.25 + 0.2 * stick
      } else {
        // Leave room after a stroke, then bias the reply toward the other hand.
        chance = (adjacent ? 0.22 : offbeat ? 0.94 : 0.59) + chaos * (odd ? 0.3 : -0.12)
        if (count > rim && stick < 0.18 + 0.2 * chaos) lane = rim
        else if (count > tom && stick > 0.93 - 0.12 * chaos) lane = tom
        else lane = previous === kick ? snare : kick
        strength = offbeat ? 0.96 : 0.8
      }
    }

    const rank = roll(step, 5) / chance
    if (fixed || rank < 1) {
      previous = lane
      previousStep = step
      if (fixed || (rank < density && (!ghost || roll(step, 6) < ghosts))) {
        levels[lane] = strength
      }
    }

    // Half-open offbeats and lighter intervening taps use a separate draw.
    if (count > closed) {
      const weight = odd ? 0.24 + 0.63 * chaos : offbeat ? 1.55 : 1.22 - 0.35 * chaos
      if (roll(step, 7) < density * weight) {
        const loose = count > open && (offbeat || left === 1) && roll(step, 8) < 0.38 + 0.33 * chaos
        levels[loose ? open : closed] = loose ? 0.91 : odd ? 0.47 : offbeat ? 0.82 : 0.68
      }
    }

    for (let i = 0; i < count; i++) {
      const edit = p[editKey(i, at)] ?? 0
      const level = levels[i]!
      if (edit < 0 || (!edit && !level)) continue
      const touch = level + (roll(step, 9 + i) - 0.5) * (0.1 + chaos * 0.18)
      const scale = ghost && i === snare ? level : 1 + (touch - 1) * accents
      const hit = edit || Math.max(1, Math.min(127, Math.round(velocity * scale)))
      notes.push({ at, length: Math.min(left, gate), note: voices[i]!.note, velocity: hit })
    }
  }
}

/** Straight sixteenths. Swing and channel routing belong to the host. */
export function generate(p: Patch, length: number, _input?: readonly Pulse[], bar = 0): Pulse[] {
  if (!Number.isSafeInteger(length) || length < 1) return []
  if (p.soundVersion && length < phrase) {
    const from = (bar * length) % phrase
    return generate(p, phrase)
      .map(hit => ({ ...hit, at: (hit.at + phrase - from) % phrase }))
      .filter(hit => hit.at < length)
      .sort((a, b) => a.at - b.at || a.note - b.note)
  }
  const notes: Pulse[] = []
  for (let start = 0; start < length; start += barSteps) playBar(p, start, length, notes)
  return notes.sort((a, b) => a.at - b.at || a.note - b.note)
}
