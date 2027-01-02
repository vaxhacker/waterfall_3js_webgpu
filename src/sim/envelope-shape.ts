/** The form of one envelope, without whose it is. An LFO reads its strength
 * from it and the graph in LFO Studio draws it, so both always agree.
 *
 * Times are in seconds, `sustain` in percent and the three bends run from
 * −100 to 100. */
export interface EnvelopeShape {
  delay: number
  attack: number
  decay: number
  sustain: number
  hold: number
  release: number
  attackCurve: number
  decayCurve: number
  releaseCurve: number
}
export const envelopeDials = [
  'delay', 'attack', 'attackCurve', 'decay', 'decayCurve', 'sustain', 'hold', 'release', 'releaseCurve',
] as const satisfies readonly (keyof EnvelopeShape)[]

/** How strongly a full bend curves. At ±8 a slope is 98 % done, or 2 % done,
 * when half of its time has passed. More than that looks like a step. */
const steepest = 8 / 100

/** How much of a slope is done after this part of its time, both 0 to 1.
 * A positive bend starts fast and settles slowly, like a capacitor. */
export function bent(part: number, bend: number) {
  if (!bend) return part
  const k = steepest * bend
  return Math.expm1(-k * part) / Math.expm1(-k)
}

/** The bend with which a slope is done by `middle` at half of its time. This
 * turns `bent(.5, bend) = 1 / (1 + e^(−k / 2))` around. */
export function bendThrough(middle: number) {
  const within = Math.min(.999, Math.max(.001, middle))
  return Math.min(100, Math.max(-100, 2 * Math.log(within / (1 - within)) / steepest))
}

/** Seconds from the trigger to the end of the release. */
export const envelopeLength = (e: EnvelopeShape) => e.delay + e.attack + e.decay + e.hold + e.release

/** The level from 0 to 1, this many seconds after the trigger. */
export function envelopeLevel(e: EnvelopeShape, seconds: number) {
  const { attack, decay, release } = e, sustain = e.sustain / 100
  const since = seconds - e.delay
  if (since < 0) return 0
  // A straight slope multiplies before it divides, as it did before there
  // were bends. An older scene then gets the same number to the last bit.
  if (since < attack) return e.attackCurve ? bent(since / attack, e.attackCurve) : since / attack
  if (since < attack + decay) {
    const fall = 1 - sustain, spent = since - attack
    return 1 - (e.decayCurve ? fall * bent(spent / decay, e.decayCurve) : (fall * spent) / decay)
  }
  const left = Math.min(1, (envelopeLength(e) - seconds) / release)
  return sustain * (e.releaseCurve ? 1 - bent(1 - left, e.releaseCurve) : left)
}
