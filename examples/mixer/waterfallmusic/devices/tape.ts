import { pcm } from '@waterfallmusic/sdk/devices/recordings'
import type { Source } from '@waterfallmusic/sdk/devices/types'

// Pad numbers are stored in songs. Decode each short take once, independent
// of the audio context, the sampler and any other channel's settings.
const decoded: Source[] = []
export function recording(pad: number): Source {
  const index = pad - 1
  if (decoded[index]) return decoded[index]!
  if (!pcm[index]) throw new RangeError('Unknown rack sound')
  return (decoded[index] = decode('pad-' + pad, pcm[index]!))
}

// Base64 mono 32 kHz signed 16-bit little-endian PCM, the format of every
// recording that ships with a device.
export function decode(id: string, data: string): Source {
  const bytes = atob(data)
  const left = new Float32Array(bytes.length / 2)
  for (let i = 0; i < left.length; i++) {
    const word = bytes.charCodeAt(2 * i) | (bytes.charCodeAt(2 * i + 1) << 8)
    left[i] = ((word << 16) >> 16) / 32768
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
