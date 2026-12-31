import { pcm } from '@waterfallmusic/sdk/devices/recordings'
import type { Source } from '@waterfallmusic/sdk/devices/types'

// Pad numbers are stored in songs. Decode each short take once, independent
// of the audio context, the sampler and any other channel's settings.
const decoded: Source[] = []
export function recording(pad: number): Source {
  const index = pad - 1
  if (decoded[index]) return decoded[index]!
  if (!pcm[index]) throw new RangeError('Unknown rack sound')
  const bytes = atob(pcm[index]!)
  const left = new Float32Array(bytes.length / 2)
  for (let i = 0; i < left.length; i++) {
    const word = bytes.charCodeAt(2 * i) | (bytes.charCodeAt(2 * i + 1) << 8)
    left[i] = ((word << 16) >> 16) / 32768
  }
  const take = Object.freeze({ id: 'pad-' + pad, left, right: left, rate: 32000 })
  decoded[index] = take
  return take
}

// Reads a take packed without loss by build/legowelt-pads.mjs, at about half
// the size of plain PCM. Each block of 256 samples names a predictor (0 to 3
// earlier samples) and a bit count, then holds how far each sample lies from
// the prediction as a Rice code: the high part as that many ones and a zero,
// the low part as plain bits. The builder decodes every take with these rules.
export function unpack(id: string, data: string): Source {
  const bytes = atob(data)
  let at = 0
  const bit = () => (bytes.charCodeAt(at >> 3) >> (7 - (at++ & 7))) & 1
  const bits = (count: number) => {
    let value = 0
    while (count--) value = value * 2 + bit()
    return value
  }
  const left = new Float32Array(bits(32))
  let a = 0,
    b = 0,
    c = 0
  for (let i = 0; i < left.length; i += 256) {
    const order = bits(2)
    const low = bits(4)
    for (let j = i; j < Math.min(i + 256, left.length); j++) {
      let high = 0
      while (high < 24 && bit()) high++
      // 24 ones mark a rare large step, stored whole.
      const code = high === 24 ? bits(20) : high * 2 ** low + bits(low)
      const step = code & 1 ? -(code + 1) / 2 : code / 2
      const guess = order === 0 ? 0 : order === 1 ? a : order === 2 ? 2 * a - b : 3 * a - 3 * b + c
      c = b
      b = a
      a = guess + step
      left[j] = a / 32768
    }
  }
  return Object.freeze({ id, left, right: left, rate: 32000 })
}

// One-shot read in source frames. Beyond the tail a drum stays silent.
export function readTake(take: Source, position: number) {
  const i = Math.floor(position)
  const a = take.left[i] ?? 0
  return a + ((take.left[i + 1] ?? 0) - a) * (position - i)
}

// Build an internal stereo strip from a recording. Short hits can be
// retriggered at regular intervals for the slice and grain readers.
export function stripFromTake(pad: number, id: string, repeats = 1, speed = 1): Source {
  const take = recording(pad)
  const rate = take.rate
  const left = new Float32Array(rate * 2),
    right = new Float32Array(left.length)
  const span = left.length / repeats
  for (let i = 0; i < left.length; i++) {
    const age = i % span
    const position = age * speed
    const level = Math.min(1, age / 20, (span - age - 1) / 210)
    const main = readTake(take, position)
    const side = 0.18 * readTake(take, position - 173)
    left[i] = (main + side) * level
    right[i] = (main - side) * level
  }
  return { id, left, right, rate }
}
