import { moodStep, writtenRoot } from '@waterfallsim/studio/scene/mood-design'
import { figures, type PanFordDesign } from '@waterfallsim/studio/scene/pan-ford-design'

export interface FordNote {
  /** Sixteenth in the phrase. */
  step: number
  /** Semitones above the root of the phrase. */
  semitone: number
  velocity: number
  /** How long the note rings, beside a full one. */
  length: number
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
  for (const [semitone, weight, velocity = 0.9, length = 1] of parts) {
    const step = Math.min(steps - 1, start + Math.round(open * passed / total))
    passed += weight
    if (notes.at(-1)?.step !== step) notes.push({ step, semitone, velocity, length })
  }
  return { steps, notes }
}

/** The shared root in the octave above D2, in hertz. `written` chooses the
 * octave, where a mood has moved the root. */
export function fordRoot(root: number, written = root) {
  // Fold the written pitch first. If tuning raises 145 Hz to 150 Hz the small bend
  // stays small. Folding the tuned value instead would drop it to 75 Hz as it
  // crossed 146.8 Hz.
  let hz = written
  while (hz >= 146.8) hz /= 2
  while (hz < 73.4) hz *= 2
  return hz * root / written
}
/** The pitch of a note this far above the root of the phrase, in hertz. */
export const fordPitch = (s: Pick<PanFordDesign, 'audioPanFordRoot'> & { audioRoot: number; audioMood?: number }, semitone = 0) =>
  fordRoot(s.audioRoot, writtenRoot(s)) * 2 ** (moodStep({ audioMood: s.audioMood ?? 0 }, s.audioPanFordRoot + semitone) / 12)

/** A full note is held this long and then falls by 8.7 dB in each `fade`. */
const held = 0.35, fade = 5 / 3.2
export function fordFade(s: Pick<PanFordDesign, 'audioPanFordLength'>, length: number) {
  // Once scale reaches 1, the held portion stays at .35 s. Doubling the length
  // from there doubles only the release constant, from 1.5625 to 3.125 s.
  const scale = length * s.audioPanFordLength / 100
  return { held: held * Math.min(1, scale), fade: fade * scale }
}

/** An even spread between 0 and 1 that is the same on every playback. */
const scatter = (n: number) => (n * 0.6180339887 + 0.37) % 1

export interface Touch { late: number; velocity: number; echo: boolean }
/** How one note is played on one pass. The first pass is played as written. */
export function touchOf(
  s: Pick<PanFordDesign, 'audioPanFordLate' | 'audioPanFordDrift' | 'audioPanFordEcho'>,
  notes: readonly FordNote[], index: number, cycle: number,
): Touch {
  const turn = cycle * notes.length + index
  const loose = cycle ? s.audioPanFordDrift / 100 : 0
  return {
    // At zero Late and full Drift this is 90 ms × max(0, u−.4). About 40% of a
    // uniform spread lands exactly on the beat. The rest averages 27 ms late,
    // giving 16.2 ms overall across 100000 turns after the first pass.
    late: Math.max(0, s.audioPanFordLate / 1000 + loose * 0.09 * (scatter(turn) - 0.4)),
    velocity: notes[index]!.velocity * (1 - loose * 0.5 * scatter(turn * 3 + 1)),
    echo: escapes(s, turn),
  }
}
/** A quarter means every fourth note, and never the first one. */
export function escapes(s: Pick<PanFordDesign, 'audioPanFordEcho'>, turn: number) {
  const share = s.audioPanFordEcho / 100
  // The floor counts whole echoes earned so far. Comparing successive totals
  // spends each one once. At 25%, for example, the first four turns earn 0, 0, 0
  // and 1 echo.
  return Math.floor((turn + 1) * share + 1e-6) > Math.floor(turn * share + 1e-6)
}
