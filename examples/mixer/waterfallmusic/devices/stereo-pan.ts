import { soundVersion } from '@waterfallmusic/sdk/devices/types'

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

/** How WF-33, the sampler and the rendered devices panned up to 1.28, from
 * -1 to 1. The opposite side only gets quieter and never moves across. */
export function balanceGains(position: number): PanGains {
  const pan = Math.max(-1, Math.min(1, position))
  return { left: [Math.min(1, 1 - pan), 0], right: [0, Math.min(1, 1 + pan)] }
}

/** Place a MIDI pan controller from 0 to 127, where 64 is the center. A song
 * saved before sound versions has version 0 and keeps its old balance. */
export function midiPan(value: number, version: number = soundVersion.value) {
  const position = (value - 64) / (value < 64 ? 64 : 63)
  return version ? panGains(position) : balanceGains(position)
}
