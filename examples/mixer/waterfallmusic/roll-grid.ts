import { clamp } from '@waterfallmusic/sdk/fast-draw'
import {
  add,
  alike,
  type Clock,
  climbTo,
  type Edit,
  gridFor,
  louder,
  move,
  type RollNote,
  remove,
  shortener,
  snapTo,
  stretch,
} from '@waterfallmusic/sdk/roll-notes'
import { mostNotes } from '@waterfallmusic/sdk/routing'
import {
  type ChordName,
  chordNotes,
  inKey,
  nearest,
  pitchName,
  type SongKey,
} from '@waterfallmusic/sdk/scales'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { emit } from '@waterfallsim/studio/ui/events'
import { css, html, LitElement, type PropertyValues, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { ifDefined } from 'lit/directives/if-defined.js'
import { createRef, ref } from 'lit/directives/ref.js'

/** What an edit leaves behind. The host stores it and hands it back. */
export interface RollEdit {
  readonly notes: readonly RollNote[]
  /** In sixteenths. */
  readonly length: number
}
interface Layer {
  readonly notes: readonly RollNote[]
  readonly width: number
  readonly height: number
  readonly left: number
  readonly steps: number
  readonly top: number
  readonly rows: number
  readonly ratio: number
}
type Point = { x: number; y: number }
type Hold = 'draw' | 'move' | 'start' | 'end' | 'velocity' | 'box' | 'erase' | 'finish' | 'scroll'
interface Drag {
  readonly hold: Hold
  readonly from: Point
  readonly left: number
  readonly top: number
  /** The note under the pointer, by its place in the list. */
  readonly note?: number
  /** Pixels between the pointer and the right edge of the screen. */
  readonly room: number
  /** What was chosen before, and what new notes got. Both come back when the drag is given up. */
  readonly was: ReadonlySet<number>
  readonly last: { length: number; velocity: number }
  moved: boolean
}

const gap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const middle = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const black = (note: number) => [1, 3, 6, 8, 10].includes(note % 12)
const none: ReadonlySet<number> = new Set()
/** A song plays this many bars before it starts over. */
const mostBars = 16

/** Piano keys, notes and their velocity. Drag on an empty place to draw, on a
 * note to move it, on its ends to change its length, on a stem for velocity.
 * Right-click or double-tap deletes. Shift and drag selects. Times are straight
 * sixteenths. While a finger is down the edit is only a picture here. It is sent
 * once, when the finger lifts.
 * @fires roll-change {@link RollEdit} */
export class RollGrid extends LitElement {
  static override properties = {
    label: {},
    track: { type: Number },
    source: {},
    // The same notes in a new list are no change, and never end a drag.
    notes: {
      attribute: false,
      hasChanged: (to: readonly RollNote[], from?: readonly RollNote[]) => !from || !alike(to, from),
    },
    length: { type: Number },
    bar: { type: Number },
    beat: { type: Number },
    most: { type: Number },
    songKey: { attribute: false },
    chord: { attribute: false },
  }
  /** The accessible name. */
  declare label: string
  /** The track on show. Another one is a new view. */
  declare track: number
  /** Whose notes these are. Another one ends a drag, even when they look the same. */
  declare source: string
  declare notes: readonly RollNote[]
  /** Where the notes start over. */
  declare length: number
  /** One bar and one beat, in sixteenths. */
  declare bar: number
  declare beat: number
  /** The longest it can get. */
  declare most: number
  declare songKey: SongKey | undefined
  declare chord: ChordName | undefined
  /** When each sixteenth sounds, for bends that are cut short. Without one there is no swing. */
  clock: Clock | undefined
  constructor() {
    super()
    this.label = 'Piano roll'
    this.track = 0
    this.source = ''
    this.notes = []
    this.length = this.bar = 16
    this.beat = 4
    this.most = 256
    this.songKey = this.chord = undefined
  }
  static override styles = css`
    :host{display:block;position:relative;min-width:0;overflow:hidden;background:#151c22}
    svg.surface{display:block;width:100%;height:100%;outline:none;touch-action:none;user-select:none;
      -webkit-user-select:none;-webkit-tap-highlight-color:transparent}
    canvas,.overlay{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
    .surface *{pointer-events:none}
    .head{position:absolute;left:-1px;top:0;bottom:0;width:2px;background:#fffdf2;pointer-events:none}
    .surface:focus-visible{outline:2px solid #ffd791;outline-offset:-2px}
    text{font:11px system-ui,sans-serif;pointer-events:none}
    path{shape-rendering:crispEdges}
    .cursor{visibility:hidden}
    .surface:focus-visible .cursor{visibility:visible}
    .said{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  `
  private width = 800
  private height = 400
  // The part in view: the first sixteenth and the first row, and how many of each.
  private left = 0
  private top = 58
  private steps = 17
  private rows = 18
  private chosen: ReadonlySet<number> = none
  private cursor = { at: 0, note: 60 }
  /** What the last edit here sent to the host. */
  private sent: readonly RollNote[] | undefined
  /** New notes get what the last touched one has. */
  private last = { length: 1, velocity: 100 }
  private draft: (Edit & { length: number }) | undefined
  private box: { from: Point; to: Point } | undefined
  private drag: Drag | undefined
  private readonly pointers = new Map<number, Point>()
  private tapped: { note: RollNote; time: number } | undefined
  /** Until somebody scrolls or zooms, all notes stay in view. */
  private fitted = true
  private head = -1
  private readonly line = createRef<HTMLElement>()
  private readonly ink = createRef<HTMLCanvasElement>()
  private readonly selection = createRef<HTMLCanvasElement>()
  private readonly observer = new ResizeObserver(() => this.measure())

  // Points are relative to the top left corner of the notes.
  private get keys() {
    return this.width < 480 ? 36 : 48
  }
  private readonly ruler = 24
  private get lane() {
    return clamp(Math.round(this.height * 0.2), 44, 84)
  }
  private get w() {
    return Math.max(1, this.width - this.keys)
  }
  private get h() {
    return Math.max(1, this.height - this.ruler - this.lane)
  }
  private get cell() {
    return this.w / this.steps
  }
  private get row() {
    return this.h / this.rows
  }
  private get grid() {
    return gridFor(this.cell, this.bar)
  }
  private x(at: number) {
    return (at - this.left) * this.cell
  }
  private y(note: number) {
    return (127 - note - this.top) * this.row
  }
  private stem(velocity: number) {
    return this.h + this.lane - 6 - ((this.lane - 16) * velocity) / 127
  }
  private point(e: MouseEvent): Point {
    const { left, top } = this.getBoundingClientRect()
    return { x: e.clientX - left - this.keys, y: e.clientY - top - this.ruler }
  }
  private place({ x, y }: Point) {
    return {
      at: clamp(this.left + x / this.cell, 0, this.most - 0.001),
      note: clamp(127 - Math.floor(this.top + y / this.row), 0, 127),
    }
  }

  override connectedCallback() {
    super.connectedCallback()
    this.observer.observe(this)
  }
  override disconnectedCallback() {
    this.observer.disconnect()
    this.clearPreview()
    this.cancel()
    super.disconnectedCallback()
  }
  private measure() {
    const { clientWidth, clientHeight } = this
    if (!clientWidth || !clientHeight) return
    this.width = clientWidth
    this.height = clientHeight
    if (this.fitted) this.frame()
    this.requestUpdate()
  }
  /** Show the whole roll and a little beyond its end, with the notes in the middle. */
  private frame() {
    this.fitWidth()
    const pitches = this.notes.map(n => n.note)
    const low = pitches.length ? Math.min(...pitches) : 60
    const high = pitches.length ? Math.max(...pitches) : 71
    // A short device window still needs the same octave and margins as an
    // empty roll. Keep rows at least 14px tall unless the part spans more.
    const visible = Math.min(16, this.h / 14)
    this.rows = clamp(Math.max(visible, this.h / 20, high - low + 5), 5, Math.min(128, this.h / 7))
    this.top = clamp(127.5 - (low + high + this.rows) / 2, 0, 128 - this.rows)
  }
  private fitWidth() {
    this.left = 0
    this.steps = this.length * 1.05
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    const other = changed.has('track') || changed.has('source')
    // Shorter bars can put a pending drag and even the whole viewport past bar 16.
    if (changed.has('bar') || changed.has('most')) {
      this.stop()
      const widest = this.most * 1.05
      this.steps = Math.min(this.steps, widest)
      this.left = Math.min(this.left, widest - this.steps)
      // The first step on show. The left edge itself can lie between two steps.
      const first = Math.ceil(this.left / this.grid) * this.grid
      if (this.cursor.at >= this.most)
        this.cursor = { ...this.cursor, at: Math.min(first, this.most - this.grid) }
    }
    if (!other && !changed.has('notes') && !changed.has('length')) return
    // A song, an undo or another view changed the notes under the finger.
    this.stop()
    // Places in the list only mean the same after an edit made here.
    const mine = !other && !!this.sent && alike(this.notes, this.sent)
    if (!mine) this.chosen = none
    this.sent = undefined
    if (other) {
      this.fitted = true
      this.cursor = { at: 0, note: 60 }
      this.last = { length: 1, velocity: 100 }
    }
    if (!this.fitted) return
    // The rows stay where they are while somebody draws on them.
    const seen = (n: RollNote) => this.y(n.note) >= 0 && this.y(n.note) + this.row <= this.h + 1
    if (other || (!mine && !this.notes.every(seen))) this.frame()
    else this.fitWidth()
    // Enter must not write in a bar that is no longer on show.
    if (this.cursor.at >= this.steps) this.cursor = { ...this.cursor, at: 0 }
  }
  protected override updated() {
    this.paintNotes()
    this.drawHead()
  }

  /** Put the playhead at a sixteenth, or take it away below zero. */
  set position(at: number) {
    if (at === this.head) return
    this.head = at
    this.drawHead()
  }
  private drawHead() {
    const line = this.line.value
    if (!line) return
    const x = this.x(this.head)
    const hidden = this.head < 0 || x < 0 || x > this.w
    if (line.hidden !== hidden) line.hidden = hidden
    if (!hidden) line.style.transform = `translate3d(${this.keys + x}px,0,0)`
  }

  // ── Edits ─────────────────────────────────────────────────────────────

  private commit({ notes, chosen }: Edit, length = this.length) {
    // Looking at a note, or pushing it against the edge, changes nothing. A full
    // track takes no more.
    if (length === this.length && alike(notes, this.notes)) return
    if (notes.length > mostNotes) return
    // A note past the end makes the roll longer, by whole bars.
    const end = notes.reduce((end, n) => Math.max(end, n.at + n.length), length)
    const whole =
      end > length
        ? Math.max(length, Math.min(this.most, Math.ceil(end / this.bar - 1e-6) * this.bar))
        : length
    this.chosen = chosen
    this.remember(notes)
    this.sent = notes
    this.tapped = undefined
    emit<RollEdit>(this, 'roll-change', { notes, length: whole })
  }
  private remember(from: readonly RollNote[] = this.draft?.notes ?? this.notes) {
    const note = from[[...this.chosen].at(-1) ?? -1]
    if (note) this.last = { length: note.length, velocity: note.velocity }
  }
  private choose(chosen: ReadonlySet<number>) {
    this.chosen = chosen
    this.remember()
    this.requestUpdate()
  }
  private get held(): Edit {
    return { notes: this.notes, chosen: this.chosen }
  }
  /** The chord, or the one note, that starts here. */
  private drawn(at: number, note: number, length: number) {
    const start = clamp(at, 0, this.most - 1 / 16)
    const hits = chordNotes(this.chord, nearest(this.songKey, note), this.songKey).map(pitch => ({
      at: start,
      length: Math.min(length, this.most - start),
      note: pitch,
      velocity: this.last.velocity,
    }))
    const edit = add(this.notes, hits, this.clock)
    // A full track takes no more, and never half a chord.
    return edit.notes.length > mostNotes ? { notes: this.notes, chosen: none } : edit
  }

  // ── Pointer ───────────────────────────────────────────────────────────

  /** The note at a point, or the nearest stem under the notes. */
  private hit(p: Point, touch: boolean): number | undefined {
    const slack = touch ? 10 : 5
    if (p.x < 0 || p.y < 0) return
    let best: number | undefined
    if (p.y >= this.h) {
      // Stems of a chord share a place. The cap nearest the finger wins.
      let distance = Infinity
      for (let i = 0; i < this.notes.length; i++) {
        const n = this.notes[i]!
        const dx = Math.abs(p.x - this.x(n.at))
        if (dx > slack) continue
        const far = dx * 4 + Math.abs(p.y - this.stem(n.velocity))
        if (
          best === undefined ||
          far < distance ||
          (far === distance && this.chosen.has(i) && !this.chosen.has(best))
        ) {
          best = i
          distance = far
        }
      }
      return best
    }
    const { note } = this.place(p)
    for (let i = 0; i < this.notes.length; i++) {
      const n = this.notes[i]!
      if (n.note !== note) continue
      const x = p.x - this.x(n.at)
      if (x < -1 || x > Math.max(5, n.length * this.cell)) continue
      if (this.chosen.has(i)) return i
      best = i
    }
    return best
  }
  private grip(p: Point, note: number | undefined, touch: boolean): Hold {
    if (p.y < 0 && p.x >= 0 && Math.abs(p.x - this.x(this.length)) < (touch ? 18 : 9)) return 'finish'
    if (p.x < 0 || p.y < 0) return 'scroll'
    // Past the longest roll there is nothing to draw on.
    if (note === undefined)
      return p.y < this.h && this.left + p.x / this.cell < this.most ? 'draw' : 'velocity'
    if (p.y >= this.h) return 'velocity'
    const n = this.notes[note]!
    const width = n.length * this.cell
    const x = p.x - this.x(n.at)
    // A finger is too wide for two ends and a middle on a short note.
    if (touch) {
      const edge = Math.min(16, width * 0.35)
      return width > 24 && x > width - edge ? 'end' : width > 48 && x < edge ? 'start' : 'move'
    }
    const edge = Math.min(8, width * 0.25)
    return x > width - edge ? 'end' : x < edge ? 'start' : 'move'
  }
  private readonly down = (e: PointerEvent) => {
    if ((e.button !== 0 && e.button !== 2) || this.pointers.size >= 2) return
    const surface = e.currentTarget as SVGSVGElement
    surface.focus({ preventScroll: true })
    surface.setPointerCapture(e.pointerId)
    const from = this.point(e)
    this.pointers.set(e.pointerId, from)
    // A second finger scrolls and zooms. Nothing was sent yet, so nothing is lost.
    if (this.pointers.size > 1) {
      this.giveUp()
      return this.drop()
    }
    const touch = e.pointerType !== 'mouse'
    const note = this.hit(from, touch)
    const was = this.chosen
    let hold = this.grip(from, note, touch)
    if (e.button === 2) hold = 'erase'
    else if (e.shiftKey && hold !== 'scroll' && hold !== 'finish') hold = 'box'
    this.drag = {
      hold,
      from,
      left: this.left,
      top: this.top,
      room: innerWidth - e.clientX,
      was,
      last: this.last,
      moved: false,
      ...(note === undefined ? {} : { note }),
    }
    if (hold === 'erase') {
      this.draft = { ...remove(this.notes, note === undefined ? none : new Set([note])), length: this.length }
      this.choose(none)
    } else if (hold === 'draw') {
      this.chosen = none
      this.sketch(from, e)
    } else if (note !== undefined && hold !== 'box') {
      if (!was.has(note)) this.choose(new Set([note]))
      else this.last = { length: this.notes[note]!.length, velocity: this.notes[note]!.velocity }
    }
    this.requestUpdate()
  }
  /** Draw what the drag would do from here. Alt leaves the grid. */
  private sketch(p: Point, { altKey }: { altKey: boolean }) {
    const d = this.drag!
    const grid = altKey ? 0 : this.grid
    const shift = p.x / this.cell + this.left - (d.from.x / this.cell + d.left)
    const note = d.note === undefined ? undefined : this.notes[d.note]
    // The grid never pulls a note that is off it against the hand.
    const pull = (from: number) => {
      const to = snapTo(from + shift, grid)
      return (to - from) * shift > 0 ? to : from
    }
    const show = (edit: Edit, length = this.length) => {
      this.draft = { ...edit, length }
      this.requestUpdate()
    }
    if (d.hold === 'draw') {
      const { at } = this.place(d.from)
      const start = grid ? Math.floor(at / grid + 1e-6) * grid : at
      const end = this.place(p).at
      // A click gives the length of the last note. A drag to the side sets it.
      const wide = Math.abs(p.x - d.from.x) > 5
      const length = wide ? Math.max(grid || 1 / 16, snapTo(end, grid) - start) : this.last.length
      show(this.drawn(start, this.place(p).note, length))
    } else if (d.hold === 'move' && note) {
      const by = Math.abs(p.x - d.from.x) > 5 ? pull(note.at) - note.at : 0
      const row = clamp(note.note - Math.round((p.y - d.from.y) / this.row), 0, 127)
      const climb = climbTo(note.note, row, this.songKey)
      show(move(this.held, by, climb, this.most, this.songKey, this.clock))
    } else if ((d.hold === 'end' || d.hold === 'start') && note) {
      const edge = d.hold === 'end' ? note.at + note.length : note.at
      let to = pull(edge)
      // The held end never meets the other one. It stops one cell away from it.
      if (grid && d.hold === 'end') to = Math.max(to, note.at + Math.min(grid, note.length))
      if (grid && d.hold === 'start') to = Math.min(to, note.at + note.length - Math.min(grid, note.length))
      show(stretch(this.held, to - edge, this.most, d.hold === 'start', this.clock))
    } else if (d.hold === 'velocity' && note) {
      show(louder(this.held, ((d.from.y - p.y) * 127) / (this.lane - 16)))
    } else if (d.hold === 'finish') {
      // A bar takes 40 to 120 pixels. On a phone the marker is about 25 from the
      // edge of the screen, so there the way to the edge is one bar.
      const wide = Math.min(clamp(this.bar * this.cell, 40, 120), Math.max(16, d.room))
      const bars = Math.round((p.x - d.from.x) / wide)
      // After a change of the time signature the end can be inside a bar. It goes to
      // the next bar line on the side of the drag, and stays put without one.
      const here = this.length / this.bar
      const to = bars > 0 ? Math.floor(here + 1e-6) + bars : Math.ceil(here - 1e-6) + bars
      const next = clamp(to, 1, Math.max(1, Math.floor(this.most / this.bar))) * this.bar
      // It can be past the longest roll already. Only a drag back cuts that off.
      const length = !bars ? this.length : bars > 0 ? Math.max(this.length, next) : next
      const shorten = shortener(this.notes, this.clock)
      const inside = this.notes.flatMap((n, i) => {
        if (n.at >= length) return []
        return { i, note: n.at + n.length > length ? shorten(n, length - n.at) : n }
      })
      const chosen = new Set(inside.flatMap(({ i }, place) => (this.chosen.has(i) ? [place] : [])))
      show({ notes: inside.map(n => n.note), chosen }, length)
    }
  }
  // Keep all wheel/pinch deltas and eraser hits. Other previews are relative
  // to the start of the drag, so only the last pointer sample needs solving.
  private repaint: number | undefined
  private pending: (() => void) | undefined
  private preview(update?: () => void) {
    this.pending = update
    this.repaint ??= requestAnimationFrame(() => {
      this.repaint = undefined
      const next = this.pending
      this.pending = undefined
      if (next) next()
      else this.requestUpdate()
    })
  }
  private clearPreview() {
    if (this.repaint !== undefined) cancelAnimationFrame(this.repaint)
    this.repaint = this.pending = undefined
  }
  private readonly moved = (e: PointerEvent) => {
    const p = this.point(e)
    const before = this.pointers.get(e.pointerId)
    if (!before) {
      if (e.pointerType === 'mouse') {
        const cursor = this.shape(p)
        if (this.style.cursor !== cursor) this.style.cursor = cursor
      }
      return
    }
    this.pointers.set(e.pointerId, p)
    if (this.pointers.size === 2) {
      const other = [...this.pointers.values()].find(q => q !== p)!
      const zoom = Math.max(20, gap(p, other)) / Math.max(20, gap(before, other))
      return this.look(middle(before, other), middle(p, other), zoom, zoom)
    }
    const d = this.drag
    if (!d || (!d.moved && gap(d.from, p) < (e.pointerType === 'mouse' ? 3 : 7))) return
    d.moved = true
    if (d.hold === 'erase') {
      // Capture follows the pointer past the grid. Snapping those positions
      // to a beat or pitch can erase a note the pointer never touched.
      if (p.x < 0 || p.x >= this.w || p.y < 0 || p.y >= this.h) return
      const at = this.left + p.x / this.cell
      const { note } = this.place(p)
      const { notes, length } = this.draft!
      const over = notes.findIndex(n => n.note === note && at >= n.at && at < n.at + n.length)
      if (over < 0) return
      this.draft = { ...remove(notes, new Set([over])), length }
      this.preview()
    } else if (d.hold === 'scroll') {
      this.look(before, { x: d.from.y < 0 ? p.x : before.x, y: d.from.x < 0 ? p.y : before.y }, 1, 1)
    } else if (d.hold === 'box') this.preview(() => this.selectBox(d, p))
    else this.preview(() => this.sketch(p, e))
  }
  private selectBox(d: Drag, p: Point) {
    this.box = { from: d.from, to: p }
    const [x0, x1] = [Math.min(p.x, d.from.x), Math.max(p.x, d.from.x)]
    const [y0, y1] = [Math.min(p.y, d.from.y), Math.max(p.y, d.from.y)]
    const chosen = new Set(d.was)
    this.notes.forEach((n, i) => {
      const x = this.x(n.at)
      const y = this.y(n.note)
      if (x < x1 && x + n.length * this.cell > x0 && y < y1 && y + this.row > y0) chosen.add(i)
    })
    this.choose(chosen)
  }
  private readonly up = (e: PointerEvent) => {
    const last = this.pointers.get(e.pointerId)
    if (!last) return
    // The release can be farther along than the last delivered move.
    if (this.drag && gap(last, this.point(e))) this.moved(e)
    this.pointers.delete(e.pointerId)
    // A release can beat the next display frame. Commit the final move once.
    this.pending?.()
    const { drag: d, draft } = this
    this.drop()
    if (!d) return
    const still = !d.moved && d.note !== undefined && d.hold !== 'erase'
    if (still && d.hold === 'box') {
      this.tapped = undefined
      const chosen = new Set(d.was)
      if (!chosen.delete(d.note!)) chosen.add(d.note!)
      return this.choose(chosen)
    }
    // Only the note itself takes a double tap, not its stem.
    if (still && d.hold !== 'velocity') {
      const note = this.notes[d.note!]!
      const twice = !!this.tapped && alike([this.tapped.note], [note]) && e.timeStamp - this.tapped.time < 400
      this.tapped = twice ? undefined : { note, time: e.timeStamp }
      if (twice) return this.commit(remove(this.notes, new Set([d.note!])))
      return this.choose(new Set([d.note!]))
    }
    this.tapped = undefined
    if (still) return this.choose(new Set([d.note!]))
    if (draft) this.commit(draft, draft.length)
  }
  private shape(p: Point) {
    const note = this.hit(p, false)
    const hold = this.grip(p, note, false)
    if (hold === 'velocity') return note === undefined ? 'default' : 'ns-resize'
    if (hold === 'scroll') return 'grab'
    return hold === 'move' ? 'move' : hold === 'draw' ? 'crosshair' : 'ew-resize'
  }
  /** Leave the drag without its edit. */
  private drop() {
    this.clearPreview()
    this.drag = this.draft = this.box = undefined
    this.requestUpdate()
  }
  /** Choose what was chosen before the drag. The next click starts afresh. */
  private giveUp() {
    this.tapped = undefined
    if (!this.drag) return
    this.chosen = this.drag.was
    this.last = this.drag.last
  }
  private stop() {
    this.clearPreview()
    this.giveUp()
    this.pointers.clear()
    this.drag = this.draft = this.box = undefined
  }
  private readonly cancel = (e?: PointerEvent) => {
    // Lost capture follows a normal release. The other finger still owns the pinch.
    if (e && !this.pointers.has(e.pointerId)) return
    if (e && this.pointers.size === 2) {
      this.pointers.delete(e.pointerId)
      return
    }
    if (!this.pointers.size) return
    this.stop()
    this.requestUpdate()
  }

  /** Bring what is at `from` to `to`, larger or smaller. */
  private look(from: Point, to: Point, across: number, up: number) {
    const { left, top, steps, rows } = this
    const at = this.left + from.x / this.cell
    const key = this.top + from.y / this.row
    const widest = this.most * 1.05
    this.steps = clamp(this.steps / across, Math.min(2, widest), widest)
    this.rows = clamp(this.rows / up, 5, 128)
    this.left = clamp(at - to.x / this.cell, 0, widest - this.steps)
    this.top = clamp(key - to.y / this.row, 0, 128 - this.rows)
    this.fitted = false
    if (this.left !== left || this.top !== top || this.steps !== steps || this.rows !== rows) this.preview()
  }
  private readonly wheel = (e: WheelEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (this.pointers.size) return
    const p = this.point(e)
    const unit = e.deltaMode === 1 ? 20 : e.deltaMode === 2 ? this.h : 1
    const [dx, dy] = e.shiftKey && !e.deltaX ? [e.deltaY * unit, 0] : [e.deltaX * unit, e.deltaY * unit]
    const zoom = Math.exp(clamp(-dy / 360, -1, 1))
    if (e.ctrlKey || e.metaKey) this.look(p, p, zoom, 1)
    else if (e.altKey) this.look(p, p, 1, zoom)
    else this.look(p, { x: p.x - dx, y: p.y - dy }, 1, 1)
  }

  // ── Keyboard ──────────────────────────────────────────────────────────

  private readonly key = (e: KeyboardEvent) => {
    if (this.pointers.size) {
      if (e.key !== 'Escape') return
      this.cancel()
    } else if (!this.press(e)) return
    this.tapped = undefined
    e.preventDefault()
    e.stopPropagation()
  }
  /** Whether the key meant something here. */
  private press({ key, shiftKey, altKey, ctrlKey, metaKey }: KeyboardEvent): boolean {
    // Undo and every other shortcut belong to the desk.
    if (ctrlKey || metaKey) {
      if (key.toLowerCase() !== 'a') return false
      this.choose(new Set(this.notes.keys()))
      return true
    }
    if (key === 'Escape' && this.chosen.size) this.choose(none)
    else if ((key === 'Delete' || key === 'Backspace') && this.chosen.size)
      this.commit(remove(this.notes, this.chosen))
    else if (key === 'Enter' && !this.chosen.size) {
      const { at, note } = this.cursor
      const on = (pitch: number) =>
        this.notes.findIndex(n => n.note === pitch && at >= n.at - 1e-6 && at < n.at + n.length)
      // Outside the key a new note goes to the nearest pitch in it. One can be there already.
      const over = on(note) >= 0 ? on(note) : on(nearest(this.songKey, note))
      if (over >= 0) this.choose(new Set([over]))
      else this.commit(this.drawn(at, note, this.last.length))
    } else if (key.startsWith('Arrow')) this.arrow(key.slice(5), shiftKey, altKey)
    else return false
    return true
  }
  /** Arrows move the chosen notes, or the cursor while there are none. With Shift
   * they go an octave, or change the length. */
  private arrow(way: string, shift: boolean, alt: boolean) {
    const across = Number(way === 'Right') - Number(way === 'Left')
    const up = Number(way === 'Up') - Number(way === 'Down')
    const by = across * (alt ? 1 / 16 : this.grid)
    if (!this.chosen.size) {
      const at = clamp(snapTo(this.cursor.at, this.grid) + across * this.grid, 0, this.most - this.grid)
      this.cursor = { at, note: clamp(this.cursor.note + up * (shift ? 12 : 1), 0, 127) }
      this.reveal(at, this.cursor.note)
      return
    }
    // An octave is a whole one or none, or the notes would leave the key.
    const room = [...this.chosen].every(i => {
      const to = this.notes[i]!.note + up * 12
      return to >= 0 && to <= 127
    })
    const edit = !shift
      ? move(this.held, by, up, this.most, this.songKey, this.clock)
      : across
        ? stretch(this.held, by, this.most, false, this.clock)
        : move(this.held, 0, room ? up * 12 : 0, this.most, undefined, this.clock)
    this.commit(edit)
    const first = edit.notes[[...edit.chosen][0]!]!
    this.reveal(first.at, first.note)
  }
  private reveal(at: number, note: number) {
    if (at < this.left || at >= this.left + this.steps) this.left = Math.max(0, at - this.steps / 2)
    if (this.y(note) < 0 || this.y(note) + this.row > this.h + 1)
      this.top = clamp(127 - note - this.rows / 2, 0, 128 - this.rows)
    this.requestUpdate()
  }

  // ── Picture ───────────────────────────────────────────────────────────

  private pianoKeys(lit: ReadonlySet<number>) {
    const first = Math.floor(this.top)
    const last = Math.min(128, Math.ceil(this.top + this.rows))
    const { songKey: key, row, keys, w } = this
    const isRoot = (note: number) => note % 12 === (key?.root ?? 0)
    const notes = Array.from({ length: last - first }, (_, i) => 127 - first - i)
    const rows = notes.map(note => {
      const root = isRoot(note)
      const dark = key ? !inKey(key, note) : black(note)
      return svg`<g transform="translate(0 ${this.y(note)})">
        <rect width=${keys} height=${row} fill="#8b989e"/>
        <rect width=${black(note) ? keys * 0.62 : keys - 1} height=${Math.max(1, row - 1)}
          fill=${lit.has(note) ? '#ffc174' : black(note) ? '#20282e' : '#cfd8da'}/>
        <rect x=${keys} width=${w} height=${row} fill=${dark ? '#161d22' : key && root ? '#2b3b40' : '#222a30'}/>
        <path d="M${keys} ${row}h${w}" stroke=${note % 12 ? '#12181c' : '#46545c'}/>
      </g>`
    })
    // The names go over all the keys, as a row can be lower than a letter.
    const named = notes.filter(note => isRoot(note) && row * 12 >= 14)
    return [
      rows,
      named.map(
        note =>
          svg`<text x=${keys - 4} y=${this.y(note) + row / 2 + 4} text-anchor="end" fill="#11181c" stroke="#cfd8da" stroke-width="3" paint-order="stroke">${pitchName(note)}</text>`,
      ),
    ]
  }
  private lines() {
    const { grid, bar, beat, cell, ruler, height } = this
    // Far out only bars are told apart, then only every fourth one.
    const stride = grid * cell >= 6 ? grid : bar * Math.ceil(14 / (bar * cell))
    const every = Math.max(1, 2 ** Math.ceil(Math.log2(30 / (bar * cell))))
    const from = Math.floor(this.left / stride)
    const count = Math.ceil((this.left + this.steps) / stride) - from + 1
    const on = (at: number, of: number) => Math.abs(at / of - Math.round(at / of)) < 1e-6
    return Array.from({ length: count }, (_, i) => {
      const at = (from + i) * stride
      const isBar = on(at, bar)
      const isBeat = on(at % bar, beat)
      const number = Math.round(at / bar)
      const text = isBar
        ? number % every
          ? ''
          : String(number + 1)
        : isBeat && beat * cell >= 34
          ? `${Math.floor(at / bar + 1e-6) + 1}.${Math.round((at % bar) / beat) + 1}`
          : ''
      return svg`<g transform="translate(${Math.round(this.x(at))} 0)">
        <path d="M.5 ${text ? ruler - 9 : ruler}V${height}" stroke=${isBar ? '#6f828a' : isBeat ? '#48565e' : '#2d373e'}/>
        ${text ? svg`<text x="5" y=${ruler - 8} fill=${isBar ? '#e8f2f3' : '#9fb2b9'}>${text}</text>` : null}
      </g>`
    })
  }
  // Separate the selection so a drag leaves the other notes and stems alone,
  // except where the edit really did cut or remove an overlapping note.
  private readonly layers = new WeakMap<HTMLCanvasElement, Layer>()
  private readonly restoreLayer = (event: Event) => {
    this.layers.delete(event.currentTarget as HTMLCanvasElement)
    this.requestUpdate()
  }
  private paintNotes() {
    const { left, steps } = this
    const { notes, chosen } = this.draft ?? this.held
    const plain: RollNote[] = []
    const selected: RollNote[] = []
    for (let i = 0; i < notes.length; i++) {
      const n = notes[i]!
      if (n.at >= left + steps || n.at + n.length <= left) continue
      if (chosen.has(i)) selected.push(n)
      else plain.push(n)
    }
    if (this.ink.value) this.paintLayer(this.ink.value, plain, '#59dcca')
    if (this.selection.value) this.paintLayer(this.selection.value, selected, '#ffc174')
  }
  private paintLayer(canvas: HTMLCanvasElement, notes: readonly RollNote[], color: string) {
    const { width, height, left, steps, top, rows, keys, ruler, w, h, row, cell, lane } = this
    const ratio = Math.min(3, window.devicePixelRatio || 1)
    const previous = this.layers.get(canvas)
    // Vertical scrolling and pitch edits leave the velocity lane intact.
    const keepLane =
      previous &&
      width === previous.width &&
      height === previous.height &&
      left === previous.left &&
      steps === previous.steps &&
      ratio === previous.ratio &&
      notes.length === previous.notes.length &&
      notes.every((n, i) => {
        const old = previous.notes[i]!
        return n.at === old.at && n.velocity === old.velocity
      })
    if (
      keepLane &&
      top === previous.top &&
      rows === previous.rows &&
      notes.every((n, i) => n === previous.notes[i])
    )
      return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    this.layers.set(canvas, { notes, width, height, left, steps, top, rows, ratio })
    const pixels = Math.round(width * ratio)
    const lines = Math.round(height * ratio)
    if (canvas.width !== pixels) canvas.width = pixels
    if (canvas.height !== lines) canvas.height = lines
    ctx.setTransform(pixels / width, 0, 0, lines / height, 0, 0)
    ctx.clearRect(0, 0, width, keepLane ? ruler + h : height)
    ctx.translate(keys, ruler)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, w, h)
    ctx.clip()
    ctx.font = '11px system-ui,sans-serif'
    ctx.strokeStyle = '#0d1c20'
    ctx.fillStyle = color
    const tall = Math.max(2, row - 1)
    for (const n of notes) {
      const y = this.y(n.note)
      if (y + row <= 0 || y >= h) continue
      const x = this.x(n.at)
      const wide = Math.max(3, n.length * cell - 1)
      ctx.globalAlpha = 0.45 + (0.55 * n.velocity) / 127
      // At overview scale there is no room for two rounded corners.
      if (wide < 8 || tall < 5) {
        ctx.fillRect(x + 1, y + 0.5, wide - 1, tall - 1)
        ctx.globalAlpha = 1
        ctx.strokeRect(x + 0.5, y, wide, tall)
      } else {
        ctx.beginPath()
        ctx.roundRect(x + 0.5, y, wide, tall, 2)
        ctx.fill()
        ctx.globalAlpha = 1
        ctx.stroke()
      }
      // Keep the name in view even when the start is off the left edge.
      const name = 5 + Math.max(0, -x)
      if (wide >= name + 25 && tall >= 13) {
        ctx.fillStyle = '#0b2226'
        ctx.fillText(pitchName(n.note), x + 0.5 + name, y + tall / 2 + 4)
        ctx.fillStyle = color
      }
    }
    ctx.restore()
    if (keepLane) return
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, h, w, lane)
    ctx.clip()
    ctx.fillStyle = color
    for (const n of notes) {
      const x = this.x(n.at) + 1
      if (x < -4) continue
      const y = this.stem(n.velocity)
      ctx.fillRect(Math.round(x) - 1, y, 2, h + lane - y)
      ctx.beginPath()
      ctx.arc(x, y, 4, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }
  protected override render() {
    const { width, height, keys, ruler, w, h, box, grid } = this
    const { notes, chosen, length } = this.draft ?? { ...this.held, length: this.length }
    const lit = new Set<number>()
    for (const i of chosen) {
      // A new selection can precede the host handing the inserted notes back.
      const n = notes[i]
      if (n && n.at < this.left + this.steps && n.at + n.length > this.left) lit.add(n.note)
    }
    const end = this.x(length)
    // Shorter bars can leave a part that the song never gets to.
    const played = Math.min(end, this.x(mostBars * this.bar))
    const { at, note } = this.cursor
    const only = chosen.size === 1 ? notes[[...chosen][0]!] : undefined
    const said = only
      ? `${pitchName(only.note)}, step ${+(only.at + 1).toFixed(2)}, length ${+only.length.toFixed(2)}, velocity ${only.velocity}`
      : chosen.size
        ? chosen.size + ' notes'
        : `${pitchName(note)}, step ${+(at + 1).toFixed(2)}`
    return html`<svg class="surface" role="application" tabindex="0" aria-label=${ifDefined(this.label)}
      viewBox="0 0 ${width} ${height}" @pointerdown=${this.down} @pointermove=${this.moved} @pointerup=${this.up}
      @pointercancel=${this.cancel} @lostpointercapture=${this.cancel} @contextmenu=${(e: Event) => e.preventDefault()}
      @keydown=${inputDispatcher.focused(this.key)} @wheel=${this.wheel}>
      <rect width="100%" height="100%" fill="#12191e"/>
      <rect width="100%" height=${ruler} fill="#202a32"/>
      <svg y=${ruler} width=${width} height=${h} overflow="hidden">
        ${guard([width, h, this.top, this.rows, this.songKey, ...lit], () => this.pianoKeys(lit))}
      </svg>
      <svg x=${keys} width=${w} height=${height} overflow="hidden">
        ${guard([width, height, this.left, this.steps, this.bar, this.beat], () => this.lines())}
      </svg>
      <path d="M0 ${ruler}h${width}M0 ${ruler + h}h${width}M${keys} 0v${height}" stroke="#55656d"/>
      <svg x=${keys} y=${ruler} width=${w} height=${h} overflow="hidden">
        ${chosen.size ? null : svg`<rect class="cursor" x=${this.x(at)} y=${this.y(note)} width=${grid * this.cell} height=${this.row} fill="#ffd79133" stroke="#ffd791"/>`}
      </svg>
    </svg>
    <canvas ${ref(this.ink)} aria-hidden="true" @contextrestored=${this.restoreLayer}></canvas>
    ${chosen.size ? html`<canvas ${ref(this.selection)} aria-hidden="true" @contextrestored=${this.restoreLayer}></canvas>` : null}
    <svg class="overlay" viewBox="0 0 ${width} ${height}" aria-hidden="true">
      <svg x=${keys} y=${ruler} width=${w} height=${h} overflow="hidden">
        ${box ? svg`<rect x=${Math.min(box.from.x, box.to.x)} y=${Math.min(box.from.y, box.to.y)} width=${Math.abs(box.to.x - box.from.x)} height=${Math.abs(box.to.y - box.from.y)} fill="#ffd7911f" stroke="#ffd791"/>` : null}
      </svg>
      <svg x=${keys} width=${w} height=${height} overflow="hidden" pointer-events="none">
        <rect x=${played} y=${ruler} width=${Math.max(0, w - played)} height=${height} fill="#0a0f12" fill-opacity=".6"/>
        <path class="finish" d="M${end} ${ruler}V${height}" stroke="#ffc174"/>
        <path d="M${end - 9} 5h9v${ruler - 5}Z" fill="#ffc174" style="shape-rendering:auto"/>
      </svg>
    </svg>
    <div class="head" hidden ${ref(this.line)}></div>
    <span class="said" role="status">${said}</span>`
  }
}
customElements.define('roll-grid', RollGrid)
