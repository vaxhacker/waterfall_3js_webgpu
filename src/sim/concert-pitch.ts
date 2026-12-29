import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import { overlay, writtenRoot } from '@waterfallsim/studio/scene/mood-design'

export const standardA = 440
export const lowestA = 400
export const highestA = 480

// One playback reference for every deck and insert in this page. Never put
// it in a scene, a preset, an automation lane or either side of a crossfade.
export let concertA = standardA
export let pitchRatio = 1
export let pitchShift = 0
const listeners = new Set<() => void>()

export function setConcertA(hz: number) {
  if (!(hz >= lowestA && hz <= highestA)) return
  const next = Math.round(hz * 10) / 10
  if (next === concertA) return
  concertA = next
  pitchRatio = next / standardA
  pitchShift = 12 * Math.log2(pitchRatio)
  for (const notify of listeners) notify()
}

export function followConcertA(notify: () => void) {
  listeners.add(notify)
  return () => listeners.delete(notify)
}

// Tune after the score has selected the key, chord and carrier octave.
// Keep the written root for instruments that fold into a sampled register.
export function atConcertPitch<S extends AudioDesign>(score: S): S {
  if (concertA === standardA) return score
  const pitch = {
    writtenRoot: writtenRoot(score),
    audioRoot: score.audioRoot * pitchRatio,
    audioCarrierHz: score.audioCarrierHz * pitchRatio,
  }
  return overlay<AudioDesign>(score, pitch) as S
}
