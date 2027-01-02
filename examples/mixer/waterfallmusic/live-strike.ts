// One live note on one channel, from its notes to its sound.
//
// Everything it needs is in the `Strike`, so the page and a channel worker can both
// render it. The page does so for quick instruments, where a worker gains nothing.

import { blendSeam, renderStrike } from '@waterfallmusic/sdk/devices/audio'
import { chainDevice } from '@waterfallmusic/sdk/devices/bank'
import type { Score, Stereo } from '@waterfallmusic/sdk/devices/types'
import type { MidiChain } from '@waterfallmusic/sdk/midi-effects'

export interface Strike {
  chain: MidiChain
  score: Score
  /** Concert pitch in Hz. */
  tuning: number
  /** The length of the sound in seconds, and how much to render for it. Beat effects need whole bars. */
  seconds: number
  whole: number
  /** How many seconds the key was down. As long as the sound if it stays down. */
  held: number
  /** What WF-33 plays on this channel, for the effects behind it. */
  receiver?: Stereo
}
export type Struck = { channel: number; rate: number; sustain?: { start: number; end: number } } & Stereo

// A sustained, single gate can outlast the finite renderer. Keep its attack
// intact and join the settled section with the device renderer's crossfade.
// Never repeat a sequence, a drum sample or a tail fading into silence.
function sustain(voice: Struck, score: Score, chain: MidiChain) {
  const { left, right, rate } = voice
  const [note] = score.notes
  if (
    !note ||
    score.notes.length !== 1 ||
    note.at ||
    (note.length * 15 * rate) / score.tempo < left.length - 1
  )
    return
  if (chain.order.some(id => chainDevice(id)?.id === 'legowelt' && !chain.bypassed.includes(id))) return
  const end = left.length - Math.round(0.025 * rate)
  const start = Math.floor(end / 2)
  const step = Math.floor((end - start) / 8)
  if (step < 0.04 * rate) return
  let floor = Infinity
  let peak = 0
  for (let block = 0; block < 8; block++) {
    const at = start + block * step
    let power = 0
    for (let i = at; i < at + step; i++) power += left[i]! ** 2 + right[i]! ** 2
    peak = Math.max(peak, power)
    floor = Math.min(floor, power)
  }
  if (floor < step * 1e-9 || floor < peak / 4) return
  const prefix = (n: number) => ({ left: left.subarray(0, n), right: right.subarray(0, n) })
  blendSeam(prefix(start), prefix(end), Math.round(0.045 * rate))
  voice.sustain = { start: start / rate, end: end / rate }
}

// A sound can go on where its buffer ends. It fades over the last quarter
// second instead of stopping there.
function ease({ left, right, rate }: Struck) {
  const count = Math.min(left.length, Math.round(0.25 * rate))
  for (const side of [left, right])
    for (let i = 0; i < count; i++) {
      const at = side.length - 1 - i
      side[at] = (side[at]! * i) / count
    }
}

/** Undefined if the channel stays silent. It can still play at key-up, as Reed Gate does. */
export function strike({ chain, score, tuning, seconds, whole, held, receiver }: Strike) {
  const receive =
    receiver &&
    ((to: Stereo) => {
      to.left.set(receiver.left)
      to.right.set(receiver.right)
    })
  const voice: Struck | undefined = renderStrike(chain, score, whole, tuning, receive)
  if (!voice) return
  if (whole > seconds) {
    const size = Math.ceil(seconds * voice.rate)
    voice.left = voice.left.slice(0, size)
    voice.right = voice.right.slice(0, size)
  }
  if (!voice.left.some(Boolean) && !voice.right.some(Boolean)) return
  if (held >= seconds) sustain(voice, score, chain)
  if (held < seconds || (whole > seconds && !voice.sustain)) ease(voice)
  return voice
}
