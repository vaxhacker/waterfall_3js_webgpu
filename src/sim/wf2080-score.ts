import { draw } from './note'
import { toneKey, toneNumbers, wfScales, type Wf2080Settings } from './wf2080-design'

const scaleOf = (s: Wf2080Settings) => wfScales[Math.round(s.audioWf2080Scale)] ?? wfScales[0]

/** The same bar always holds the same chord, wherever playback began. */
export function wfDegree(s: Wf2080Settings, bar: number) {
  const index = Math.floor(bar / Math.max(1, Math.round(s.audioWf2080Bars)))
  const { home } = scaleOf(s)
  // Every eighth chord is home. The chords between are drawn from two
  // pairs in turn, so the harmony never stands still by accident.
  if (index % 8 === 0 || draw(s.audioWf2080Seed, index, 11) * 100 >= s.audioWf2080Wander) return 0
  return home[(index % 2 ? 1 : 3) + (draw(s.audioWf2080Seed, index, 29) < 0.5 ? 0 : 1)] ?? 0
}

/** Pitches in Hz for each of the four tones, before their own tuning. */
export function wfNotes(s: Wf2080Settings, bar: number): number[][] {
  const { notes } = scaleOf(s)
  const degree = wfDegree(s, bar)
  // Fold any song key into one register. A root change then moves the
  // instrument by at most half an octave from its best range.
  const low = s.audioRoot * 2 ** -Math.round(Math.log2(s.audioRoot / 65))
  // Each voice stays near its own height, so most notes move by a step and
  // shared ones are held.
  const heights = [[12, 0], [19, 4], [27, 2], [34, 6], [38, 8]] as const
  const steps: number[] = []
  for (const [height, step] of heights.slice(0, Math.round(s.audioWf2080Voices))) {
    const pitch = (notes[(degree + step) % 7] ?? 0) % 12
    let note = pitch + 12 * Math.round((height - pitch) / 12)
    while (steps.includes(note)) note += 12
    steps.push(note)
  }
  const parts = [[0], [0, 7], steps, [Math.max(...steps)]]
  return toneNumbers.map(n => (parts[Math.round(s[toneKey('Part', n)])] ?? steps).map(step => low * 2 ** (step / 12)))
}
