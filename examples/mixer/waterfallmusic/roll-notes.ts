import type { MidiTake } from '@waterfallmusic/sdk/routing'
import { nearest, type SongKey, step, stepsBetween } from '@waterfallmusic/sdk/scales'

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
        n.velocity === other.velocity &&
        Math.abs(n.at - other.at) < dust &&
        Math.abs(n.length - other.length) < dust
      )
    }))

/** A key plays one note at a time. A changed note cuts off the one it lands
 * in, and takes the place of one that starts under it. Two changed notes end up
 * one after the other, and of two in one place the first stays. */
export function settle({ notes, chosen }: Edit): Edit {
  const front = new Map<number, number[]>()
  for (const i of chosen) {
    const { note } = notes[i]!
    const same = front.get(note)
    if (same) same.push(i)
    else front.set(note, [i])
  }
  const kept: RollNote[] = []
  const places = new Set<number>()
  notes.forEach((note, i) => {
    const mine = chosen.has(i)
    let { length } = note
    for (const j of front.get(note.note) ?? []) {
      if (j === i) continue
      const over = notes[j]!
      const together = Math.abs(over.at - note.at) < dust
      if (mine ? together && j < i : note.at > over.at - dust && note.at < over.at + over.length - dust)
        return
      if (!together && note.at < over.at && note.at + length > over.at) length = over.at - note.at
    }
    if (mine) places.add(kept.length)
    kept.push(length === note.length ? note : { ...note, length })
  })
  return { notes: kept, chosen: places }
}

export function add(notes: readonly RollNote[], added: readonly RollNote[]): Edit {
  const chosen = new Set(added.map((_, i) => notes.length + i))
  return settle({ notes: [...notes, ...added], chosen })
}
export const remove = (notes: readonly RollNote[], gone: Chosen): Edit => ({
  notes: notes.filter((_, i) => !gone.has(i)),
  chosen: new Set(),
})
const change = (edit: Edit, to: (note: RollNote) => RollNote): Edit => ({
  notes: edit.notes.map((note, i) => (edit.chosen.has(i) ? to(note) : note)),
  chosen: edit.chosen,
})
const each = ({ notes, chosen }: Edit) => [...chosen].map(i => notes[i]!)

/** Move the chosen notes together. They stop where the first one meets the start,
 * the end (`most`) or the last pitch. In a key they climb by its notes, so a chord
 * stays in it. */
export function move(edit: Edit, by: number, steps: number, most: number, key?: SongKey): Edit {
  const all = each(edit)
  if (!all.length) return edit
  const first = Math.min(...all.map(n => n.at))
  const last = Math.max(...all.map(n => n.at + n.length))
  const shift = clamp(by, -first, Math.max(0, most - last))
  let climb = steps
  while (climb && all.some(n => step(key, n.note, climb) === undefined)) climb -= Math.sign(climb)
  if (!shift && !climb) return edit
  return settle(change(edit, n => ({ ...n, at: n.at + shift, note: step(key, n.note, climb)! })))
}
/** The steps of the key that bring a held note to the row under the pointer. */
export const climbTo = (note: number, row: number, key?: SongKey) =>
  row === note ? 0 : stepsBetween(key, note, nearest(key, row))

/** Drag the end of the chosen notes, or their start with the end in place. */
export function stretch(edit: Edit, by: number, most: number, start = false): Edit {
  return settle(
    change(edit, n => {
      const least = Math.min(n.length, shortest)
      const end = n.at + n.length
      if (!start) return { ...n, length: clamp(n.length + by, least, most - n.at) }
      const at = clamp(n.at + by, 0, end - least)
      return { ...n, at, length: end - at }
    }),
  )
}
export const louder = (edit: Edit, by: number) =>
  change(edit, n => ({ ...n, velocity: clamp(Math.round(n.velocity + by), 1, 127) }))
