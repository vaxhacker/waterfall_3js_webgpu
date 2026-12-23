import { figures, type PanFordDesign } from './pan-ford-design'
import { lowestHz, type Stroke } from './pan-ford-takes'

export interface FordNote {
  /** Sixteenth in the phrase. */
  step: number
  /** Semitones above the root of the phrase. */
  semitone: number
  velocity: number
  stroke: Stroke
}
type Score = Pick<PanFordDesign,
  'audioPanFordInterval' | 'audioPanFordBars' | 'audioPanFordNotes' | 'audioPanFordEntry' | 'audioPanFordRest'>

export const figureOf = (s: Pick<PanFordDesign, 'audioPanFordInterval'>) =>
  figures[Math.max(0, Math.min(figures.length - 1, Math.round(s.audioPanFordInterval)))]!

/** The phrase as written. Notes fall on sixteenths. A crowded phrase keeps
 * only the first note that lands on a step. */
export function fordPhrase(s: Score): { steps: number; notes: FordNote[] } {
  const steps = 16 * Math.max(1, Math.round(s.audioPanFordBars))
  const count = Math.max(0, Math.round(s.audioPanFordNotes))
  const figure = figureOf(s).notes
  const start = Math.min(steps - 1, Math.round(steps * s.audioPanFordEntry / 100))
  const open = Math.max(1, (steps - start) * (1 - s.audioPanFordRest / 100))
  const parts = Array.from({ length: count }, (_, i) => figure[i % figure.length]!)
  const total = parts.reduce((sum, [, weight]) => sum + weight, 0)
  const notes: FordNote[] = []
  let passed = 0
  for (const [semitone, weight, stroke = 'full', velocity = 1] of parts) {
    const step = Math.min(steps - 1, start + Math.round(open * passed / total))
    passed += weight
    if (notes.at(-1)?.step !== step) notes.push({ step, semitone, velocity, stroke })
  }
  return { steps, notes }
}

/** Semitones above the lowest string, folded into its first octave. */
export function lowString(root: number, semitones: number) {
  const note = Math.round(12 * Math.log2(root / lowestHz)) + Math.round(semitones)
  return ((note % 12) + 12) % 12
}

/** An even spread between 0 and 1 that is the same on every playback. */
const scatter = (n: number) => (n * 0.6180339887 + 0.37) % 1

export interface Touch { late: number; velocity: number; take: number; echo: boolean }
/** How one note is played on one pass. The first pass is played as written. */
export function touchOf(
  s: Pick<PanFordDesign, 'audioPanFordLate' | 'audioPanFordDrift' | 'audioPanFordEcho'>,
  notes: readonly FordNote[], index: number, cycle: number,
): Touch {
  const note = notes[index]!, turn = cycle * notes.length + index, share = s.audioPanFordEcho / 100
  const alike = notes.filter(({ stroke }) => stroke === note.stroke)
  const loose = cycle ? s.audioPanFordDrift / 100 : 0
  return {
    // The smaller note leans back less.
    late: Math.max(0, s.audioPanFordLate / 1000 * (note.stroke === 'full' ? 1 : 0.375) + loose * 0.09 * (scatter(turn) - 0.4)),
    velocity: note.velocity * (1 - loose * 0.5 * scatter(turn * 3 + 1)),
    take: cycle * alike.length + alike.indexOf(note),
    // A quarter means every fourth note, and never the first one.
    echo: Math.floor((turn + 1) * share + 1e-6) > Math.floor(turn * share + 1e-6),
  }
}
