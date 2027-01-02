import { mostPoints, type MidiTake } from '@waterfallmusic/sdk/routing'
import { nearest, type SongKey, step, stepsBetween } from '@waterfallmusic/sdk/scales'
import { cutCurves } from '@waterfallmusic/sdk/sequence'

/** Edits of a list of notes. Times are straight sixteenths from the start of the
 * roll. A note is known by its place in the list, which every edit here keeps, so
 * a selection is a set of those places. No edit changes the list it is given. */
export type RollNote = Readonly<MidiTake['notes'][number]>
export type Chosen = ReadonlySet<number>
export interface Edit {
  readonly notes: readonly RollNote[]
  readonly chosen: Chosen
}

const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n))
/** When a sixteenth of the roll sounds, with swing. Only proportions count, so any unit will do. */
export type Clock = (at: number) => number
const straight: Clock = at => at
/** Far below anything audible. It hides the rounding error of a swung note. */
const dust = 1e-6
/** The shortest note a drag can leave, a 1/256 note. */
const shortest = 1 / 16

export const snapTo = (at: number, grid: number) => (grid > 0 ? Math.round(at / grid) * grid : at)

/** The finest grid that still leaves room to aim, in sixteenths. A whole bar is
 * the coarsest, and every bar line is on the grid. Below a sixteenth the cells have to be wider, because most music
 * does not go there. `width` is one sixteenth in pixels. */
export function gridFor(width: number, bar: number) {
  const fits = (grid: number) => grid < bar && !(bar % grid) && grid * width >= (grid < 1 ? 30 : 13)
  return [0.25, 0.5, 1, 2, 4].find(fits) ?? bar
}

/** Whether two lists show the same notes. */
export const alike = (a: readonly RollNote[], b: readonly RollNote[]) =>
  a === b ||
  (a.length === b.length &&
    a.every((n, i) => {
      const other = b[i]!
      return (
        n.note === other.note &&
        n.source === other.source &&
        n.velocity === other.velocity &&
        n.late === other.late &&
        n.releaseVelocity === other.releaseVelocity &&
        n.pressure === other.pressure &&
        n.timbre === other.timbre &&
        n.bend === other.bend &&
        (n.curves === other.curves || JSON.stringify(n.curves) === JSON.stringify(other.curves)) &&
        Math.abs(n.at - other.at) < dust &&
        Math.abs(n.length - other.length) < dust
      )
    }))

/** First onset strictly after this time in a single ordered pitch lane. */
function after(notes: readonly RollNote[], at: number) {
  let low = 0
  let high = notes.length
  while (low < high) {
    const mid = (low + high) >>> 1
    if (notes[mid]!.at > at) high = mid
    else low = mid + 1
  }
  return low
}

const points = (note: RollNote) =>
  Object.values(note.curves ?? {}).reduce((sum, line) => sum + line.length, 0)

/** Ends notes of this roll earlier. What bends a note keeps its pace, so the rest of that goes
 * too. A bend is spread over the time the note sounds, which swing changes. Its shape
 * can take more points, and all notes share the ones that the roll has left. */
export function shortener(notes: readonly RollNote[], clock = straight) {
  let room = mostPoints - notes.reduce((sum, note) => sum + points(note), 0)
  return (note: RollNote, length: number): RollNote => {
    if (note.length === length) return note
    const start = clock(note.at)
    const share = (clock(note.at + length) - start) / (clock(note.at + note.length) - start)
    const cut = { ...note, length, ...cutCurves(note, share, room) }
    room += points(note) - points(cut)
    return cut
  }
}

/** A key plays one note at a time. A changed note cuts off the one it lands
 * in, and takes the place of one that starts under it. Two changed notes end up
 * one after the other, and of two in one place the first stays. */
