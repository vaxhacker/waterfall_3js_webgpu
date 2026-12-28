import { swungPosition } from './pulse-clock'
import { assignable } from './destinations'
import { logarithmicDial } from './dials'
import { pictureTarget } from './scene-detectors'
import { isInsert } from './insert-design'
import { mixerControls } from './mixer'
import { analog } from './analog-design'
import { outputEQControls } from './equalizer'
import { reverbControls } from './reverb-design'
import { returnEcho, returnHeads, returnReverb } from './return-design'
import { tape } from './tape-design'
import { glue } from './glue-design'
import { converter } from './converter-design'
import { limiter } from './limiter-design'
import { fieldMics } from './field-mic-design'
import { controls, type Parameter, type Settings } from './settings'

export const steps = 24
export const divisions = [1, 2, 3, 4, 6, 8] as const
export interface Lane {
  key: Parameter
  length: number
  low: number
  high: number
  glide: number
  muted: boolean
  values: readonly number[]
}
export interface Pattern {
  on: boolean
  // Keep the original sync, swing, start and offset fields for scene round trips.
  sync: boolean
  division: number
  swing: number
  start: number
  offset: number
  lanes: readonly [Lane, Lane]
}

// Use the picture router's non-musical destinations plus the mix and effect
// racks. A voice's strike, pitch or score can also be a numeric dial, so a
// new voice never becomes a destination merely by declaring its controls.
const processing = [mixerControls, analog.controls, outputEQControls, reverbControls,
  returnEcho.controls, returnHeads.controls, returnReverb.controls, tape.controls,
  glue.controls, converter.controls, limiter.controls, fieldMics.controls]
const color = new Set<string>(['audioCutoff', 'audioDrive', 'audioSynthTone', 'audioSynthSweep',
  'audioSynthPeak', 'audioSynthWidth', 'audioVowel', 'audioBellWidth', 'audioOrbit', 'audioDrift'] satisfies Parameter[])

export function target(key: unknown): key is Parameter {
  if (typeof key !== 'string' || !Object.hasOwn(controls, key) || !assignable(key as Parameter)) return false
  return pictureTarget(key) || color.has(key) || isInsert(key) || processing.some(group => Object.hasOwn(group, key))
}

export function initialPattern(): Pattern {
  const lane = (key: Parameter, low: number, high: number, glide: number, values: number[]): Lane =>
    ({ key, low, high, glide, length: steps, muted: false, values })
  return {
    on: false, sync: true, division: 4, swing: 0, start: 0, offset: 0,
    lanes: [
      lane('audioRoar', 22, 82, 12, [96,42,28,18, 72,40,24,55, 90,36,24,14, 76,34,44,68, 96,42,24,18, 68,34,56,78]),
      lane('mist', 18, 130, 100, [14,26,44,60, 75,88,96,100, 96,85,72,58, 43,30,20,14, 10,15,28,40, 48,42,28,18]),
    ],
  }
}

// Match the deck's sixteenths and subdivide each for 1/32. Quarter notes,
// eighth notes and straight triplets do not shift the shared downbeat.
type Clock = Pick<Settings, 'audioTempo' | 'audioSwing'>
export const stepSwing = (division: number, clock: Clock) =>
  division === 4 || division === 8 ? clock.audioSwing : 0

export function position(p: Pattern, clock: Clock, time: number, audioTick?: number) {
  const tick = audioTick ?? time * clock.audioTempo / 15
  const phase = swungPosition(tick, stepSwing(p.division, clock)) * p.division / 4
  const nearest = Math.round(phase)
  return Math.abs(phase - nearest) < 1e-8 ? nearest : phase
}

export function valueAt(lane: Lane, phase: number) {
  const step = Math.floor(phase), i = step % lane.length
  const previous = lane.values[(i + lane.length - 1) % lane.length]!
  const mix = lane.glide ? Math.min(1, (phase - step) * 100 / lane.glide) : 1
  const u = (previous + (lane.values[i]! - previous) * mix) / 100
  const { key, low, high } = lane
  const value = logarithmicDial(key) ? low * (high / low) ** u : low + (high - low) * u
  const [, min, max, increment] = controls[key]
  return Math.max(min, Math.min(max, increment === 1 ? Math.round(value) : value))
}

export function applyPattern(p: Pattern, clock: Clock, time: number, out: Settings, audioTick?: number) {
  const phase = position(p, clock, time, audioTick)
  for (const lane of p.lanes) if (!lane.muted) out[lane.key] = valueAt(lane, phase)
}

export function readPattern(input: unknown): Pattern | null {
  if (input === null) return null
  const invalid = () => Error('Invalid WF-24 pattern')
  function number(v: unknown, min: number, max: number) {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw invalid()
    return v
  }
  // Validate every lane in four-track development saves before importing A and B.
  // Never run automation the two-track panel cannot show or mute.
  const p = input as Omit<Pattern, 'lanes'> & { lanes: Lane[] }
  if (!p || typeof p.on !== 'boolean' || typeof p.sync !== 'boolean' || !divisions.some(d => d === p.division) ||
    !Array.isArray(p.lanes) || (p.lanes.length !== 2 && p.lanes.length !== 4)) throw invalid()
  const seen = new Set<Parameter>()
  const lanes = Array.from(p.lanes, (lane: Lane) => {
    if (!lane || !target(lane.key) || seen.has(lane.key) || typeof lane.muted !== 'boolean' ||
      !Number.isInteger(lane.length) || !Array.isArray(lane.values) || lane.values.length !== steps) throw invalid()
    seen.add(lane.key)
    const [, min, max] = controls[lane.key]
    return {
      key: lane.key, low: number(lane.low, min, max), high: number(lane.high, min, max), glide: number(lane.glide, 0, 100),
      length: number(lane.length, 1, steps), muted: lane.muted,
      values: Array.from(lane.values, v => number(v, 0, 100)),
    }
  })
  return {
    on: p.on, sync: p.sync, division: p.division, swing: number(p.swing, 0, 75),
    start: number(p.start, 0, Number.MAX_SAFE_INTEGER), offset: number(p.offset, 0, Number.MAX_SAFE_INTEGER),
    lanes: [lanes[0]!, lanes[1]!],
  }
}
