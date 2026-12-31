import type { halfBand } from '@waterfallsim/studio/scene/half-band'

/**
 * Add only the extra harmonics of one band to the already oversampled sum.
 * Both paths use the same filters and interpolated gains. A clean band costs
 * no per-sample work and re-enters with a slew from zero.
 */
export function bandBend(
  rate: number, times: number, span: number, half: typeof halfBand, narrow: Float64Array, wide: Float64Array,
) {
  const first = half(narrow), second = half(wide)
  const raw = new Float64Array(span), middle = new Float64Array(2 * span), fast = new Float64Array(times * span)
  const move = -Math.expm1(-span / (.022 * rate))
  let db = 0, goal = 0, amount = 0, active = false
  // The last sample and its root, for Original HD
  const held = new Float64Array([0, 1])
  const power = (drive: number) => 10 ** (drive / 10) - 1
  function clear() {
    active = false
    first.clear()
    second.clear()
    held[0] = 0
    held[1] = 1
    // Sleep empties the interpolators. The knobs are still where the
    // player left them. No message arrives to set them again on wake.
    // Start the next transient with the full bend, as for a new board.
    db = goal
    amount = power(goal)
  }
  function set(value: number, quiet: boolean) {
    goal = value
    if (quiet) {
      db = goal
      amount = power(db)
    }
  }
  function add(
    source: Float64Array, wet: Float64Array, frames: number,
    before: number, after: number, share: number, change: number, clean = 0, dClean = 0,
  ) {
    if (!goal && !db) {
      if (active) clear()
      return
    }
    active = true
    for (let i = 0; i < frames; i++) {
      const t = (i + 1) / frames
      raw[i] = source[i]! * (before + t * (after - before)) * (share + t * change)
    }
    if (times === 4) {
      first.up(raw, 0, frames, middle)
      second.up(middle, 0, 2 * frames, fast)
    } else second.up(raw, 0, frames, fast)
    const length = frames * times
    db = Math.abs(goal - db) < .0001 ? goal : db + move * (goal - db)
    const end = power(db), step = (end - amount) / length
    let bend = amount
    if (clean || dClean) {
      // The mean of the bend on the way from the last sample, see warmStage.
      let last = held[0]!, root = held[1]!
      for (let i = 0; i < length; i++) {
        bend += step
        const x = fast[i]!, open = clean + i * dClean, whole = open === 1, from = whole ? last : x + open * (last - x)
        const start = whole ? root : Math.sqrt(1 + bend * from * from)
        root = Math.sqrt(1 + bend * x * x)
        wet[i] = wet[i]! + (x + from) * (1 / (start + root) - .5)
        last = x
      }
      held[0] = last
      held[1] = root
    } else for (let i = 0; i < length; i++) {
      bend += step
      const x = fast[i]!
      wet[i] = wet[i]! + (x / Math.sqrt(1 + bend * x * x) - x)
    }
    amount = end
  }
  return { add, set, clear }
}
