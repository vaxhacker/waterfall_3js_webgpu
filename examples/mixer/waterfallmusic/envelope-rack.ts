// Envelope Factory's part of a song: four envelopes that rise and fall when
// something starts them, and four followers that go with the level of a sound.
// It holds no connections. A dial takes one of these as its SC source, like any
// other, so amounts, ranges, undo and Explorer come with the dial.
//
// Everything here is a plain function of a song and a time. What has to listen
// while the song plays is in envelope-player.ts.
import {
  envelopeLanes,
  followerLanes,
  shapeLanes,
  type EnvelopeLane,
} from '@waterfallsim/studio/scene/envelope-lanes'
import { mixerBuses, type Bus } from '@waterfallsim/studio/scene/mixer'
import { channelNumbers } from '@waterfallmusic/sdk/devices/types'

/** What starts an envelope: every n sixteenths, every n bars, the notes on a MIDI
 * channel, or a follower that passes half of its travel. */
export type ShapeSource = `${'beat' | 'bar' | 'notes' | 'sound'}:${number}`
/** What a follower hears: the finished mix, the microphone or an audio channel. A channel
 * is read after its effects and ahead of its fader, so a muted one can still be followed. */
export type FollowerSource = 'Main' | 'Mic' | Bus

export const beatChoices = [1, 2, 4, 8] as const
export const barChoices = [1, 2, 4] as const

interface Dial {
  readonly label: string
  readonly value: number
  readonly min: number
  readonly max: number
  readonly unit: string
}
const dial = (label: string, value: number, min: number, max: number, unit: string): Dial =>
  ({ label, value, min, max, unit })

/** Times are milliseconds. An attack of 0 is at its peak at once. The rest have to take at
 * least 1 ms. Five seconds is about two bars at 90 BPM, enough for a slow swell. */
export const shapeDials = {
  attack: dial('Attack', 2, 0, 5000, 'ms'),
  hold: dial('Hold', 0, 0, 5000, 'ms'),
  decay: dial('Decay', 260, 1, 5000, 'ms'),
  sustain: dial('Sustain', 0, 0, 100, '%'),
  release: dial('Release', 180, 1, 5000, 'ms'),
  // Above 0 every stage starts fast and settles slowly, as a charging capacitor does.
  curve: dial('Curve', 40, -100, 100, '%'),
  /** How far a soft note lowers the peak. */
  velocity: dial('Velocity', 60, 0, 100, '%'),
} as const

/** `attack` and `release` are time constants: the level covers 63 % of the way in that time.
 * A mix peaks around a half, so 6 dB brings a loud one to the top. */
export const followerDials = {
  gain: dial('Gain', 6, -24, 48, 'dB'),
  attack: dial('Attack', 5, 0, 2000, 'ms'),
  release: dial('Release', 160, 0, 5000, 'ms'),
  low: dial('Low cut', 20, 20, 20000, 'Hz'),
  high: dial('High cut', 20000, 20, 20000, 'Hz'),
} as const

type ShapeDial = keyof typeof shapeDials
type FollowerDial = keyof typeof followerDials
export type Shape = { readonly from: ShapeSource } & Readonly<Record<ShapeDial, number>>
export type Follower = { readonly from: FollowerSource } & Readonly<Record<FollowerDial, number>>
export interface EnvelopeRack {
  readonly shapes: readonly Shape[]
  readonly followers: readonly Follower[]
}

const values = (dials: Readonly<Record<string, Dial>>) =>
  Object.fromEntries(Object.entries(dials).map(([key, { value }]) => [key, value]))
const shape = (from: ShapeSource, patch: Partial<Shape> = {}): Shape =>
  ({ from, ...(values(shapeDials) as Record<ShapeDial, number>), ...patch })
const follower = (from: FollowerSource, patch: Partial<Follower> = {}): Follower =>
  ({ from, ...(values(followerDials) as Record<FollowerDial, number>), ...patch })

/** All eight do something from the start: a pulse, a swell, a note envelope and one that
 * goes off with the drums, then the whole mix and its bass, mids and treble. */
export const defaultRack: EnvelopeRack = {
  shapes: [
    shape('beat:4'),
    shape('bar:1', { attack: 900, decay: 900 }),
    shape('notes:1', { sustain: 50 }),
    shape('sound:2', { decay: 320 }),
  ],
  followers: [
    follower('Main'),
    follower('Main', { high: 140, attack: 2, release: 120 }),
    follower('Main', { low: 300, high: 3000 }),
    // There is far less energy up there, so it needs more gain to move a dial as far.
    follower('Main', { low: 5000, gain: 18, attack: 2, release: 90 }),
  ],
}

