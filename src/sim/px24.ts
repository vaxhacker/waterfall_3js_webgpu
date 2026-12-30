import { wasDryMix } from '@waterfallsim/studio/scene/legacy'
import { assignable, manualInput } from '@waterfallsim/studio/scene/destinations'
import { logarithmicDial } from '@waterfallsim/sdk/parameters/dials'
import { pictureTarget } from '@waterfallsim/studio/scene/scene-detectors'
import { isInsert } from '@waterfallsim/studio/scene/insert-design'
import { mixerControls } from '@waterfallsim/studio/scene/mixer'
import { analog } from '@waterfallsim/studio/scene/analog-design'
import { outputEQControls } from '@waterfallsim/sdk/audio/eq/bands'
import { reverbControls } from '@waterfallsim/studio/scene/reverb-design'
import { returnEcho, returnHeads, returnReverb } from '@waterfallsim/studio/scene/return-design'
import { tape } from '@waterfallsim/studio/scene/tape-design'
import { glue } from '@waterfallsim/studio/scene/glue-design'
import { converter } from '@waterfallsim/studio/scene/converter-design'
import { outputOwners } from '@waterfallsim/studio/scene/master-output'
import { fieldMics } from '@waterfallsim/studio/scene/field-mic-design'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'

export const steps = 24
export const divisions = [1, 2, 3, 4, 6, 8] as const
export interface Lane {
  key: Parameter
  length: number
  low: number
  high: number
  glide: number
  muted: boolean
  /** A retired destination keeps its rhythm but stays muted until mapped again. */
  unassigned?: true
  /** Apply the destination's existing SC and LFO settings around each step. */
  layered?: boolean
  values: readonly number[]
}
export interface Pattern {
  on: boolean
  sync: boolean
  division: number
  start: number
  offset: number
  lanes: readonly [Lane, Lane]
}

// Use the picture router's non-musical destinations plus the mix and effect
// racks. A voice's strike, pitch or score can also be a numeric dial, so a
// new voice never becomes a destination merely by declaring its controls.
const processing = [mixerControls, analog.controls, outputEQControls, reverbControls,
  returnEcho.controls, returnHeads.controls, returnReverb.controls, tape.controls,
  glue.controls, converter.controls, fieldMics.controls]
const color = new Set<string>(['audioSynthTone', 'audioSynthSweep',
  'audioSynthPeak', 'audioSynthWidth', 'audioVowel', 'audioBellWidth', 'audioDrift'] satisfies Parameter[])

export function target(key: unknown): key is Parameter {
  if (typeof key !== 'string' || !Object.hasOwn(controls, key) || !assignable(key as Parameter)) return false
  return pictureTarget(key) || color.has(key) || isInsert(key) || outputOwners.has(key) || processing.some(group => Object.hasOwn(group, key))
}

export function initialPattern(): Pattern {
  const lane = (key: Parameter, low: number, high: number, glide: number, values: number[]): Lane =>
    ({ key, low, high, glide, length: steps, muted: false, values })
  return {
    on: false, sync: false, division: 4, start: 0, offset: 0,
    lanes: [
      lane('audioRoar', 22, 82, 12, [96,42,28,18, 72,40,24,55, 90,36,24,14, 76,34,44,68, 96,42,24,18, 68,34,56,78]),
      lane('mist', 18, 130, 100, [14,26,44,60, 75,88,96,100, 96,85,72,58, 43,30,20,14, 10,15,28,40, 48,42,28,18]),
    ],
  }
}

// Position in straight steps, independent of water speed, frame rate and
// the presence of an audio device. A scene restart resets the downbeat.
function straight(p: Pattern, tempo: number, time: number) {
  return time + 1e-9 < p.start ? time * tempo * p.division / 60
    : p.offset + Math.max(0, time - p.start) * tempo * p.division / 60
}

// A saved tempo edit marks one simulation's time. A fresh simulation
// starts on the downbeat. Undo on a running visit keeps its own anchor.
export function onPatternClock(pattern: Pattern | null, live?: Pattern | null) {
  const start = live?.start ?? 0, offset = live?.offset ?? 0
  return pattern && (pattern.start !== start || pattern.offset !== offset) ? { ...pattern, start, offset } : pattern
}

export function retimePattern(base: Settings, next: Settings, time: number) {
  const p = base.px24, q = next.px24
  if (p?.on && q?.on && !q.sync && (base.audioTempo !== next.audioTempo || p.division !== q.division))
    next.px24 = { ...q, start: time, offset: straight(p, base.audioTempo, time) }
}

