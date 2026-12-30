import { css, html, LitElement, type PropertyValues, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { RollNote } from '@waterfallmusic/sdk/roll'
import { emit } from '@waterfallsim/studio/ui/events'
import {
  changeNote,
  insertNote,
  midiPitch as pitch,
  removeNote,
  snapDelta,
} from '@waterfallmusic/sdk/roll-edit'

type Point = { x: number; y: number }
type Action = 'move' | 'start' | 'end' | 'velocity' | 'time' | 'pitch' | 'pan'
type Drag = {
  from: Point
  action: Action
  note?: RollNote
  cycle: boolean
  moved: boolean
  left: number
  top: number
  steps: number
  rows: number
}
const limit = (n: number, low: number, high: number) => Math.max(low, Math.min(n, high))
const beat = (n: number) => `${Math.floor(n / 16) + 1}.${(Math.floor(n / 4) % 4) + 1}`
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
const describe = (n: RollNote) =>
  pitch(n.note) +
  ', MIDI ' +
  n.note +
  ', step ' +
  +(n.at + 1).toFixed(3) +
  ', length ' +
  +n.length.toFixed(3) +
  ', velocity ' +
  n.velocity

/** The only authoritative notes come from the channel. Pointer previews live here until release. */
export class RollGrid extends LitElement {
  static override properties = {
    notes: { attribute: false },
    channel: { type: Number },
    span: { type: Number },
    snap: { type: Number },
    position: { type: Number },
    follow: { type: Boolean },
    locked: { type: Boolean },
  }
  declare notes: RollNote[]
  declare channel: number
  declare span: number
  declare snap: number
  declare position: number
  declare follow: boolean
  declare locked: boolean
  constructor() {
    super()
    this.notes = []
    this.channel = 1
    this.span = 16
    this.snap = 1
    this.position = -1
    this.follow = true
    this.locked = false
  }
  static override styles = css`
    :host{display:block;min-width:0;min-height:0;width:100%;height:100%;overflow:hidden;background:#151c22}
    svg.surface{display:block;width:100%;height:100%;outline:none;touch-action:none;user-select:none;
      -webkit-user-select:none;-webkit-tap-highlight-color:transparent;overscroll-behavior:contain}
    .surface:focus-visible{outline:2px solid #89ebd5;outline-offset:-2px}
    text{font:11px ui-monospace,monospace;pointer-events:none}
    .label{font-weight:bold;letter-spacing:.04em}
    .ticks{shape-rendering:crispEdges}
    .cursor{visibility:hidden}
    .surface:focus .cursor{visibility:visible}
    [data-note]:hover{filter:brightness(1.12)}
    .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
  `
  private width = 800
  private height = 390
  private left = 0
  private top = 58
  private steps = 16
  private rows = 18
  private selected: number | null = null
  private cursor = { at: 0, note: 60 }
  private preview: RollNote[] | null = null
  private drag: Drag | null = null
  private pointers = new Map<number, Point>()
  private tap: { point: Point; time: number } | null = null
  private fitted = true
  private observer?: ResizeObserver

  // Coordinates everywhere below are relative to the top left of the note area.
  private get keys() {
    return this.width < 480 ? 42 : 54
  }
  private get ruler() {
    return this.height < 220 ? 22 : 28
  }
  private get lane() {
    return limit(Math.round(this.height * 0.2), 38, 92)
  }
  private get w() {
    return Math.max(1, this.width - this.keys)
  }
  private get h() {
    return Math.max(1, this.height - this.ruler - this.lane)
  }
  private get step() {
    return this.w / this.steps
  }
  private get row() {
    return this.h / this.rows
  }
  private x(at: number) {
    return (at - this.left) * this.step
  }
  private y(note: number) {
    return (127 - note - this.top) * this.row
  }
  private stem(n: RollNote) {
    return this.h + this.lane - 7 - ((this.lane - 16) * n.velocity) / 127
  }
  private point(e: MouseEvent) {
    const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) * this.width) / rect.width - this.keys,
      y: ((e.clientY - rect.top) * this.height) / rect.height - this.ruler,
    }
  }
  private at(p: Point) {
    return {
      at: limit(this.left + p.x / this.step, 0, this.span - 0.0001),
      note: limit(127 - Math.floor(this.top + p.y / this.row), 0, 127),
    }
  }
  private resize = () => {
    if (!this.clientWidth || !this.clientHeight) return
    this.width = this.clientWidth
    this.height = this.clientHeight
    if (this.fitted) this.framePitch()
    this.requestUpdate()
  }
  override connectedCallback() {
    super.connectedCallback()
    this.observer = new ResizeObserver(this.resize)
    this.observer.observe(this)
    this.resize()
  }
  override disconnectedCallback() {
    this.observer?.disconnect()
    this.cancel()
    super.disconnectedCallback()
  }
  private framePitch() {
    const pitches = this.notes.filter(n => n.at < this.span).map(n => n.note)
    const low = pitches.length ? Math.min(...pitches) : 60
    const high = pitches.length ? Math.max(...pitches) : 60
    const target = this.width < 480 ? 24 : 19
    this.rows = limit(Math.max(Math.round(this.h / target), high - low + 5), 5, 128)
    this.top = limit(Math.round(127.5 - (low + high + this.rows) / 2), 0, 128 - this.rows)
  }
  fit() {
    this.fitted = true
    this.left = 0
    this.steps = this.span
    this.framePitch()
    this.requestUpdate()
  }
  protected override willUpdate(changes: PropertyValues) {
    const changed = changes.has('channel') || changes.has('span')
    if (changed || changes.has('locked')) {
      this.cancel()
      if (this.selected !== null) this.select(null)
      if (changed || this.fitted) {
        this.fit()
        this.cursor = { at: 0, note: this.notes.length ? this.at({ x: 0, y: this.h / 2 }).note : 60 }
      }
    } else if (changes.has('notes')) {
      // An external change, such as undo, invalidates any in-flight edit of the old take.
      if (this.drag?.note) this.cancel()
      if (this.selected !== null && !this.notes.some(n => n.id === this.selected)) this.select(null)
      // Keep recording stable until a pitch arrives outside the fitted view.
      if (
        this.fitted &&
        this.locked &&
        this.notes.some(n => this.y(n.note) < 0 || this.y(n.note) + this.row > this.h)
      )
        this.framePitch()
    }
    if (
      this.follow &&
      this.position >= 0 &&
      !this.drag &&
      (this.position < this.left || this.position >= this.left + this.steps)
    )
      this.left = limit(this.position - 0.1 * this.steps, 0, this.span - this.steps)
  }

  private send(name: string, detail?: RollNote | RollNote[] | boolean | null) {
    emit(this, `roll-${name}`, detail)
  }
  private pauseFollow() {
    if (this.follow) this.send('follow', false)
  }
  private select(note: RollNote | null) {
    this.selected = note?.id ?? null
    if (note) this.cursor = { at: note.at, note: note.note }
    this.send('select', note)
    this.requestUpdate()
  }
  private commit(notes: RollNote[], id: number | null) {
    if (this.locked || notes === this.notes) return
    const note = notes.find(n => n.id === id)
    const old = this.notes.find(n => n.id === id)
    if (
      old &&
      note &&
      old.at === note.at &&
      old.length === note.length &&
      old.note === note.note &&
      old.velocity === note.velocity
    )
      return
    this.send('edit', notes)
    this.select(note ?? null)
  }
  private insert() {
    if (this.locked || this.notes.length >= 512) return
    const notes = insertNote(this.notes, this.cursor.at, this.cursor.note, this.span, this.snap)
    const ids = new Set(this.notes.map(n => n.id))
    const added = notes.find(n => !ids.has(n.id))
    if (added) this.commit(notes, added.id)
  }
  private hits(p: Point, touch: boolean) {
    const slack = touch ? 9 : 4
    const key = this.at(p).note
    const candidates = this.notes.filter(n => {
      if (n.at >= this.span) return false
      const dx = p.x - this.x(n.at)
      if (p.y >= this.h) return Math.abs(dx) <= slack + 2 && p.y >= this.stem(n) - slack
      return n.note === key && dx >= -2 && dx <= Math.max(3, n.length * this.step) + 2
    })
    // Prefer the nearest stem cap when several voices start together.
    if (p.y >= this.h)
      return candidates.sort((a, b) => Math.abs(p.y - this.stem(a)) - Math.abs(p.y - this.stem(b)))
    // Rotate through every coincident body, retaining the selected note for a drag.
    const i = candidates.findIndex(n => n.id === this.selected)
    return i < 0 ? candidates.reverse() : candidates.slice(i).concat(candidates.slice(0, i))
  }
  private action(p: Point, note: RollNote | undefined, touch: boolean): Action {
    if (p.x < 0) return 'pitch'
    if (p.y < 0) return 'time'
    if (!note) return 'pan'
    if (p.y >= this.h) return 'velocity'
    const width = note.length * this.step
    const end = Math.min(width * 0.26, touch ? 13 : 7)
    const x = p.x - this.x(note.at)
    return x < end ? 'start' : x > width - end ? 'end' : 'move'
  }
  private down(e: PointerEvent) {
    if (e.button !== 0 || this.pointers.size >= 2) return
    const el = e.currentTarget as SVGSVGElement
    el.focus({ preventScroll: true })
    el.setPointerCapture(e.pointerId)
    const from = this.point(e)
    this.pointers.set(e.pointerId, from)
    if (this.pointers.size > 1) {
      this.drag = this.preview = this.tap = null
      this.requestUpdate()
      return
    }
    const touch = e.pointerType !== 'mouse'
    const note = this.locked || from.x < 0 || from.y < 0 ? undefined : this.hits(from, touch)[0]
    const action = this.action(from, note, touch)
    this.drag = {
      from,
      action,
      moved: false,
      cycle: note?.id === this.selected,
      left: this.left,
      top: this.top,
      steps: this.steps,
      rows: this.rows,
      ...(note && { note }),
    }
    if (note) this.select(note)
  }
  private navigate(anchor: Point, point: Point, xZoom: number, yZoom: number) {
    const at = this.left + anchor.x / this.step
    const key = this.top + anchor.y / this.row
    this.steps = limit(this.steps / xZoom, Math.min(1, this.span), this.span)
    this.rows = limit(this.rows / yZoom, 3, 128)
    this.left = limit(at - point.x / this.step, 0, this.span - this.steps)
    this.top = limit(key - point.y / this.row, 0, 128 - this.rows)
    this.fitted = false
    this.pauseFollow()
    this.requestUpdate()
  }
  private wheel(e: WheelEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (this.pointers.size) return
    const p = this.point(e)
    const unit = e.deltaMode === 1 ? this.row : e.deltaMode === 2 ? this.h : 1
    const dy = e.deltaY * unit
    const zoom = Math.exp(limit(-dy / 360, -1, 1))
    if (e.altKey) this.navigate(p, p, 1, zoom)
    else if (e.ctrlKey || e.metaKey || p.y < 0) this.navigate(p, p, zoom, 1)
    else
      this.navigate(p, { x: p.x - (e.shiftKey ? dy : e.deltaX * unit), y: p.y - (e.shiftKey ? 0 : dy) }, 1, 1)
  }
  private move(e: PointerEvent) {
    const p = this.point(e)
    const before = this.pointers.get(e.pointerId)
    if (!before) {
      if (e.pointerType !== 'mouse') return
      const note = this.locked ? undefined : this.hits(p, false)[0]
      const mode = this.action(p, note, false)
      ;(e.currentTarget as SVGSVGElement).style.cursor = {
        move: 'move',
        start: 'ew-resize',
        end: 'ew-resize',
        velocity: 'ns-resize',
        pitch: 'ns-resize',
        time: 'ew-resize',
        pan: this.locked ? 'grab' : 'crosshair',
      }[mode]
      return
    }
    this.pointers.set(e.pointerId, p)
    if (this.pointers.size === 2) {
      const other = [...this.pointers.values()].find(q => q !== p)
      if (!other) return
      const scale = Math.max(1, distance(p, other)) / Math.max(1, distance(before, other))
      this.navigate(midpoint(before, other), midpoint(p, other), scale, scale)
      return
    }
    const d = this.drag
    if (!d || (!d.moved && distance(d.from, p) < (e.pointerType === 'mouse' ? 3 : 6))) return
    if (!d.moved && d.note) this.pauseFollow()
    d.moved = true
    const dx = p.x - d.from.x
    const dy = p.y - d.from.y
    const n = d.note
    if (!n) {
      this.steps = d.steps
      this.rows = d.rows
      this.left = d.left
      this.top = d.top
      this.navigate(
        d.from,
        { x: d.action === 'pitch' ? d.from.x : p.x, y: d.action === 'time' ? d.from.y : p.y },
        d.action === 'time' ? Math.exp(-dy / 120) : 1,
        d.action === 'pitch' ? Math.exp(dx / 100) : 1,
      )
      return
    }
    if (this.locked) return
    const delta = snapDelta(dx / this.step, this.snap)
    const start = limit(n.at + delta, 0, n.at + n.length - Math.min(n.length, 1 / 96))
    const patch =
      d.action === 'velocity'
        ? { velocity: Math.round(n.velocity - (dy * 127) / (this.lane - 16)) }
        : d.action === 'start'
          ? { at: start, length: n.length + (n.at - start) }
          : d.action === 'end'
            ? { length: n.length + delta }
            : { at: n.at + delta, note: n.note - Math.round(dy / this.row) }
    this.preview = changeNote(this.notes, n.id, patch, this.span)
    this.requestUpdate()
  }
  private up(e: PointerEvent) {
    if (!this.pointers.has(e.pointerId)) return
    if (this.drag && distance(this.point(e), this.pointers.get(e.pointerId) ?? this.drag.from) > 0)
      this.move(e)
    this.pointers.delete(e.pointerId)
    const d = this.drag
    const preview = this.preview
    this.preview = this.drag = null
    this.requestUpdate()
    if (!d) return
    if (d.moved) {
      this.tap = null
      if (preview && d.note) this.commit(preview, d.note.id)
      return
    }
    const p = d.from
    const twice = this.tap && e.timeStamp - this.tap.time < 400 && distance(this.tap.point, p) < 15
    this.tap = twice ? null : { point: p, time: e.timeStamp }
    if (p.y < 0 || p.x < 0) {
      if (twice) this.fit()
    } else if (d.note) {
      this.tap = null
      if (d.cycle) {
        const hits = this.hits(p, e.pointerType !== 'mouse')
        if (hits[1]) this.select(hits[1])
      }
    } else if (!this.locked && p.y < this.h) {
      this.cursor = this.at(p)
      this.select(null)
      if (twice) this.insert()
    }
  }
  private cancel() {
    this.pointers.clear()
    this.tap = this.preview = this.drag = null
    this.requestUpdate()
  }

  private reveal(n: { at: number; note: number }) {
    if (n.at < this.left || n.at >= this.left + this.steps)
      this.left = limit(n.at - this.steps / 2, 0, this.span - this.steps)
    if (this.y(n.note) < 0 || this.y(n.note) + this.row > this.h)
      this.top = limit(127 - n.note - Math.floor(this.rows / 2), 0, 128 - this.rows)
    this.requestUpdate()
  }
  private keyDown(e: KeyboardEvent) {
    const key = e.key
    const modifier = e.ctrlKey || e.metaKey
    if (e.isComposing || e.altKey) return
    if (
      modifier
        ? !['z', 'y'].includes(key.toLowerCase())
        : ![
            'Escape',
            'Enter',
            'Delete',
            'Backspace',
            'Home',
            'End',
            '[',
            ']',
            'PageUp',
            'PageDown',
            'ArrowLeft',
            'ArrowRight',
            'ArrowUp',
            'ArrowDown',
            '+',
            '=',
            '-',
          ].includes(key)
    )
      return
    e.preventDefault()
    e.stopPropagation()
    if (key === 'Escape') {
      if (!this.drag) this.select(null)
      this.cancel()
      return
    }
    if (this.pointers.size) return
    if (key === 'PageUp' || key === 'PageDown') {
      this.navigate({ x: 0, y: 0 }, { x: 0, y: (key === 'PageUp' ? 1 : -1) * this.row * 12 }, 1, 1)
      return
    }
    if (key === '+' || key === '=' || key === '-') {
      const center = { x: this.w / 2, y: this.h / 2 }
      this.navigate(center, center, key === '-' ? 0.5 : 2, 1)
      return
    }
    if (this.locked) return
    if (modifier) {
      this.send(e.shiftKey || key.toLowerCase() === 'y' ? 'redo' : 'undo')
      return
    }
    const note = this.notes.find(n => n.id === this.selected)
    if (key === 'Enter') {
      this.insert()
    } else if (key === 'Delete' || key === 'Backspace') {
      if (note) this.commit(removeNote(this.notes, note.id), null)
    } else if (['[', ']', 'Home', 'End'].includes(key)) {
      const visible = this.notes.filter(n => n.at < this.span)
      const count = visible.length
      if (!count) return
      const i = visible.findIndex(n => n.id === this.selected)
      const index =
        key === 'Home'
          ? 0
          : key === 'End'
            ? count - 1
            : key === '['
              ? i <= 0
                ? count - 1
                : i - 1
              : (i + 1) % count
      this.pauseFollow()
      this.select(visible[index] ?? null)
      this.reveal(this.cursor)
    } else {
      const dt = (key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0) * (this.snap || 1 / 16)
      const dp = key === 'ArrowUp' ? 1 : key === 'ArrowDown' ? -1 : 0
      this.pauseFollow()
      if (note) {
        const patch = e.shiftKey
          ? dt
            ? { length: note.length + dt }
            : { velocity: note.velocity + dp }
          : { at: note.at + dt, note: note.note + dp }
        this.commit(changeNote(this.notes, note.id, patch, this.span), note.id)
      } else {
        this.cursor = {
          at: limit(this.cursor.at + dt, 0, this.span - 1),
          note: limit(this.cursor.note + dp, 0, 127),
        }
      }
      this.reveal(this.cursor)
    }
  }

  private keyboard(active: number | undefined) {
    const first = Math.floor(this.top)
    const count = Math.min(128, Math.ceil(this.top + this.rows)) - first
    return Array.from({ length: count }, (_, index) => {
      const n = 127 - first - index
      const y = this.y(n)
      const black = [1, 3, 6, 8, 10].includes(n % 12)
      const c = n % 12 === 0
      const highlight = active === n
      const key = highlight ? '#ffd18a' : black ? '#263039' : c ? '#c0cdd0' : '#a6b1b7'
      return svg`<g transform="translate(0,${y})" class="ticks">
        <rect width=${this.keys} height=${this.row} fill="#9aa8af"/>
        <rect data-key=${n} width=${black ? this.keys * 0.68 : this.keys - 1} height=${Math.max(1, this.row - 1)}
          fill=${key} rx=${black ? 2 : 0}/>
        <rect x=${this.keys} width=${this.w} height=${this.row}
          fill=${highlight ? '#393633' : black ? '#171e24' : '#222a31'}/>
        <path d="M${this.keys} ${this.row}h${this.w}" stroke=${c ? '#51606a' : '#131a20'}/>
        ${c ? svg`<text class="label" x=${this.keys - 8} y=${this.row / 2 + 4} text-anchor="end" fill="#182329">${pitch(n)}</text>` : null}
      </g>`
    })
  }
  private beats() {
    const first = Math.floor(this.left)
    const last = Math.min(this.span, Math.ceil(this.left + this.steps))
    const stride = this.step >= 7 ? 1 : this.step >= 2 ? 4 : 16
    // When zoomed far out, thin the guides and labels independently of edit resolution.
    return Array.from({ length: last - first + 1 }, (_, i) => {
      const t = first + i
      if (t % stride) return null
      const bar = t % 16 === 0
      const pulse = t % 4 === 0
      const show = bar ? this.step * 16 >= 33 || t % 32 === 0 : pulse && this.step * 4 >= 34
      const x = Math.round(this.x(t))
      const tick = pulse ? 8 : 4
      return svg`<g transform="translate(${x},0)" class="ticks">
        <path d="M0 ${this.ruler - tick}V${this.height}"
          stroke=${bar ? '#82969d' : pulse ? '#586772' : this.snap <= 1 || t % this.snap === 0 ? '#36424c' : '#2a343c'}/>
        ${show ? svg`<text x="5" y=${this.ruler - 10} fill=${bar ? '#e8f2f3' : '#b5c7d0'} class="label">${beat(t)}</text>` : null}
      </g>`
    })
  }
  private block(n: RollNote) {
    const y = this.y(n.note)
    const width = Math.max(3, n.length * this.step - 1)
    const height = Math.max(2, this.row - 2)
    const selected = n.id === this.selected
    const fill = selected ? '#ffc174' : '#59dcca'
    const cap = selected ? '#fff3c9' : '#b6fff0'
    return svg`<g data-id=${n.id} data-note=${n.note} transform="translate(${this.x(n.at)},${y + 1})">
      <title>${describe(n)}</title>
      <rect width=${width} height=${height} rx="2" fill=${fill} stroke=${selected ? '#fff2c4' : '#0d1c20'}
        fill-opacity=${selected ? 1 : 0.67 + n.velocity / 390}/>
      <rect x="1" y=".5" width=${Math.max(1, width - 2)} height=${Math.min(2, height / 3)} rx="1" fill=${cap}/>
      ${width >= 36 && height >= 14 ? svg`<text x="5" y=${height / 2 + 4} class="label" fill="#0d2b30">${pitch(n.note)}</text>` : null}
      ${selected && width >= 15 && height > 8 ? svg`<path d="M3 4v${height - 7}M${width - 3} 4v${height - 7}" stroke="#764c23"/>` : null}
    </g>`
  }
  private velocity(n: RollNote) {
    const x = this.x(n.at) + 1
    const y = this.stem(n)
    const active = n.id === this.selected
    const color = active ? '#ffc174' : '#6ddfcf'
    return svg`<g data-stem=${n.id}>
      <path d="M${x} ${this.h + this.lane - 5}V${y}" stroke=${color} stroke-width=${active ? 3 : 2}/>
      <circle cx=${x} cy=${y} r=${active ? 4.5 : 3.5} fill=${color} stroke="#102226"/>
    </g>`
  }
  private layer(notes: RollNote[], selected: RollNote | undefined) {
    const visible = notes.filter(
      n => n.at < this.left + this.steps && n.at + n.length > this.left && n !== selected,
    )
    if (selected) visible.push(selected)
    const at = this.snap ? Math.floor(this.cursor.at / this.snap) * this.snap : this.cursor.at
    return svg`
      <rect width="100%" height="100%" fill="#11191f"/>
      <rect width="100%" height=${this.ruler} fill="#202a32"/>
      <svg y=${this.ruler} width=${this.width} height=${this.h} overflow="hidden">
        ${this.keyboard(selected?.note)}
      </svg>
      <svg x=${this.keys} width=${this.w} height=${this.height} overflow="hidden">${this.beats()}</svg>
      <path d="M0 ${this.ruler}h${this.width}M0 ${this.ruler + this.h}h${this.width}M${this.keys} 0v${this.height}" stroke="#52626c"/>
      <text x=${this.keys / 2} y=${this.ruler / 2 + 4} text-anchor="middle" class="label" fill="#95b5ba">4/4</text>
      <text x=${this.keys / 2} y=${this.height - this.lane / 2 + 4} text-anchor="middle" class="label" fill="#a2b9c0">VEL</text>
      <svg x=${this.keys} y=${this.ruler} width=${this.w} height=${this.h} overflow="hidden">
        ${
          !selected && !this.locked
            ? svg`<rect class="cursor" x=${this.x(at) + 1} y=${this.y(this.cursor.note) + 1}
          width=${Math.max(1, this.step - 2)} height=${Math.max(1, this.row - 2)} fill="#92e9dc18" stroke="#8acec7"/>`
            : null
        }
        ${visible.filter(n => this.y(n.note) + this.row > 0 && this.y(n.note) < this.h).map(n => this.block(n))}
      </svg>
      <svg x=${this.keys} y=${this.ruler} width=${this.w} height=${this.h + this.lane} overflow="hidden">
        ${visible.map(n => this.velocity(n))}
      </svg>`
  }
  protected override render() {
    const notes = this.preview ?? this.notes
    const selected = notes.find(n => n.id === this.selected)
    const x = this.x(this.position)
    return html`<svg class="surface" role="application" tabindex="0" aria-label="Piano roll, MIDI channel ${this.channel}"
      aria-readonly=${this.locked} viewBox="0 0 ${this.width} ${this.height}" preserveAspectRatio="none"
      @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.up}
      @pointercancel=${this.cancel} @lostpointercapture=${this.lost} @keydown=${this.keyDown} @wheel=${this.wheel}>
      ${guard(
        [
          this.width,
          this.height,
          this.left,
          this.top,
          this.steps,
          this.rows,
          notes,
          this.selected,
          this.cursor,
          this.snap,
          this.locked,
        ],
        () => this.layer(notes, selected),
      )}
      ${
        this.position >= 0 && x >= 0 && x <= this.w
          ? svg`<g id="playhead" transform="translate(${this.keys + x},0)" pointer-events="none">
        <path d="M0 0V${this.height}" stroke="#08151c" stroke-width="4" opacity=".5"/>
        <path d="M0 0V${this.height}" stroke="#fffdf2" stroke-width="1.5"/>
        <path d="M-5 0H5V6L0 12L-5 6Z" fill="#fffdf2"/>
      </g>`
          : null
      }
    </svg>
    <span class="sr" role="status">${
      selected
        ? describe(selected)
        : this.locked
          ? ''
          : `${pitch(this.cursor.note)}, step ${+(this.cursor.at + 1).toFixed(3)}`
    }</span>`
  }
  private lost(e: PointerEvent) {
    if (this.pointers.has(e.pointerId)) this.cancel()
  }
}
customElements.define('roll-grid', RollGrid)
