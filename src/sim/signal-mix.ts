import { controlOwner } from '@waterfallsim/studio/scene/control-owner'
import { channels, type Channel } from '@waterfallsim/studio/scene/setting-options'
import { isPictureLane, ownSource, scoreSource, sensorIndex } from '@waterfallsim/studio/scene/scene-signals'
import type { ChainLane, LfoClock, Settings } from '@waterfallsim/studio/scene/settings'

export const mixModes = ['Mix', 'Add', 'Subtract', 'Multiply'] as const
export const sourceLimit = 3
export type MixLane = ChainLane | 0 | Channel | 'Manual'
export interface MixSource {
  readonly lane: MixLane
  readonly weight: number
  readonly mute: boolean
  readonly attack: number
  readonly release: number
  readonly manual: number
}
export interface SignalMix {
  readonly sources: readonly MixSource[]
  readonly mode: typeof mixModes[number]
  readonly solo: number
  readonly bypass: boolean
}
export const emptyMix: SignalMix = { sources: [], mode: 'Mix', solo: -1, bypass: false }
export const mixSource = (lane: MixLane, weight = 100): MixSource =>
  ({ lane, weight, attack: 0, release: 0, manual: 50, mute: false })

/** Only persisted detector IDs are legal. Gaps between the score and scene
 * banks are reserved, and a disconnected physical input is still a valid patch. */
export function readMix(value: unknown): SignalMix {
  const invalid = () => Error('Invalid signal mix')
  const check = (v: number, limit: number) => {
    if (!Number.isFinite(v) || v < 0 || v > limit) throw invalid()
    return v
  }
  if (!value || typeof value !== 'object') throw invalid()
  const { mode, bypass, solo, sources } = value as SignalMix
  if (!Array.isArray(sources) || sources.length > sourceLimit || !mixModes.includes(mode) ||
    typeof bypass !== 'boolean' || !Number.isInteger(solo) || solo < -1 || solo >= sources.length) throw invalid()
  return { mode, bypass, solo, sources: Array.from(sources, (row: MixSource) => {
    if (!row || typeof row !== 'object' || typeof row.mute !== 'boolean') throw invalid()
    const { lane, weight, mute, manual, attack, release } = row
    if (typeof lane === 'number' ? !Number.isInteger(lane) || (lane < 0 || lane > 3) &&
      sensorIndex(lane) < 0 && !ownSource(lane) : lane !== 'Manual' && !channels.includes(lane)) throw invalid()
    return { lane, weight: check(weight, 100), mute, attack: check(attack, 5000),
      release: check(release, 5000), manual: check(manual, 100) }
  }) }
}

export const mixTimed = (mix?: SignalMix) =>
  !!mix?.sources.some(({ lane }) => typeof lane === 'number' && scoreSource(lane))

export const contributing = (mix: SignalMix, index: number) =>
  mix.solo < 0 ? !mix.sources[index]?.mute : mix.solo === index

const unit = (v: number) => Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0

/** Subtract starts at the first audible row. A silent but connected row
 * still gates Multiply. Muting it takes it out of the calculation entirely.
 * Undefined releases a destination to the scene, unlike a real zero. */
export function combineSignals(mix: SignalMix, values: readonly number[], pictures = true) {
  let sum = 0, total = 0, first = true
  for (const [i, row] of mix.sources.entries()) {
    if (!contributing(mix, i) || (!pictures && typeof row.lane === 'number' && isPictureLane(row.lane))) continue
    const weight = row.weight / 100, scaled = unit(values[i] ?? 0) * weight
    total += weight
    sum = first ? scaled : mix.mode === 'Multiply' ? sum * scaled : mix.mode === 'Subtract' ? sum - scaled : sum + scaled
    first = false
  }
  if (first) return undefined
  return unit(mix.mode === 'Mix' && total ? sum / total : sum)
}

export interface MixReading {
  readonly values: readonly number[]
  readonly value: number | undefined
  readonly safe: number | undefined
  readonly time: number
}

interface Envelope extends MixReading { mix: SignalMix }
// The transport, simulation and audio lookahead can visit different times
// on the same deck. Keep follower state out of the scene and out of saves.
const followers = new WeakMap<object, WeakMap<Settings, Envelope>>()
// Copies and materialized views of a frame retain its sampled clock.
const readings = new WeakMap<LfoClock, MixReading>()
export const mixReading = (frame: Settings) => readings.get(frame.lfoClock)

/** Dragging a weight or changing an endpoint creates a new Settings
 * object. Carry the followers through that edit only, never between deck
 * visits. A replacement lane must start clean, especially after a picture. */
export function carryMix(base: Settings, next: Settings, clock: object) {
  const runs = followers.get(clock), mix = next.octopus?.mix
  if (!runs || !mix) return
  const old = runs.get(controlOwner(base))
  if (!old || old.mix !== base.octopus?.mix) return
  const values = mix.sources.map(({ lane }, i) => old.mix.sources[i]?.lane === lane ? old.values[i] ?? 0 : 0)
  runs.set(next, { ...old, mix, values })
}

export function sampleMix(base: Settings, frame: Settings, mix: SignalMix, time: number, clock: object,
  interval: number, signals: readonly number[], read: (id: ChainLane | 0) => number) {
  let runs = followers.get(clock)
  if (!runs) {
    runs = new WeakMap()
    followers.set(clock, runs)
  }
  const owner = controlOwner(base)
  const previous = runs.get(owner)
  // Physics revisits the last control tick after a fractional render.
  // Do not reset a long attack or integrate that interval twice.
  const prior = previous?.mix === mix && previous.time <= time + interval + 1e-10 ? previous : undefined
  const values = mix.sources.map(({ lane, manual, attack, release }, i) => {
    const raw = unit(typeof lane === 'number' ? read(lane) : lane === 'Manual' ? manual / 100 :
      (1 + (signals[channels.indexOf(lane)] ?? 0)) / 2)
    // Attack and release are exponential time constants in ms. Zero lets
    // already-shaped Sens0R and score lanes pass sample-for-sample.
    const before = prior?.values[i] ?? 0
    const ms = raw > before ? attack : release
    if (!ms) return raw
    const elapsed = prior ? Math.max(0, time - prior.time) : 0
    return before + (raw - before) * -Math.expm1(-1000 * elapsed / ms)
  })
  // Recompute the whole formula for protected targets. Subtracting a
  // picture's final contribution would leak it via normalization or gating.
  const reading = { mix, time, values, value: combineSignals(mix, values), safe: combineSignals(mix, values, false) }
  if (!prior || time >= prior.time) runs.set(owner, reading)
  readings.set(frame.lfoClock, reading)
}