/** Settings that go together. Every one fills the whole window. */
export const envelopePrograms: readonly { name: string; patch: EnvelopeRack }[] = [
  {
    name: 'Pump',
    patch: {
      ...defaultRack,
      // Down at once and back up over the beat. Map it with a negative amount.
      shapes: [
        shape('beat:4', { attack: 0, hold: 30, decay: 380, curve: -35 }),
        shape('beat:8', { attack: 0, hold: 60, decay: 760, curve: -35 }),
        ...defaultRack.shapes.slice(2),
      ],
    },
  },
  {
    name: 'Plucks',
    patch: {
      ...defaultRack,
      shapes: [
        shape('beat:1', { attack: 0, decay: 70, release: 40, curve: 60 }),
        shape('beat:2', { attack: 0, decay: 140, release: 80, curve: 60 }),
        shape('beat:4', { attack: 0, decay: 300, curve: 60 }),
        shape('notes:1', { attack: 0, decay: 180, release: 90, curve: 60, velocity: 100 }),
      ],
    },
  },
  {
    name: 'Slow tides',
    patch: {
      shapes: [
        shape('bar:1', { attack: 1000, decay: 1000, curve: 0 }),
        shape('bar:2', { attack: 2000, decay: 2000, curve: 0 }),
        shape('bar:4', { attack: 4000, decay: 4000, curve: 0 }),
        shape('notes:1', { attack: 700, sustain: 100, release: 2500, curve: 0, velocity: 30 }),
      ],
      followers: defaultRack.followers.map(row => ({ ...row, attack: 350, release: 1400 })),
    },
  },
]

// ── Reading a saved rack ────────────────────────────────────────────────

const part = (from: string) => from.split(':') as [string, string]
/** The number behind the colon. */
export const sourceNumber = (from: ShapeSource) => Number(part(from)[1])
export const sourceKind = (from: ShapeSource) => part(from)[0] as 'beat' | 'bar' | 'notes' | 'sound'

const shapeSources: ReadonlySet<unknown> = new Set<ShapeSource>([
  ...beatChoices.map(n => `beat:${n}` as const),
  ...barChoices.map(n => `bar:${n}` as const),
  ...channelNumbers.map(n => `notes:${n}` as const),
  ...followerLanes.map((_, i) => `sound:${i + 1}` as const),
])
const followerSources: ReadonlySet<unknown> = new Set<FollowerSource>([
  'Main',
  'Mic',
  ...mixerBuses.map(({ id }) => id),
])

function readRow<T>(value: unknown, sources: ReadonlySet<unknown>, dials: Readonly<Record<string, Dial>>) {
  const row = value as Record<string, unknown> | null
  const keys = Object.keys(dials)
  if (
    !row ||
    typeof row !== 'object' ||
    !sources.has(row.from) ||
    Object.keys(row).length !== keys.length + 1
  )
    throw TypeError('Invalid envelope')
  const out: Record<string, unknown> = { from: row.from }
  for (const key of keys) {
    const { min, max, label } = dials[key]!
    const n = row[key]
    if (typeof n !== 'number' || !Number.isFinite(n) || n < min || n > max)
      throw RangeError('Invalid ' + label)
    out[key] = n
  }
  return Object.freeze(out) as T
}

/** Checks everything and returns a copy that nobody can change. */
export function readRack(value: unknown): EnvelopeRack {
  const rack = value as Partial<EnvelopeRack> | null
  if (
    !rack ||
    typeof rack !== 'object' ||
    Object.keys(rack).length !== 2 ||
    !Array.isArray(rack.shapes) ||
    !Array.isArray(rack.followers) ||
    rack.shapes.length !== shapeLanes.length ||
    rack.followers.length !== followerLanes.length
  )
    throw TypeError('Invalid envelopes')
  return Object.freeze({
    shapes: Object.freeze(rack.shapes.map(row => readRow<Shape>(row, shapeSources, shapeDials))),
    followers: Object.freeze(
      rack.followers.map(row => readRow<Follower>(row, followerSources, followerDials)),
    ),
  })
}
// Both sides come from readRack, which writes the fields in one order.
export const sameRack = (a: EnvelopeRack, b: EnvelopeRack) =>
  a === b || JSON.stringify(a) === JSON.stringify(b)
export const freshRack = readRack(defaultRack)

