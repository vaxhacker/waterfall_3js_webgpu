import type { Pose } from '@waterfallsim/studio/ui/foreman-art'

// How the foreman moves, as plain functions of time in seconds. His feet and
// his coat never do: he acts with his head, his face and his arms.

/** What he does with himself on top of his pose. Lengths are in pixels of his
 * picture, turns in degrees, and all of it is 0 or absent while he rests. */
export interface Posture {
  /** How far his head leans to the right, and how far it is up. */
  readonly tilt: number
  readonly rise: number
  readonly brows: number
  readonly blink: boolean
  /** Where he looks, if that is not where his pose does. */
  readonly eyes?: 'you' | 'thing' | 'watch' | 'left' | undefined
  /** What his mouth does, if he is saying something. */
  readonly mouth?: 'talk' | 'small' | 'level'
  readonly cigar: number
  /** How far the pointer is drawn back from what it touches, at the same
   * height, and how far it is off the floor. */
  readonly draw: number
  readonly lift: number
  /** How far the arm with the cup turns, the hand of his watch has gone and
   * the drops fly off his brow. */
  readonly pump: number
  readonly ticked: number
  readonly fling: number
}
export const atRest: Posture = { tilt: 0, rise: 0, brows: 0, blink: false, cigar: 0, draw: 0, lift: 0, pump: 0, ticked: 0, fling: 0 }

/** Up and down once between two moments, and 0 outside them. */
const hump = (t: number, from: number, to: number) => t <= from || t >= to ? 0 : Math.sin(Math.PI * (t - from) / (to - from)) ** 2
/** Up, there for a while, and down again. */
const hold = (t: number, from: number, to: number, ease = 0.14) =>
  Math.max(0, Math.min(1, (t - from) / ease, (to - t) / ease))
const within = (t: number, from: number, to: number) => t >= from && t < to

/** About how many times a mouth opens to say it. */
export function syllables(line: string) {
  const spoken = line.toLowerCase().match(/[a-z']+/g) ?? []
  return spoken.reduce((sum, word) => sum + Math.max(1, word.replace(/([^aeiouyl])e?s?$/, '$1').match(/[aeiouy]+/g)?.length ?? 0), 0)
}

const lead = 0.16, beat = 0.17, laughing = 0.95
const laughs = (pose: Pose) => pose === 'laughing' || pose === 'cheering'

/** A belly laugh that dies down, and with a cup in his hand he shows it off. */
function laugh(t: number): Posture {
  if (t < 0 || t >= laughing) return atRest
  const left = 1 - t / laughing, shake = Math.abs(Math.sin(Math.PI * t * 5.3)) * left
  return { ...atRest, rise: 3.6 * shake, tilt: 7 * Math.min(1, t * 8) * left, cigar: 13 * shake, brows: 2 * shake, pump: -11 * shake }
}

/** He says a line: how that looks after so many seconds. Nothing once he is
 * done. His mouth opens for every syllable, and he nods at every other one. */
export function speaking(pose: Pose, line: string, t: number): Posture | undefined {
  const count = syllables(line), end = lead + count * beat, after = t - end
  if (after >= (laughs(pose) ? laughing : 0.12)) return undefined
  if (after >= 0) return laughs(pose) ? laugh(after) : atRest
  // He draws breath first.
  if (t < lead) return { ...atRest, blink: within(t, 0.02, 0.12), rise: 2 * hump(t, 0, lead), brows: 2 * hold(t, 0, end) }
  const syllable = Math.floor((t - lead) / beat), part = (t - lead) / beat - syllable, open = part < 0.62
  const nod = hump(part, 0, 1), last = syllable === count - 1, on = hold(t, lead, end, 0.1)
  // “No comment!” comes with a shake of the head.
  const tilt = pose === 'guarding' ? 6 * Math.sin((t - lead) * Math.PI / beat / 1.5) * on : (syllable % 2 ? 2.6 : -5) * nod
  return {
    ...atRest, tilt, rise: syllable % 2 ? 0 : -2.4 * nod, brows: Math.max(last ? 2.6 * nod : 0, 2 * hold(t, 0, Math.min(end, lead + beat * 1.5))),
    ...pose !== 'guarding' && { eyes: 'you' as const }, mouth: open ? syllable % 3 === 1 ? 'small' : 'talk' : 'level',
    cigar: 11 * nod, pump: pose === 'cheering' ? -8 * nod : 0,
  }
}

/** He shows what he means: he looks at it and taps it twice, then looks up. */
export function showing(t: number): Posture | undefined {
  if (t >= 1.25) return undefined
  return {
    ...atRest, eyes: t < 0.98 ? 'thing' : 'you', blink: within(t, 0.98, 1.08), tilt: -5.5 * hold(t, 0, 1.12, 0.18), brows: 2.4 * hold(t, 0.98, 1.25, 0.1),
    draw: 13 * hump(t, 0.16, 0.44) + 10 * hump(t, 0.5, 0.76),
  }
}

/** Something small to do while nobody asks him anything. */
export function idling(pose: Pose, t: number): Posture | undefined {
  if (t >= 1.7) return undefined
  const some = { ...atRest, blink: within(t, 0, 0.11) }
  switch (pose) {
    // Is anybody going to check that box? He taps his pointer on the floor.
    case 'waiting': return { ...some, lift: 9 * (hump(t, 0.2, 0.42) + hump(t, 0.46, 0.68)), eyes: within(t, 0.8, 1.6) ? 'you' : undefined, brows: 2.6 * hold(t, 0.85, 1.5) }
    // A look at the clock, which goes around once.
    case 'timing': return {
      ...some, eyes: within(t, 0.15, 1.45) ? 'watch' : undefined, tilt: 4.5 * hold(t, 0.15, 1.45), ticked: within(t, 0.25, 1.45) ? Math.floor((t - 0.25) / 0.1) * 30 : 0,
      fling: 5 * hump(t, 0.3, 0.8) + 5 * hump(t, 0.9, 1.4),
    }
    // Nobody behind him?
    case 'guarding': return { ...some, eyes: within(t, 0.3, 1) ? 'left' : undefined, tilt: -5 * hold(t, 0.3, 1) }
    case 'laughing': case 'cheering': return laugh(t - 0.2)
    // He rolls his cigar to where he points, and is pleased.
    default: return { ...some, eyes: within(t, 0.25, 0.95) ? 'thing' : undefined, cigar: 8 * hump(t, 0.3, 0.65) + 6 * hump(t, 0.65, 1), brows: 2.6 * (hump(t, 1.05, 1.3) + hump(t, 1.3, 1.55)) }
  }
}
