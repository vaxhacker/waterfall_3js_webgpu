import { figures, type PanFordDesign } from './pan-ford-design'

export interface FordNote {
  /** Sixteenth in the phrase. */
  step: number
  semitone: number
  velocity: number
  /** Sixteenths held before the source decays. */
  hold: number
  /** Share of Decay this note takes to fade. */
  length: number
}
type Score = Pick<PanFordDesign,
  'audioPanFordInterval' | 'audioPanFordBars' | 'audioPanFordNotes' | 'audioPanFordEntry' | 'audioPanFordRest' | 'audioPanFordHold'>

export const figureOf = (s: Pick<PanFordDesign, 'audioPanFordInterval'>) =>
  figures[Math.max(0, Math.min(figures.length - 1, Math.round(s.audioPanFordInterval)))]!

/** The whole phrase, the same on every repeat. Notes fall on sixteenths. A
 * crowded phrase keeps only the first note that lands on a step. */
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
  for (const [i, [semitone, weight, velocity, length = 1]] of parts.entries()) {
    const step = Math.min(steps - 1, start + Math.round(open * passed / total))
    passed += weight
    const end = start + open * passed / total
    if (notes.at(-1)?.step === step) continue
    notes.push({
      step, semitone, length, velocity: velocity ?? (i % figure.length === 0 ? 1 : 0.86),
      hold: Math.max(0, end - step) * s.audioPanFordHold / 100,
    })
  }
  return { steps, notes }
}

/** The shared root folded into the octave above D2, in hertz. */
export function fordRoot(root: number, semitones: number) {
  let hz = root
  while (hz >= 146.8) hz /= 2
  while (hz < 73.4) hz *= 2
  return hz * 2 ** (semitones / 12)
}
