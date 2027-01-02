/** How much of each input reaches each side: [left, right] for a left input,
 * then for a right input. */
export interface PanGains {
  readonly left: readonly [left: number, right: number]
  readonly right: readonly [left: number, right: number]
}

/** Pan a stereo sound as the audio mixer's strips do, from -1 to 1. Center
 * is transparent. Toward one side, only the opposite input turns into that
 * speaker, so a sound recorded on one side never goes silent.
 * @see https://www.w3.org/TR/webaudio-1.0/#stereopanner-algorithm */
export function panGains(position: number): PanGains {
  const pan = Math.max(-1, Math.min(1, position))
  const angle = (Math.abs(pan) * Math.PI) / 2
  const kept = Math.abs(pan) === 1 ? 0 : Math.cos(angle)
  const moved = Math.sin(angle)
  return pan > 0 ? { left: [kept, moved], right: [0, 1] } : { left: [1, 0], right: [moved, kept] }
}

/** Place a finished stereo render, in the buffers it is already in. */
export function placeStereo(left: Float32Array, right: Float32Array, placed: PanGains) {
  for (let i = 0; i < left.length; i++) {
    const l = left[i]!,
      r = right[i]!
    left[i] = l * placed.left[0] + r * placed.right[0]
    right[i] = l * placed.left[1] + r * placed.right[1]
  }
}

/** Two sides of one instrument can add up to twice its ceiling on one speaker.
 * Everything up to 0.94 stays as it is. The last 6% before full scale is
 * rounded off, and what is above that is held there. */
export function belowFullScale(sample: number) {
  const size = Math.min(1, Math.abs(sample))
  const over = size - 0.94
  return over > 0 ? Math.sign(sample) * (size - (over * over) / (2 * 0.06)) : sample
}

/** The same as a node, in steps of a thousandth. Web Audio holds the ends of the
 * curve for peaks outside of them. */
export function panGuard(ctx: BaseAudioContext) {
  const guard = ctx.createWaveShaper()
  guard.curve = Float32Array.from({ length: 2001 }, (_, i) => belowFullScale((i - 1000) / 1000))
  return guard
}

/** A MIDI pan controller from 0 to 127 as a position from -1 to 1, with 64 in the center. */
export const midiPosition = (value: number) => (value - 64) / (value < 64 ? 64 : 63)
export const midiPan = (value: number) => panGains(midiPosition(value))
