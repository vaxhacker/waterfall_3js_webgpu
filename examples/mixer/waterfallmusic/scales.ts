/** Keys and chords for the piano roll. Pitches are MIDI note numbers from 0 to
 * 127, where 60 is C4. Nothing here knows about the page or the song. */

export const noteNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'] as const
export const pitchName = (note: number) => noteNames[note % 12]! + (Math.floor(note / 12) - 1)

/** The notes of each scale, in semitones above its root. */
export const scales = {
  Major: [0, 2, 4, 5, 7, 9, 11],
  Minor: [0, 2, 3, 5, 7, 8, 10],
  Dorian: [0, 2, 3, 5, 7, 9, 10],
  Phrygian: [0, 1, 3, 5, 7, 8, 10],
  Lydian: [0, 2, 4, 6, 7, 9, 11],
  Mixolydian: [0, 2, 4, 5, 7, 9, 10],
  Locrian: [0, 1, 3, 5, 6, 8, 10],
  'Harmonic Minor': [0, 2, 3, 5, 7, 8, 11],
  'Melodic Minor': [0, 2, 3, 5, 7, 9, 11],
  'Major Pentatonic': [0, 2, 4, 7, 9],
  'Minor Pentatonic': [0, 3, 5, 7, 10],
  'Major Blues': [0, 2, 3, 4, 7, 9],
  'Minor Blues': [0, 3, 5, 6, 7, 10],
  'Phrygian Dominant': [0, 1, 4, 5, 7, 8, 10],
  'Double Harmonic': [0, 1, 4, 5, 7, 8, 11],
  'Hungarian Minor': [0, 2, 3, 6, 7, 8, 11],
  'Whole Tone': [0, 2, 4, 6, 8, 10],
  'Half-Whole': [0, 1, 3, 4, 6, 7, 9, 10],
  'Whole-Half': [0, 2, 3, 5, 6, 8, 9, 11],
} as const satisfies Record<string, readonly number[]>
export type ScaleName = keyof typeof scales

/** The key of a song. Without one every pitch is allowed. */
export interface SongKey {
  /** 0 for C up to 11 for B. */
  readonly root: number
  readonly scale: ScaleName
}
export function checkedKey(key: SongKey): SongKey {
  // A song file can hold anything.
  if (!key || typeof key !== 'object') throw TypeError('Expected a key')
  const { root, scale } = key
  if (!Number.isInteger(root) || root < 0 || root > 11) throw RangeError('Unknown root note')
  if (typeof scale !== 'string' || !Object.hasOwn(scales, scale)) throw RangeError('Unknown scale')
  return Object.freeze({ root, scale })
}

const above = (key: SongKey, note: number) => (note - key.root + 120) % 12
export const inKey = (key: SongKey | undefined, note: number) =>
  !key || (scales[key.scale] as readonly number[]).includes(above(key, note))

/** Climb or descend by notes of the key, or by semitones without one. A note
 * outside the key first steps to its neighbour in it. Undefined past the end. */
export function step(key: SongKey | undefined, note: number, steps: number): number | undefined {
  let at = note
  for (let left = Math.abs(steps); left; left--)
    do {
      at += Math.sign(steps)
      if (at < 0 || at > 127) return
    } while (!inKey(key, at))
  return at
}
/** How many of those steps lie between two pitches, down as a negative number. */
export function stepsBetween(key: SongKey | undefined, from: number, to: number) {
  const way = Math.sign(to - from)
  let count = 0
  for (let at = from + way; way; at += way) {
    if (inKey(key, at)) count++
    if (at === to) break
  }
  return count * way || 0
}
/** The closest pitch of the key. Between two it takes the lower one. */
export function nearest(key: SongKey | undefined, note: number): number {
  for (let off = 0; off < 12; off++)
    for (const at of [note - off, note + off]) if (at >= 0 && at <= 127 && inKey(key, at)) return at
  return note
}

/** What each chord adds to its lowest note. `degrees` count along a scale of
 * seven notes, so a triad on D in C major comes out minor. `intervals` are
 * semitones, the first one that the key has. They serve every other scale, and
 * without a key the first of each is taken. */
export const chords = {
  Triad: {
    degrees: [2, 4],
    intervals: [
      [4, 3],
      [7, 6, 8],
    ],
  },
  '7th': {
    degrees: [2, 4, 6],
    intervals: [
      [4, 3],
      [7, 6, 8],
      [11, 10, 9],
    ],
  },
  '9th': {
    degrees: [2, 4, 6, 8],
    intervals: [
      [4, 3],
      [7, 6, 8],
      [11, 10, 9],
      [14, 13, 15],
    ],
  },
  '6th': {
    degrees: [2, 4, 5],
    intervals: [
      [4, 3],
      [7, 6, 8],
      [9, 8],
    ],
  },
  sus2: {
    degrees: [1, 4],
    intervals: [
      [2, 1],
      [7, 6, 8],
    ],
  },
  sus4: {
    degrees: [3, 4],
    intervals: [
      [5, 6],
      [7, 6, 8],
    ],
  },
  Power: { degrees: [4], intervals: [[7, 6, 8]] },
  Octave: { degrees: [7], intervals: [[12]] },
} as const satisfies Record<
  string,
  { readonly degrees: readonly number[]; readonly intervals: readonly (readonly number[])[] }
>
export type ChordName = keyof typeof chords

/** The pitches of a chord from its lowest note up. A tone the key has no room
 * for is left out, and so is one above the last MIDI note. No pitch comes twice. */
export function chordNotes(chord: ChordName | undefined, note: number, key?: SongKey): number[] {
  if (!chord) return [note]
  const { degrees, intervals } = chords[chord]
  const inside = key && inKey(key, note)
  if (inside && scales[key.scale].length === 7)
    return [note, ...degrees.flatMap(degree => step(key, note, degree) ?? [])]
  const tones = [note]
  for (const choices of intervals as readonly (readonly number[])[]) {
    const found = choices.find(i => !inside || (inKey(key, note + i) && !tones.includes(note + i)))
    if (found !== undefined && note + found <= 127) tones.push(note + found)
  }
  return tones
}
