import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { emit } from '@waterfallsim/studio/ui/events'
import { Density } from '@waterfallsim/studio/ui/hardware/density'
import focus from '../../../packages/waterfall-core/src/ui/styles/focus.css'
import styles from './heat-map.css'

export interface HeatCell {
  row: number
  column: number
}
const between = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))
// Browsers draw nothing on a canvas that is too large. A phone allows 16.7 million pixels.
const most = 16e6
/** Rows and columns to move for a key. Home and End stay in the row. */
const moves: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  PageUp: [-10, 0],
  PageDown: [10, 0],
  Home: [0, -Infinity],
  End: [0, Infinity],
}

// It lives beside its two pages because the SDK exports only what an app uses. It
// knows nothing about them, so it can move to packages/waterfall-core/src/ui when an app needs one.
/** Many numbers at once, as colored cells: more than a table or a line chart can
 * show. Point at a cell, tap it or use the arrow keys to read it. A click or Enter
 * also chooses it. The owner keeps the numbers and the choice. Names stay in view
 * while wide maps slide sideways.
 *
 * Without a `tint` a cell runs from `--heat-low` through `--heat-zero` to
 * `--heat-high`, and has its full color at `span` below or above 0.
 *
 * @fires choose the {@link HeatCell} that was clicked or entered
 */
export class HeatMap extends LitElement {
  static override styles = [focus, styles]
  static override properties = {
    label: {},
    rows: { attribute: false },
    columns: { attribute: false },
    groups: { attribute: false },
    value: { attribute: false },
    say: { attribute: false },
    tint: { attribute: false },
    chosen: { attribute: false },
    span: { type: Number },
    tall: { type: Number },
    wide: { type: Number },
    heads: { type: Boolean },
    probe: { state: true },
    room: { state: true },
  }
  declare label: string
  declare rows: readonly string[]
  declare columns: readonly string[]
  /** One name per column. Neighbors that share a name get a line under them. */
  declare groups: readonly string[]
  /** Null for a cell with nothing in it. Give a new function when the numbers change. */
  declare value: (row: number, column: number) => number | null
  declare say: (value: number) => string
  /** A CSS color for a value. */
  declare tint?: (value: number, cell: HeatCell) => string
  /** The cell to outline, such as the one that plays. */
  declare chosen?: HeatCell | undefined
  declare span: number
  /** The height of a row and the least width of a column, in pixels. Columns
   * share the room that is left over. */
  declare tall: number
  declare wide: number
  /** Names above the columns, for a map with few of them. */
  declare heads: boolean
  /** The cell being read, by pointer or by key. */
  declare private probe?: HeatCell | undefined
  /** How wide all columns are together, as laid out. */
  declare private room: number
  private watcher?: ResizeObserver
  private readonly density = new Density(this)
  private drawnAt = 0