export function settle({ notes, chosen }: Edit, clock = straight): Edit {
  const together = (a: RollNote, b: RollNote) => Math.abs(a.at - b.at) < dust
  // How long a note is when the first of these ends it.
  const until = (note: RollNote, by: readonly RollNote[]) => {
    const next = by[after(by, note.at + dust)]?.at ?? Infinity
    return note.at + note.length > next ? next - note.at : note.length
  }
  const shorten = shortener(notes, clock)
  // The changed notes first, among themselves. Only what is left of them counts for the others.
  // A unison from another source can reach different downstream devices.
  const key = (note: RollNote) => (note.source ? note.source + '/' + note.note : note.note)
  const front = new Map<string | number, RollNote[]>()
  const first = new Set<number>()
  // Visit in original list order so the first of two simultaneous notes wins.
  // Only the temporary lanes are time-ordered. A drag never reorders the score.
  for (const i of [...chosen].sort((a, b) => a - b)) {
    const note = notes[i]!
    const same = front.get(key(note))
    if (!same) front.set(key(note), [note])
    else {
      const at = after(same, note.at)
      if (at && together(same[at - 1]!, note)) continue
      if (at < same.length && together(same[at]!, note)) continue
      same.splice(at, 0, note)
    }
    first.add(i)
  }
  for (const [note, same] of front)
    front.set(
      note,
      same.map(n => ({ ...n, length: until(n, same) })),
    )
  const kept: RollNote[] = []
  const places = new Set<number>()
  notes.forEach((note, i) => {
    const over = front.get(key(note))
    if (!over) {
      kept.push(note)
      return
    }
    if (chosen.has(i)) {
      if (!first.has(i)) return
      places.add(kept.length)
    } else if (over.some(n => note.at > n.at - dust && note.at < n.at + n.length - dust)) return
    kept.push(shorten(note, until(note, over)))
  })
  return { notes: kept, chosen: places }
}

export function add(notes: readonly RollNote[], added: readonly RollNote[], clock = straight): Edit {
  const chosen = new Set(added.map((_, i) => notes.length + i))
  return settle({ notes: [...notes, ...added], chosen }, clock)
}
export const remove = (notes: readonly RollNote[], gone: Chosen): Edit => ({
  notes: notes.filter((_, i) => !gone.has(i)),
  chosen: new Set(),
})
const change = (edit: Edit, to: (note: RollNote) => RollNote): Edit => ({
  notes: edit.notes.map((note, i) => (edit.chosen.has(i) ? to(note) : note)),
  chosen: edit.chosen,
})
/** A note at another time has no delayed step to wait for. It plays at once. */
const placed = ({ late: _, ...note }: RollNote, at: number): RollNote => ({ ...note, at })
const each = ({ notes, chosen }: Edit) => [...chosen].map(i => notes[i]!)

/** Move the chosen notes together. They stop where the first one meets the start,
 * the end (`most`) or the last pitch. In a key they climb by its notes, so a chord
 * stays in it. */
export function move(
  edit: Edit,
  by: number,
  steps: number,
  most: number,
  key?: SongKey,
  clock = straight,
): Edit {
  const all = each(edit)
  if (!all.length) return edit
  const first = Math.min(...all.map(n => n.at))
  const last = Math.max(...all.map(n => n.at + n.length))
  const shift = clamp(by, -first, Math.max(0, most - last))
  let climb = steps
  while (climb && all.some(n => step(key, n.note, climb) === undefined)) climb -= Math.sign(climb)
  if (!shift && !climb) return edit
  return settle(
    change(edit, n => ({ ...(shift ? placed(n, n.at + shift) : n), note: step(key, n.note, climb)! })),
    clock,
  )
}
/** The steps of the key that bring a held note to the row under the pointer. */
export const climbTo = (note: number, row: number, key?: SongKey) =>
  row === note ? 0 : stepsBetween(key, note, nearest(key, row))

/** Drag the end of the chosen notes, or their start with the end in place. */
export function stretch(edit: Edit, by: number, most: number, start = false, clock = straight): Edit {
  return settle(
    change(edit, n => {
      const least = Math.min(n.length, shortest)
      const end = n.at + n.length
      // A note can be longer already, after a change to shorter bars. Only a drag back cuts it.
      if (!start) return { ...n, length: clamp(n.length + by, least, Math.max(most - n.at, n.length)) }
      const at = clamp(n.at + by, 0, end - least)
      return { ...(at === n.at ? n : placed(n, at)), length: end - at }
    }),
    clock,
  )
}
export const louder = (edit: Edit, by: number) =>
  change(edit, n => ({ ...n, velocity: clamp(Math.round(n.velocity + by), 1, 127) }))
