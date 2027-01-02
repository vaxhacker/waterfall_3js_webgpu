import { logarithmicDial } from '@waterfallsim/sdk/parameters/dials'
import { insertOwners } from '@waterfallsim/studio/scene/insert-design'
import { controls, type Parameter, type RouteRange } from '@waterfallsim/studio/scene/settings'

const unit = (v: number) => Math.min(1, Math.max(0, v))
// The detector already includes depth. Match the envelope shown in SC,
// then restore depth so that it still controls travel on every assignment.
function detectorLevel(range: RouteRange, signal: number, depth: number) {
  if (range.sourceMin === undefined) return Math.abs(signal)
  if (!depth) return 0
  const level = Math.abs(signal / depth) * 100
  return unit((level - range.sourceMin) / (range.sourceMax! - range.sourceMin)) * Math.abs(depth)
}

/** Depth is already applied to both source signals. Oscillators are bipolar,
 * the detector opens from silence. Reverse a route before shaping its curve. */
export function rangePosition(range: RouteRange, signal: number, mic: boolean, reverse: boolean, depth = 1) {
  let u = mic ? unit(detectorLevel(range, signal, depth) * range.scale) : unit(0.5 + 0.5 * signal * range.scale)
  // Reversing changes which end the curve flattens. For u = ¼ with a square law,
  // (1 − u)² = 9/16 while 1 − u² would give 15/16.
  if (reverse) u = 1 - u
  return u ** range.curve
}

// Relative routes store a fraction of the dial, not a target in dB or Q.
// Keep their original travel and stops when a wider EQ opens an old mix.
// Explicit endpoints and starting values outside those stops use the full dial.
const gain = [-18, 18] as const
const width = [.15, 16] as const
const stripWidth = [.2, 12] as const
const shape = [0, 8] as const
const steeperShape = [0, 10] as const
const engine = [0, 4] as const
// Original HD came after the five warmers that old routes sweep through.
const warmer = [0, 4] as const
// The phaser follows the six delay and chorus circuits.
const echo = [0, 6] as const
// The six cassette decks follow the seven recorders.
const recorder = [0, 6] as const
const trim = [-24, 6] as const
/** Lists that have grown since. Several full routes to the old last entry can
 * add up to a hair more than it, and still do not ask for a newer one. */
const grown = new Set<readonly number[]>([steeperShape, engine, warmer, echo, recorder])

const fieldOf = (key: string): string => insertOwners.get(key)?.key ?? key
function eqField(key: string) {
  const field = fieldOf(key)
  return field.startsWith('audioEq') || field.startsWith('chainEq') ? field : undefined
}

/** The part of a dial that a saved assignment measures its travel against.
 * EQ shapes, engines, warmers, echo circuits and recorders grow at the end of their lists. A knob, a pad or an
 * Octopus input set up on a shorter list must still pick the same entry. */
export function assignedRange(key: Parameter): readonly [min: number, max: number] {
  if (fieldOf(key) === 'audioWarmModel') return warmer
  if (fieldOf(key) === 'audioEchoMachine') return echo
  if (fieldOf(key) === 'audioTapeMachine') return recorder
  const field = eqField(key)
  if (field?.endsWith('Type')) return steeperShape
  if (field?.endsWith('Engine')) return engine
  const [, min, max] = controls[key]
  return [min, max]
}

function olderTravel(key: string, origin: number) {
  if (fieldOf(key) === 'audioWarmModel') return warmer
  if (fieldOf(key) === 'audioEchoMachine') return echo
  if (fieldOf(key) === 'audioTapeMachine') return recorder
  const field = eqField(key)
  if (!field) return
  if (field === 'audioEqTrim') return trim
  if (field.endsWith('Gain')) return gain
  if (field.endsWith('Q')) return key.endsWith('MidQ') ? stripWidth : width
  // Two steeper cuts came after the first nine shapes, then the other slopes.
  if (field.endsWith('Type')) return origin > shape[1] ? steeperShape : shape
  if (field.endsWith('Engine')) return engine
}

/** A held control, an oscillator and a detector move the same dial. */
export function relativeValue(key: Parameter, origin: number, delta: number, rest?: number, relativeRoom = true) {
  const [, low, high, step] = controls[key]
  const span = delta ? olderTravel(key, origin) : undefined
  const calibrated = span && origin >= span[0] && origin <= span[1] + (grown.has(span) ? 1e-9 : 0)
  const min = calibrated ? span[0] : low
  // The first 20 rooms belong to the original bank. A mapped range
  // or a newer room as the starting point unlocks the extended bank.
  const oldRoom = relativeRoom && origin <= 19 && (key === 'audioRoom' ||
    (key.startsWith('audioFx') && key.endsWith('Room')))
  const max = calibrated ? span[1] : oldRoom ? 19 : high
  const x = logarithmicDial(key) ? origin * (max / min) ** delta : origin + (max - min) * delta
  return Math.max(min, Math.min(max, step === 1 && x !== rest ? Math.round(x) : x))
}

// Absolute mappings share the destination proportionally. Keep the
// original value for any unused weight, then add relative modulation.
export function combineRoutes(key: Parameter, source: number, mapped: number, weight: number, delta: number, rangeMoves: boolean) {
  // A morph can be between slider steps. Rounding a neutral route would
  // move an arm even at zero depth or before a blocked picture detector.
  // Mapped is a sum of weighted dial values, even for a log dial. Two .75 routes
  // parked at .25× and 4× share the dial at 2.125×. A relative move then scales
  // this result by (max/min)^delta on a log dial.
  const origin = !rangeMoves ? source : weight > 1 ? mapped / weight : source * (1 - weight) + mapped
  return relativeValue(key, origin, delta, source, !weight)
}

export function rangeValue(key: Parameter, range: RouteRange, signal: number, mic: boolean, reverse: boolean, depth = 1) {
  const u = rangePosition(range, signal, mic, reverse, depth)
  // Interpolating log(min) + u log(max/min) puts the midpoint at the geometric
  // mean. From .25× to 4× that's 1×, a factor of four from either end.
  return logarithmicDial(key)
    ? range.min * (range.max / range.min) ** u
    : range.min + (range.max - range.min) * u
}

/** Predict an isolated detector route with the playback scale, polarity,
 * fractional rests and rounding, without advancing any clocks. */
export function detectorValue(key: Parameter, value: number, signal: number, amount: number, depth: number, range?: RouteRange) {
  if (!range) return combineRoutes(key, value, 0, 0, signal * amount, false)
  const target = rangeValue(key, range, signal, true, (depth < 0) !== (amount < 0), depth)
  const weight = Math.abs(amount)
  return combineRoutes(key, value, target * weight, weight, 0, weight > 0 && target !== value)
}