  constructor() {
    super()
    this.label = ''
    this.rows = this.columns = this.groups = []
    this.value = () => null
    this.say = String
    this.span = 12
    this.tall = 16
    this.wide = 6
    this.heads = false
    this.room = 0
  }
  override connectedCallback() {
    super.connectedCallback()
    this.watcher = new ResizeObserver(([entry]) => (this.room = entry!.contentRect.width))
    if (this.hasUpdated) this.watch()
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.watcher?.disconnect()
  }
  private watch() {
    this.watcher?.observe(this.renderRoot.querySelector('.cells')!)
  }
  /** Scrolls a cell into view, the chosen one unless told otherwise. */
  reveal(which: 'chosen' | 'probe' = 'chosen') {
    this.renderRoot.querySelector(`.${which}`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  /** The cell if the map still has it. */
  private held(cell: HeatCell | undefined) {
    return cell && this.rows[cell.row] !== undefined && this.columns[cell.column] !== undefined ? cell : undefined
  }
  private find(event: PointerEvent | MouseEvent) {
    const area = (event.currentTarget as Element).getBoundingClientRect()
    return this.held({
      row: Math.floor((event.clientY - area.top) / this.tall),
      column: Math.floor(((event.clientX - area.left) / area.width) * this.columns.length),
    })
  }
  private readonly point = (event: PointerEvent) => (this.probe = this.find(event))
  // A finger leaves with every tap, and the reading has to stay.
  private readonly leave = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && !this.renderRoot.querySelector('.map:focus')) this.probe = undefined
  }
  private readonly pick = (event: MouseEvent) => {
    const cell = this.find(event)
    if (!cell) return
    this.probe = cell
    emit(this, 'choose', cell)
  }
  // Keys need a place to start from, and a person has to see it.
  // A click also brings the focus, and then the pointer says which cell it is.
  private readonly enter = async (event: FocusEvent) => {
    if (!(event.currentTarget as Element).matches(':focus-visible')) return
    this.probe = this.held(this.probe) ?? this.held(this.chosen) ?? this.held({ row: 0, column: 0 })
    await this.updateComplete
    this.reveal('probe')
  }
  private readonly key = async (event: KeyboardEvent) => {
    const now = this.held(this.probe) ?? this.held(this.chosen) ?? this.held({ row: 0, column: 0 })
    const move = moves[event.key],
      enter = event.key === 'Enter' || event.key === ' '
    if (!now || (!move && !enter)) return
    event.preventDefault()
    event.stopPropagation()
    if (!move) return void emit(this, 'choose', now)
    // Ctrl with Home or End goes to the first or the last cell of all.
    const down = event.ctrlKey && !Number.isFinite(move[1]) ? move[1] : move[0]
    this.probe = {
      row: between(now.row + down, 0, this.rows.length - 1),
      column: between(now.column + move[1], 0, this.columns.length - 1),
    }
    await this.updateComplete
    this.reveal('probe')
  }
  private read({ row, column }: HeatCell) {
    const value = this.value(row, column)
    return { place: `${this.rows[row]} · ${this.columns[column]}`, text: value === null ? '–' : this.say(value) }
  }
  private around({ row, column }: HeatCell) {
    const share = 100 / this.columns.length
    return `left:calc(${column * share}% - 2px);top:${row * this.tall - 2}px;width:calc(${share}% + 3px);height:${this.tall + 3}px`
  }
  protected override render() {
    const { rows, columns, groups, tall } = this,
      chosen = this.held(this.chosen),
      probe = this.held(this.probe)
    const cell = probe ?? chosen,
      now = cell && this.read(cell),
      share = 100 / columns.length
    const ends = groups.flatMap((name, i) => (name === groups[i + 1] ? [] : [i + 1]))
    // For a screen reader this is a grid with the one cell that is being read.
    return html`<div class="map" tabindex="0" role="grid" aria-label=${this.label} aria-rowcount=${rows.length} aria-colcount=${columns.length}
        aria-activedescendant=${probe ? 'cell' : nothing} @focus=${this.enter} @blur=${() => (this.probe = undefined)} @keydown=${inputDispatcher.focused(this.key)}>
        <div class="names" aria-hidden="true" style=${`font-size:${Math.min(12, tall - 1)}px;line-height:${tall}px`}>${rows.map(name => html`<span>${name}</span>`)}</div>
        <div class="cells" style=${`min-width:${this.wide * columns.length}px`}>
          ${this.heads ? html`<div class="heads" aria-hidden="true">${columns.map(name => html`<span style=${`width:${share}%`}>${name}</span>`)}</div>` : nothing}
          <div class="field" style=${`height:${rows.length * tall}px`} @pointermove=${this.point} @pointerleave=${this.leave} @click=${this.pick}>
            <canvas aria-hidden="true"></canvas>
            ${chosen ? html`<i class="chosen" style=${this.around(chosen)}></i>` : nothing}
            ${probe && now ? html`<div role="row" aria-rowindex=${probe.row + 1}><i class="probe" id="cell" role="gridcell" aria-colindex=${probe.column + 1} aria-label=${`${now.place}, ${now.text}`} style=${this.around(probe)}></i></div>` : nothing}
          </div>
          ${
            ends.length
              ? html`<div class="groups" aria-hidden="true">${ends.map((end, i) => {
                  const count = end - (ends[i - 1] ?? 0)
                  // About 7.5 pixels a letter. A name that does not fit would run into the next one.
                  return html`<span style=${`width:${count * share}%`}>${groups[end - 1]!.length * 7.5 < count * (this.room / columns.length) ? groups[end - 1] : nothing}</span>`
                })}</div>`
              : nothing
          }
        </div>
      </div>
      <p class=${now ? 'reading' : ''}>${now ? html`<span>${now.place}</span><b>${now.text}</b>` : html`<span>${this.label}</span>`}</p>`
  }
  // A cell that the map no longer has must not come back with other data.
  protected override willUpdate(changed: PropertyValues) {
    if (changed.has('rows') || changed.has('columns')) this.probe = this.held(this.probe)
  }
  protected override firstUpdated() {
    this.watch()
  }
  protected override updated(changed: PropertyValues) {
    // Reading a cell only moves an outline. Thousands of cells stay as drawn.
    const still = new Set<PropertyKey>(['probe', 'chosen', 'label', 'say', 'groups', 'heads', 'wide'])
    if (this.density.now === this.drawnAt && [...changed.keys()].every(name => still.has(name))) return
    this.drawnAt = this.density.now
    this.draw()
  }
  private draw() {
    const canvas = this.renderRoot.querySelector('canvas')!,
      brush = canvas.getContext('2d')
    const { rows, columns, tall, room } = this,
      height = rows.length * tall
    const sharp = Math.min(this.density.now, Math.sqrt(most / Math.max(1, room * height)))
    // Setting a size also clears the canvas and its state.
    canvas.width = Math.floor(room * sharp)
    canvas.height = Math.floor(height * sharp)
    if (!brush || !canvas.width || !canvas.height || !columns.length) return
    brush.scale(canvas.width / room, canvas.height / height)
    const style = getComputedStyle(this),
      color = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback
    const low = color('--heat-low', '#c8463c'),
      high = color('--heat-high', '#2370cd'),
      zero = color('--heat-zero', '#dde3e4')
    const mix = (value: number) =>
      `color-mix(in srgb, ${value < 0 ? low : high} ${Math.round(Math.min(1, Math.abs(value) / this.span) * 100)}%, ${zero})`
    // One pixel of air between the cells, a part of one where they are very thin.
    const wide = room / columns.length,
      air = Math.min(1, wide / 6)
    for (const row of rows.keys())
      for (const column of columns.keys()) {
        const value = this.value(row, column)
        if (value === null) continue
        brush.fillStyle = this.tint?.(value, { row, column }) ?? mix(value)
        brush.fillRect(column * wide, row * tall, wide - air, tall - 1)
      }
  }
}
customElements.define('heat-map', HeatMap)
