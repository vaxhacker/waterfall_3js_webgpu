import { longestCurve, mostNotes, mostPoints, type TakeNote } from '@waterfallmusic/sdk/routing'
import { nearest, type SongKey, step, stepsBetween } from '@waterfallmusic/sdk/scales'
import { cutCurves } from '@waterfallmusic/sdk/sequence'

/** Edits of a list of notes. Times are straight sixteenths from the start of the
 * roll. A note is known by its place in the list, which every edit here keeps, so
 * a selection is a set of those places. No edit changes the list it is given. */
export type RollNote = Readonly<TakeNote>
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

/** End a note earlier. What bends it keeps its pace, so the rest of that goes too.
 * A bend is spread over the time the note sounds, which swing changes. */
export function cutShort(note: RollNote, length: number, clock = straight): RollNote {
  const start = clock(note.at)
  const share = (clock(note.at + length) - start) / (clock(note.at + note.length) - start)
  return { ...note, length, ...cutCurves(note, share) }
}

/** A key plays one note at a time. A changed note cuts off the one it lands
 * in, and takes the place of one that starts under it. Two changed notes end up
 * one after the other, and of two in one place the first stays. */
export function settle({ notes, chosen }: Edit, clock = straight): Edit {
  const together = (a: RollNote, b: RollNote) => Math.abs(a.at - b.at) < dust
  // End a note where the first of these begins.
  const cut = (note: RollNote, by: readonly RollNote[]) => {
    const next = Math.min(...by.filter(over => over.at > note.at + dust).map(over => over.at))
    return note.at + note.length > next ? cutShort(note, next - note.at, clock) : note
  }
  // The changed notes first, among themselves. Only what is left of them counts for the others.
  // A unison from another source can reach different downstream devices.
  const key = (note: RollNote) => (note.source ?? '') + '/' + note.note
  const front = new Map<string, RollNote[]>()
  const first = new Set<number>()
  for (const i of [...chosen].sort((a, b) => a - b)) {
    const note = notes[i]!
    const same = front.get(key(note))
    if (same?.some(over => together(over, note))) continue
    if (same) same.push(note)
    else front.set(key(note), [note])
    first.add(i)
  }
  for (const [note, same] of front)
    front.set(
      note,
      same.map(n => cut(n, same)),
    )
  const kept: RollNote[] = []
  const places = new Set<number>()
  notes.forEach((note, i) => {
    const over = front.get(key(note)) ?? []
    if (chosen.has(i)) {
      if (!first.has(i)) return
      places.add(kept.length)
    } else if (over.some(n => note.at > n.at - dust && note.at < n.at + n.length - dust)) return
    kept.push(cut(note, over))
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

const axes = ['bend', 'pressure', 'timbre'] as const
/** How finely a curve can be drawn again, in straight pieces. Every number up to 32,
 * because the one that meets the corners of a bend needs the fewest. */
const pieces = [
  ...Array.from({ length: 32 }, (_, i) => i + 1),
  ...[40, 48, 64, 96, 128, 192, 256, 384, 512, 768, 1024],
]

/** The same curve in fewer pieces of equal length. It keeps both ends. */
function redrawn(line: readonly number[], count: number) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const x = (i * (line.length - 1)) / count
    const j = Math.floor(x)
    return line[j]! + (line[Math.ceil(x)]! - line[j]!) * (x - j)
  })
}
/** How far the second curve is from the first at most. Both are straight between their
 * points, so the first one's points, its turns among them, are where it can be off. */
function miss(line: readonly number[], drawn: readonly number[]) {
  const last = line.length - 1
  return line.reduce((most, value, i) => {
    const x = (i * (drawn.length - 1)) / last
    const j = Math.floor(x)
    return Math.max(most, Math.abs(drawn[j]! + (drawn[Math.ceil(x)]! - drawn[j]!) * (x - j) - value))
  }, 0)
}

/** Draw the curves of a dense part with fewer points, until a track can hold them.
 * A device can write 64 points for a note whose bend needs three. Every curve may be
 * off by the same amount, and that is as small as the space allows. */
function thinned(notes: readonly RollNote[]): readonly RollNote[] {
  const lines = notes.flatMap((note, i) =>
    axes.flatMap(axis => {
      const line = note.curves?.[axis]
      return line?.length ? [{ i, axis, line }] : []
    }),
  )
  const total = lines.reduce((sum, { line }) => sum + line.length, 0)
  if (total <= mostPoints && lines.every(({ line }) => line.length <= longestCurve)) return notes
  // Every way to draw each curve, from the value at the attack to all its points.
  const ways = lines.map(({ axis, line }) => {
    // One cent of bend weighs as much as one of the 127 steps of pressure or slide.
    const unit = axis === 'bend' ? 100 : 1
    const held = { count: 0, off: unit * Math.max(...line.map(v => Math.abs(v - line[0]!))) }
    const coarser = pieces.filter(count => count < line.length - 1)
    return [
      held,
      ...coarser.map(count => ({ count, off: unit * miss(line, redrawn(line, count)) })),
      ...(line.length <= longestCurve ? [{ count: line.length - 1, off: 0 }] : []),
    ]
  })
  // Allow a little more until it fits. A held value takes no point, so at last everything
  // does. No bend is further off than 256 semitones, which are 25,600 cents.
  let counts: number[] = []
  for (let most = 1e-6; most < 1e5; most *= 1.1) {
    counts = ways.map(way => (way.find(({ off }) => off <= most) ?? way.at(-1)!).count)
    if (counts.reduce((sum, count) => sum + (count && count + 1), 0) <= mostPoints) break
  }
  const out: TakeNote[] = notes.map(({ curves: _, ...note }) => note)
  lines.forEach(({ i, axis, line }, k) => {
    const note = out[i]!
    const count = counts[k]!
    if (!count) note[axis] = line[0]!
    else {
      note.curves ??= {}
      note.curves[axis] = count < line.length - 1 ? redrawn(line, count) : line
    }
  })
  return out
}

/** What a track can hold of an edit, as near to it as can be. An edit of a full track
 * always lands, and no chord loses a note to it. The quietest of the other notes give
 * way, and equally loud ones all over the roll, so that no bar falls silent. */
export function fit({ notes, chosen }: Edit): Edit {
  const extra = notes.length - mostNotes
  if (extra <= 0) return { notes: thinned(notes), chosen }
  // Multiples of the golden ratio spread out evenly, however many of them are taken.
  const spread = (i: number) => (i * 0.6180339887498949) % 1
  const gone = new Set(
    notes
      .map((_, i) => i)
      .sort(
        (a, b) =>
          Number(chosen.has(a)) - Number(chosen.has(b)) ||
          notes[a]!.velocity - notes[b]!.velocity ||
          spread(a) - spread(b),
      )
      .slice(0, extra),
  )
  const kept = [...notes.keys()].filter(i => !gone.has(i))
  return {
    notes: thinned(kept.map(i => notes[i]!)),
    chosen: new Set(kept.flatMap((i, place) => (chosen.has(i) ? [place] : []))),
  }
}
