import type { WaveAudio } from '@waterfallmusic/sdk/devices/one-model'

// Songs and presets name a tone by its place here.
export const waveTones: readonly { title: string; root: number }[] = [
  { title: 'Round', root: 48 },
  { title: 'Braid', root: 48 },
  { title: 'Glass', root: 48 },
  { title: 'Reed', root: 48 },
  { title: 'Bell', root: 60 },
  { title: 'Hush', root: 60 },
  { title: 'Tine', root: 60 },
  { title: 'Wire', root: 60 },
]
export const toneRate = 48000
const tones = new Map<number, WaveAudio>()

export function isToneAudio(index: number, audio: WaveAudio) {
  return tones.get(index) === audio
}

/** Constellation's referenceTone formula at the reader's native rate.
 * Only generated tones are available. The shared audio is read-only. */
export function toneAudio(index: number): WaveAudio {
  if (!Number.isInteger(index) || index < 0 || index >= waveTones.length)
    throw new RangeError('Unknown One Wave tone')
  const found = tones.get(index)
  if (found) return found
  const out = new Float32Array(toneRate * 4)
  const fundamental = 440 * 2 ** ((waveTones[index]!.root - 69) / 12)
  for (let i = 0; i < out.length; i++) {
    const t = i / toneRate,
      phase = t * fundamental * Math.PI * 2
    const ring = Math.sin(phase * (1.5 + index * 0.51))
    const a = Math.sin(phase + (0.4 + index * 0.28) * ring * Math.exp(-t * 1.5))
    const b = Math.sin(phase * (2 + (index % 3)) + index * Math.sin(t * 4) * 0.31)
    out[i] = (0.32 * a + 0.14 * b) * Math.exp(-t * (0.54 + index * 0.22)) * Math.min(1, t * 220, (4 - t) * 25)
  }
  const audio = [out]
  tones.set(index, audio)
  return audio
}
