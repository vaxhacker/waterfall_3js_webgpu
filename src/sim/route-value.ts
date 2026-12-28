import { logarithmicDial } from './dials'
import { controls, type Parameter, type RouteRange } from './settings'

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

// Absolute mappings share the destination proportionally. Keep the
// original value for any unused weight, then add relative modulation.
export function combineRoutes(key: Parameter, source: number, mapped: number, weight: number, delta: number, rangeMoves: boolean) {
  const [, min, ceiling, step] = controls[key]
  // Existing relative room routes were recorded over the 20 impulses.
  // Keep both the excursion and upper stop. An explicit range or a
  // network as the base selection can address the entire expanded bank.
  const legacyRoom = !weight && source <= 19 && (key === 'audioRoom' ||
    (key.startsWith('audioFx') && key.endsWith('Room')))
  const max = legacyRoom ? 19 : ceiling
  // A morph can be between slider steps. Rounding a neutral route would
  // move an arm even at zero depth or before a blocked picture detector.
  // Mapped is a sum of weighted dial values, even for a log dial. Two .75 routes
  // parked at .25× and 4× share the dial at 2.125×. A relative move then scales
  // this result by (max/min)^delta on a log dial.
  const origin = !rangeMoves ? source : weight > 1 ? mapped / weight : source * (1 - weight) + mapped
  const x = logarithmicDial(key) ? origin * (max / min) ** delta : origin + (max - min) * delta
  return Math.max(min, Math.min(max, step === 1 && x !== source ? Math.round(x) : x))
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
