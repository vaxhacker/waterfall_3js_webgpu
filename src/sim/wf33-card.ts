import { SampleCard, sampleRate, type LocalSample } from './local-samples'
import { harmonicTables, tableHarmonics } from './wf33-tables'

export const wf33Card = new SampleCard(['Upper left', 'Lower left'])
const cache = new WeakMap<LocalSample, readonly Float32Array[]>()

/** Find a strong ten-period section. A Hann window keeps the ends of the
 * cut from colouring the harmonics. Do this on load, outside the worklet. */
function windowOf({ pcm, pitch }: LocalSample) {
  const n = Math.min(pcm.length, Math.max(256, Math.round(10 * sampleRate / pitch)))
  let start = 0, energy = 0
  for (let i = 0; i < n; i++) energy += pcm[i]! ** 2
  let best = energy
  for (let i = n; i < pcm.length; i++) {
    energy += pcm[i]! ** 2 - pcm[i - n]! ** 2
    if (energy > best) { best = energy; start = i - n + 1 }
  }
  return Float64Array.from({ length: n }, (_, i) =>
    pcm[start + i]! * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1))))
}

/** Goertzel magnitude at each multiple of the recorded note. Keep a small
 * fundamental so that a bell with only high partials still has a highest
 * playable octave when the other harmonics have been removed. */
export function sampleTables(sample: LocalSample) {
  const kept = cache.get(sample)
  if (kept) return kept
  const section = windowOf(sample)
  const last = Math.min(tableHarmonics[0]!, Math.floor(15000 / sample.pitch))
  const partials = new Float64Array(last + 1)
  let top = 0
  for (let k = 1; k <= last; k++) {
    const coefficient = 2 * Math.cos(2 * Math.PI * k * sample.pitch / sampleRate)
    let a = 0, b = 0
    for (const value of section) {
      const next = value + coefficient * a - b
      b = a
      a = next
    }
    const magnitude = Math.sqrt(Math.max(0, a * a + b * b - coefficient * a * b))
    partials[k] = magnitude
    top = Math.max(top, magnitude)
  }
  partials[1] = Math.max(partials[1]!, 0.07 * top, 1e-8)
  const copies = harmonicTables(k => partials[k] ?? 0)
  cache.set(sample, copies)
  return copies
}