/** What one source is set to. */
export function rowOf({ shapes, followers }: EnvelopeRack, lane: EnvelopeLane): Shape | Follower {
  return [...shapes, ...followers][envelopeLanes.indexOf(lane)]!
}
/** The same rack with one row changed. */
export function editRow(rack: EnvelopeRack, lane: EnvelopeLane, patch: Partial<Shape> | Partial<Follower>) {
  const edit = <T extends object>(rows: readonly T[], lanes: readonly number[]) =>
    rows.map((row, i) => (lanes[i] === lane ? { ...row, ...patch } : row))
  return readRack({ shapes: edit(rack.shapes, shapeLanes), followers: edit(rack.followers, followerLanes) })
}

// ── The shape itself ────────────────────────────────────────────────────

/** Something that starts an envelope and holds it. Seconds, and a MIDI velocity. */
export interface Hit {
  readonly start: number
  readonly end: number
  readonly velocity: number
}
/** One start, with the level it set out from and the peak it goes to. */
export interface Gate {
  readonly start: number
  readonly end: number
  readonly from: number
  readonly peak: number
}

/** From 0 to 1 while `x` goes from 0 to 1. At the ends of the dial the exponent is ±4, and
 * the first tenth of the time then covers a third of the way. */
function bend(x: number, curve: number) {
  if (x <= 0) return 0
  if (x >= 1) return 1
  const k = curve / 25
  return Math.abs(k) < 1e-3 ? x : Math.expm1(-k * x) / Math.expm1(-k)
}

/** The level `age` seconds after the start, for as long as it is held. */
function heldLevel({ attack, hold, decay, sustain, curve }: Shape, { from, peak }: Gate, age: number) {
  let ms = age * 1000
  if (ms < attack) return from + (peak - from) * bend(ms / attack, curve)
  ms -= attack + hold
  if (ms <= 0) return peak
  return peak + (peak * (sustain / 100) - peak) * bend(ms / decay, curve)
}

export function gateLevel(shape: Shape, gate: Gate, seconds: number) {
  if (seconds < gate.end) return heldLevel(shape, gate, seconds - gate.start)
  const last = heldLevel(shape, gate, gate.end - gate.start)
  return last * (1 - bend(((seconds - gate.end) * 1000) / shape.release, shape.curve))
}

/** Two notes of a chord can start a rounding error apart. A millisecond is far below what
 * anybody plays as two notes. */
const together = 0.001

/** One gate per start, in order. A new start takes off from where the last one was, so a
 * fast run never clicks, and a key that is still down keeps the envelope open. */
export function gatesOf(shape: Shape, hits: Iterable<Hit>): readonly Gate[] {
  const chords: { start: number; end: number; velocity: number }[] = []
  for (const hit of [...hits].sort((a, b) => a.start - b.start)) {
    const last = chords.at(-1)
    if (last && hit.start - last.start < together) {
      last.end = Math.max(last.end, hit.end)
      last.velocity = Math.max(last.velocity, hit.velocity)
    } else {
      const held = last && last.end > hit.start ? last.end : 0
      chords.push({ start: hit.start, end: Math.max(hit.end, held), velocity: hit.velocity })
    }
  }
  const gates: Gate[] = []
  for (const { start, end, velocity } of chords) {
    const last = gates.at(-1)
    gates.push({
      start,
      end,
      from: last ? gateLevel(shape, last, start) : 0,
      peak: 1 - (shape.velocity / 100) * (1 - velocity / 127),
    })
  }
  return gates
}

/** The level that these gates give at one moment. */
export function levelAt(shape: Shape, gates: readonly Gate[], seconds: number) {
  let low = 0
  let high = gates.length
  // The last gate that has started.
  while (low < high) {
    const middle = (low + high) >> 1
    if (gates[middle]!.start <= seconds) low = middle + 1
    else high = middle
  }
  const gate = gates[low - 1]
  return gate ? gateLevel(shape, gate, seconds) : 0
}

/** The starts of a beat or bar source around one moment, enough of them that an envelope
 * which never quite reaches zero has settled. Each one is held for half of its time.
 * Beats count from the start of each bar, so they stay with the song in an odd meter. */
export function gridHits(from: ShapeSource, seconds: number, bar: number, sixteenth: number): readonly Hit[] {
  const n = sourceNumber(from)
  const bars = sourceKind(from) === 'bar'
  const step = bars ? n * bar : n * sixteenth
  const span = bars ? step : bar
  // A nanosecond. The same downbeat can come out of two different sums.
  const here = Math.floor((seconds + 1e-9) / span)
  const hits: Hit[] = []
  for (let lap = Math.max(0, here - 2); lap <= here; lap++)
    for (let at = 0; at < span - 1e-9; at += step) {
      const start = lap * span + at
      if (start > seconds + 1e-9) break
      hits.push({ start, end: start + step / 2, velocity: 127 })
    }
  return hits
}
