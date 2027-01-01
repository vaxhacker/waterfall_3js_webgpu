import type { StepSequence } from '@waterfallmusic/sdk/sequence'
import type { Stereo } from '@waterfallmusic/sdk/devices/types'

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
 * rounded off, and what is above that is held there. `panGuard` has the same
 * curve for the instruments that play live. */
export function belowFullScale(sample: number) {
  const size = Math.min(1, Math.abs(sample))
  const over = size - 0.94
  return over > 0 ? Math.sign(sample) * (size - (over * over) / (2 * 0.06)) : sample
}

/** Place a MIDI pan controller from 0 to 127, where 64 is the center. */
export const midiPan = (value: number) => panGains((value - 64) / (value < 64 ? 64 : 63))

/** Apply moving MIDI CC gain and pan in place, or add one instrument
 * to the channel. Ramp across each control tick so long notes stay smooth.
 * A part with its own CC11 curve has already played that expression. */
export function mixChannel(
  sequence: StepSequence,
  channel: number,
  rate: number,
  output: Stereo,
  input?: Stereo,
  includeExpression = true,
) {
  const source = input ?? output
  const gains = (frame: number) => {
    const { volume, expression, pan } = sequence.channel(channel, true, sequence.songTime(frame / rate))
    const gain = (volume * (includeExpression ? expression : 127)) / (127 * 127)
    const { left, right } = midiPan(pan)
    return [gain * left[0], gain * right[0], gain * left[1], gain * right[1], pan !== 64] as const
  }
  const stride = Math.max(1, Math.round(rate / 60))
  let from = gains(0)
  for (let start = 0; start < output.left.length; start += stride) {
    const end = Math.min(output.left.length, start + stride)
    const to = gains(end)
    const moved = from[4] || to[4]
    for (let i = start; i < end; i++) {
      const x = (i - start) / (end - start)
      const l = source.left[i]!
      const r = source.right[i]!
      const a = l * (from[0] + x * (to[0] - from[0])) + r * (from[1] + x * (to[1] - from[1]))
      const b = l * (from[2] + x * (to[2] - from[2])) + r * (from[3] + x * (to[3] - from[3]))
      if (input) {
        output.left[i] = output.left[i]! + (moved ? belowFullScale(a) : a)
        output.right[i] = output.right[i]! + (moved ? belowFullScale(b) : b)
      } else {
        output.left[i] = a
        output.right[i] = b
      }
    }
    from = to
  }
}
