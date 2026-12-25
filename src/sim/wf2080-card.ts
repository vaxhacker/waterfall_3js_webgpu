import { SampleCard, sampleRate, type LocalSample } from './local-samples'
import { loopRate, type LoopZone } from './wf2080-waves'

export const wf2080Card = new SampleCard(['Layer 3', 'Layer 4'])

/** Eight seconds at most, with a raised-cosine overlap. Match the level and
 * interpolation guards of the factory loops. Muffle the high zones before
 * transposing up, outside the audio thread. */
export function sampleZones(sound: LocalSample): LoopZone[] {
  const { pitch, pcm } = sound
  const span = Math.min(pcm.length, sampleRate * 8)
  const fade = Math.min(Math.floor(span / 4), Math.round(sampleRate * 0.16))
  const length = span - fade
  // A long take may spend most of its first seconds swelling from silence.
  // Choose the loudest continuous span instead of chopping off the note.
  let start = 0
  if (span < pcm.length) {
    let power = 0
    for (let i = 0; i < span; i++) power += pcm[i]! ** 2
    let best = power
    for (let i = span; i < pcm.length; i++) {
      power += pcm[i]! ** 2 - pcm[i - span]! ** 2
      if (power > best) { start = i - span + 1; best = power }
    }
  }
  const values = pcm.slice(start + fade, start + span)
  for (let i = 0; i < fade; i++) {
    const mix = 0.5 - 0.5 * Math.cos(Math.PI * i / (fade - 1))
    const j = length - fade + i
    values[j] = values[j]! * (1 - mix) + pcm[start + i]! * mix
  }
  let power = 0, peak = 0
  for (const v of values) { power += v * v; peak = Math.max(peak, Math.abs(v)) }
  const scale = 32767 * Math.min(0.16 / Math.sqrt(power / length), 0.95 / peak, 8)
  const zones: LoopZone[] = []
  // Each kept octave has twice the spacing of the previous one. Limit
  // decimation to leave room for cubic interpolation even on tiny files.
  let cycle = values
  let factor = 1
  for (let i = 0; i < 6; i++) {
    const ratio = 32.703 * 2 ** i / pitch
    if (i && ratio < 1.5) {
      zones.push(zones[i - 1]!)
      continue
    }
    while (ratio / factor >= 1.5 && cycle.length >= 256) {
      const n = cycle.length
      const next = new Float32Array(Math.floor(n / 2))
      for (let j = 0; j < next.length; j++) {
        const k = j * 2
        next[j] = (cycle[(k + n - 2) % n]! + 4 * cycle[(k + n - 1) % n]! + 6 * cycle[k]! +
          4 * cycle[(k + 1) % n]! + cycle[(k + 2) % n]!) / 16
      }
      cycle = next
      factor *= 2
    }
    const n = cycle.length
    const data = new Int16Array(n + 4)
    for (let j = 0; j < data.length; j++) data[j] = Math.round(cycle[(j + n - 1) % n]! * scale)
    zones.push({ data, pitch: pitch * loopRate / sampleRate * factor })
  }
  return zones
}

const cache = new WeakMap<LocalSample, LoopZone[]>()
export function cardZone(i: number) {
  const sample = wf2080Card.playing(i)
  if (!sample) return
  const zones = cache.get(sample) ?? sampleZones(sample)
  cache.set(sample, zones)
  return zones
}
