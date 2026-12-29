import { moodStep, writtenRoot } from '@waterfallsim/studio/scene/mood-design'
import { draw } from '@waterfallsim/studio/scene/note'
import { barsOf, type WfPart, type WfSound, type Wf2080Settings } from '@waterfallsim/studio/scene/wf2080-design'

/** The same bar always holds the same chord, wherever playback began. */
export function wfDegree(sound: WfSound, s: Wf2080Settings, bar: number) {
  const bars = barsOf(sound, s)
  if (!bars) return 0
  const index = Math.floor(bar / bars)
  // Every eighth chord is home. The chords between are drawn from two
  // pairs in turn, so the harmony never stands still by accident.
  if (index % 8 === 0) return 0
  return sound.scale.home[(index % 2 ? 1 : 3) + (draw(sound.seed, index, 29) < 0.5 ? 0 : 1)] ?? 0
}

// Octaves measure ratios, so the halfway point between 65 and 130 Hz is 65√2 ≈
// 91.924 Hz. Subtracting the nearest integer from log₂(root/65) leaves the folded
// root between 65/√2 and 65√2.
/** Octaves that bring a song key into one register. A root change then moves
 * the instrument by at most half an octave from its best range. */
export const wfFold = (root: number) => Math.round(Math.log2(root / 65))

/** Semitones above the root in that register for each of the four layers,
 * before their own octave. */
export function wfSteps(sound: WfSound, s: Wf2080Settings, bar: number): number[][] {
  const { notes } = sound.scale
  const degree = wfDegree(sound, s, bar)
  // Each voice stays near its own height, so most notes move by a step and
  // shared ones are held.
  const heights = [[12, 0], [19, 4], [27, 2], [34, 6]] as const
  const steps: number[] = []
  for (const [height, step] of heights) {
    const pitch = notes[(degree + step) % 7] ?? 0
    let note = moodStep(s, pitch + 12 * Math.round((height - pitch) / 12))
    while (steps.includes(note)) note += 12
    steps.push(note)
  }
  const parts: Record<WfPart, number[]> = { Root: [0], Fifth: [0, 7], Chord: steps, Top: [Math.max(...steps)] }
  return sound.layers.map(({ part }) => parts[part])
}

/** The same notes in Hz. */
export function wfNotes(sound: WfSound, s: Wf2080Settings, bar: number) {
  const low = s.audioRoot * 2 ** -wfFold(writtenRoot(s))
  return wfSteps(sound, s, bar).map(part => part.map(step => low * 2 ** (step / 12)))
}
