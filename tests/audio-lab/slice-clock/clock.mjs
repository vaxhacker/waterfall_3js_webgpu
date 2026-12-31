// Offline timing hypotheses. The caller provides the transport frame and step pulses.
function integer(value, min, max, name) {
  if (!Number.isSafeInteger(value) || value < min || value > max) throw RangeError(name)
  return value
}

const count = n => integer(n, 2, 32, 'steps must be 2 through 32')

/** A step can be held while the effect lanes advance independently.
 * Clock phase is an integer numerator with the cycle length as denominator.
 * This keeps the subdivision boundaries exact even on uneven grids. */
export class SliceClock {
  #length
  #steps
  #offset = 0
  #pending
  #lastChange = 0

  constructor(cycleFrames, steps) {
    this.#length = integer(cycleFrames, 1, 2 ** 40, 'cycleFrames')
    this.#steps = count(steps)
  }

  queueSteps(steps) {
    this.#pending = count(steps)
  }

  #position(frame) {
    return integer(frame, this.#lastChange, Number.MAX_SAFE_INTEGER, 'frame before last change') % this.#length
  }

  pulse(frame) {
    const position = this.#position(frame)
    if (this.#pending === undefined) return
    // Preserve the old phase at this frame, even after several changes.
    const shift = position * (this.#steps - this.#pending)
    this.#offset = (this.#offset + shift + 32 * this.#length) % this.#length
    this.#steps = this.#pending
    this.#lastChange = frame
    this.#pending = undefined
  }

  read(frame, { held = null, link = false, relock = false, gate = 1, repeats = 1 } = {}) {
    const length = this.#length
    const position = this.#position(frame) * this.#steps
    const step = 1 + Math.floor(position / length)
    if (held !== null) integer(held, 1, this.#steps, 'held step')
    integer(repeats, 1, 32, 'repeats')
    if (!Number.isFinite(gate) || gate < 0 || gate > 1) throw RangeError('gate')
    const linked = held !== null && link
    const offset = linked && !relock ? this.#offset : 0
    const phase = ((position + offset) % length) / length
    return {
      step,
      sourceStep: held ?? step,
      laneStep: linked ? held : step,
      phase,
      open: phase < gate,
      // Locked to the transport, even when the gate follows a continuous ramp.
      repeatPhase: ((position * repeats) % length) / length,
    }
  }
}

/** Steady-state low and high gains if each edge restarts a linear ramp
 * from the gain reached on the preceding edge. Durations share one unit. */
export function gateRange(on, off, ramp) {
  if (![on, off, ramp].every(Number.isFinite) || on <= 0 || off <= 0 || ramp < 0) {
    throw RangeError('expected positive on/off durations and a nonnegative ramp')
  }
  if (ramp === 0) return { low: 0, high: 1 }
  const rise = Math.min(1, on / ramp)
  const fall = Math.min(1, off / ramp)
  const high = rise / (rise + fall - rise * fall)
  return { low: high * (1 - fall), high }
}