// Only straight sixteenths and their subdivisions follow the transport's
// alternating long and short spans. Keep even beats and triplets straight.
export function stepSwing(division: number, swing: number) {
  return division === 4 || division === 8 ? swing : 0
}

// Sync uses the same straight sixteenth-note clock as the sound studio.
// A silent scene still has a timeline, so visual lanes work without sound.
export function position(p: Pattern, tempo: number, time: number, audioTick?: number, swing = 0) {
  const tick = p.sync ? (audioTick ?? time * tempo / 15) * p.division / 4 : straight(p, tempo, time)
  // Catch-up can extrapolate back before the first audible pulse. Hold
  // the downbeat there instead of indexing a lane with a negative step.
  if (!Number.isFinite(tick) || tick <= 0) return 0
  const width = p.division === 8 ? 2 : 1
  const pair = Math.floor(tick / (2 * width)) * 2 * width
  const part = (tick - pair) / width, split = 1 + stepSwing(p.division, swing) / 100
  const phase = pair + width * (part < split ? part / split : 1 + (part - split) / (2 - split))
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

export function applyPattern(p: Pattern, tempo: number, time: number, out: Settings, audioTick?: number, swing = out.audioSwing) {
  const phase = position(p, tempo, time, audioTick, swing)
  for (const lane of p.lanes) if (!lane.muted && !manualInput(lane.key)) out[lane.key] = valueAt(lane, phase)
}

export function readPattern(input: unknown): Pattern | null {
  if (input === null) return null
  const invalid = () => Error('Invalid PX-24 pattern')
  function number(v: unknown, min: number, max: number) {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) throw invalid()
    return v
  }
  // Pre-1.24 patterns carried their own swing. Accept old saves without
  // importing that clock into the transport or keeping a second timing source.
  if (input && typeof input === 'object' && 'swing' in input) number(input.swing, 0, 75)
  // Validate every lane in four-track development saves before importing A and B.
  // Never run automation the two-track panel cannot show or mute.
  type SavedLane = Omit<Lane, 'key'> & { key: string }
  const p = input as Omit<Pattern, 'lanes'> & { lanes: SavedLane[] }
  if (!p || typeof p.on !== 'boolean' || typeof p.sync !== 'boolean' || !divisions.some(d => d === p.division) ||
    !Array.isArray(p.lanes) || (p.lanes.length !== 2 && p.lanes.length !== 4)) throw invalid()
  const seen = new Set<string>()
  const reserved = new Set(p.lanes.slice(0, 2).map(l => l?.key))
  const lanes = Array.from(p.lanes, (lane, i): Lane => {
    if (!lane || seen.has(lane.key) || typeof lane.muted !== 'boolean' ||
      !Number.isInteger(lane.length) || !Array.isArray(lane.values) || lane.values.length !== steps) throw invalid()
    seen.add(lane.key)
    const rhythm = {
      glide: number(lane.glide, 0, 100), length: number(lane.length, 1, steps),
      values: Array.from(lane.values, v => number(v, 0, 100)),
    }
    if (wasDryMix(lane.key)) {
      const [min, max]: [number, number] = lane.key === 'audioCutoff' ? [250, 18000] : [0, 100]
      number(lane.low, min, max)
      number(lane.high, min, max)
      // Keep the sequence for remapping, muted. Don't overwrite the other
      // lane or let an old range start driving an unrelated parameter.
      const free = initialPattern().lanes.find(l => i >= 2 || !reserved.has(l.key))
      if (!free) throw invalid()
      reserved.add(free.key)
      return { ...free, ...rhythm, muted: true, unassigned: true }
    }
    if (!target(lane.key)) throw invalid()
    const [, min, max] = controls[lane.key]
    if (lane.layered !== undefined && typeof lane.layered !== 'boolean') throw invalid()
    if (lane.unassigned !== undefined && (lane.unassigned !== true || !lane.muted)) throw invalid()
    return {
      key: lane.key, low: number(lane.low, min, max), high: number(lane.high, min, max), ...rhythm,
      muted: lane.muted, ...(lane.layered && { layered: true }), ...(lane.unassigned && { unassigned: true }),
    }
  })
  return {
    on: p.on, sync: p.sync, division: p.division,
    start: number(p.start, 0, Number.MAX_SAFE_INTEGER), offset: number(p.offset, 0, Number.MAX_SAFE_INTEGER),
    lanes: [lanes[0]!, lanes[1]!],
  }
}
