import { readRocks, rockMaterials, type Rock } from './placed-rocks'
import type { Settings } from './settings'
import { steelDegree } from './steel-pan-design'

/** A clump of water landing on a rock that has a sound. */
export interface RockStrike {
  /** Which rock, counted from 0. */
  readonly rock: number
  /** Scene time in seconds. Frames may see one strike more than once. */
  readonly at: number
  readonly sound: Exclude<Rock['sound'], 'Off'>
  /** Semitones above the scene's root. */
  readonly note: number
  /** 0 to 1. */
  readonly level: number
  readonly pan: number
  /** Seconds the strike rings, from the stone's bounce. */
  readonly ring: number
}

const hash = (n: number) => {
  const f = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return f - Math.floor(f)
}
// Falling water arrives in uneven clumps. Each rock has a clock of its own,
// worked out from the scene time alone, so a scene always plays the same.
const period = (rock: number) => 1.15 + .4 * hash(rock + .5)
const start = (rock: number, n: number) => (n + .6 * hash(rock * 17 + n)) * period(rock)
/** When the last clump landed on a rock. */
export function lastStrike(rock: number, seconds: number) {
  const n = Math.floor(seconds / period(rock)), at = start(rock, n)
  return at <= seconds ? at : start(rock, n - 1)
}

export const rockNotes = 11
/** 1 to 11, five to an octave. Big rocks are low until one is picked. */
export const rockNote = ({ note, size }: Pick<Rock, 'note' | 'size'>) =>
  Math.min(rockNotes, note || 1 + Math.round((1.5 - size) / 1.3 * (rockNotes - 1)))

// Longer than a slow frame, shorter than the gap between two strikes.
const fresh = .24
let read: { text: string; rocks: readonly Rock[] } = { text: '', rocks: [] }
/** The strikes of this moment. `wet` tells how much of each rock's width the
 * water covers, and `flow` how much falls, 1 for an ordinary scene. */
export function rockStrikes(s: Settings, seconds: number, wet: readonly number[], flow: number): readonly RockStrike[] {
  if (!s.rocks || !wet.length || flow <= 0) return []
  if (read.text !== s.rocks) read = { text: s.rocks, rocks: readRocks(s.rocks) }
  return read.rocks.flatMap((rock, i): RockStrike[] => {
    const at = lastStrike(i, seconds), much = Math.min(1, wet[i] ?? 0)
    if (rock.sound === 'Off' || much < .05 || seconds - at > fresh) return []
    // More water and a longer drop hit harder.
    const drop = Math.sqrt(Math.max(.1, 6 - rock.y) / 6), force = Math.sqrt(much * Math.min(1.4, flow)) * drop
    return [{
      rock: i, at, sound: rock.sound, note: steelDegree(rockNote(rock) - 1),
      level: Math.min(1, force * (.65 + .35 * hash(at))), pan: Math.tanh((rock.x - s.frameX) / 3),
      ring: .35 + 2 * rockMaterials[rock.material].bounce,
    }]
  })
}
