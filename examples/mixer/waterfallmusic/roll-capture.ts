import type { Score } from '@waterfallmusic/sdk/devices/types'
import { readRoll, straightTime, type RollNote, type RollTake } from '@waterfallmusic/sdk/roll'

/** One scheduled pattern at the insert. Painting a draft never advances the
 * recording, so even a note shorter than a screen frame survives intact. */
export class RollCapture {
  private readonly snapshot: RollTake
  private readonly edges: { attack: number; release: number }[] = []
  private readonly tick: number
  private readonly swing: number

  constructor(score: Score, swing: number) {
    const { length: span, tempo } = score
    if (!Number.isFinite(tempo) || tempo <= 0) throw RangeError('Invalid recording tempo')
    if (!Number.isFinite(swing) || Math.abs(swing) >= 100) throw RangeError('Invalid recording swing')
    this.tick = 15 / tempo
    this.swing = swing
    const seconds = (span * 15) / tempo // Match StepSequence.seconds at the loop seam.
    const notes: RollNote[] = []
    for (const hit of score.notes) {
      if (hit.at === span) continue // The next downbeat belongs to the next pass.
      if (
        !Number.isFinite(hit.at) ||
        hit.at < 0 ||
        hit.at > span ||
        !Number.isFinite(hit.length) ||
        hit.length <= 0
      )
        throw RangeError('Invalid recording interval')
      // Invert the two edges independently. A hold can cross a swing boundary.
      const end = Math.min(span, hit.at + hit.length)
      const at = straightTime(hit.at, span, swing)
      const length = swing ? straightTime(end, span, swing) - at : Math.min(hit.length, span - at)
      const id = this.edges.push({ attack: hit.at * this.tick, release: Math.min(seconds, end * this.tick) })
      notes.push({ ...hit, id, at, length })
    }
    this.snapshot = readRoll({ span, notes })
  }

  get take(): RollTake {
    return structuredClone(this.snapshot)
  }

  visible(elapsedSeconds: number): RollNote[] {
    if (!Number.isFinite(elapsedSeconds) || elapsedSeconds < 0) return []
    const { span, notes } = this.snapshot
    const position = straightTime(Math.min(span, elapsedSeconds / this.tick), span, this.swing)
    const draft: RollNote[] = []
    for (const note of notes) {
      // Test the scheduled seconds directly. Dividing by a fractional tick can
      // otherwise put the cursor just before an attack that is already due.
      const { attack, release } = this.edges[note.id - 1]!
      if (elapsedSeconds < attack) break
      const item = { ...note }
      if (elapsedSeconds < release) {
        const marker = Number.EPSILON * Math.max(1, note.at)
        item.length = Math.min(note.length, Math.max(marker, position - note.at))
      }
      if (note.curves) {
        item.curves = {}
        for (const axis of ['bend', 'pressure', 'timbre'] as const) {
          const samples = note.curves[axis]
          if (samples) item.curves[axis] = samples.slice()
        }
      }
      draft.push(item)
    }
    return draft
  }
}
