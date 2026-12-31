import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from './styles/focus.css'
import styles from './styles/heat-map.css'

export interface HeatCell {
  row: number
  column: number
}
const between = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value))

/** Many numbers at once, as colored cells: more than a table or a line chart can
 * show. Point at it or use the arrow keys to read a cell. A click or Enter
 * chooses it. The owner keeps the numbers and the choice.
 *
 * Without a `tint` a cell runs from `--heat-low` through `--heat-zero` to
 * `--heat-high`, and has its full color at `span` below or above 0.
 *
 * @fires choose the {@link HeatCell} that was clicked or entered
 */
export class HeatMap extends LitElement {
  static override styles = [focus, styles]
  static override properties = {
    label: {}, rows: { attribute: false }, columns: { attribute: false }, groups: { attribute: false }, value: { attribute: false },
    say: { attribute: false }, tint: { attribute: false }, chosen: { attribute: false }, span: { type: Number }, tall: { type: Number },
    wide: { type: Number }, heads: { type: Boolean }, probe: { state: true }, room: { state: true }, frame: { state: true },
  }
  declare label: string
  declare rows: readonly string[]
  declare columns: readonly string[]
  /** One name per column. Neighbors that share a name get a line under them. */
  declare groups: readonly string[]
  /** Null for a cell with nothing in it. */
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
  declare private probe?: HeatCell | undefined
  declare private room: number
  private watcher?: ResizeObserver
  /** Where the cells begin and how wide they are, from the last drawing. */
  declare private frame: { left: number; top: number; wide: number }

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
    this.frame = { left: 0, top: 0, wide: 0 }
  }
  override connectedCallback() {
    super.connectedCallback()
    this.watcher = new ResizeObserver(([entry]) => (this.room = Math.floor(entry!.contentRect.width)))
    this.watcher.observe(this)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.watcher?.disconnect()
  }
  private find(event: PointerEvent | MouseEvent): HeatCell | undefined {
    const area = (event.currentTarget as Element).getBoundingClientRect(), { left, top, wide } = this.frame
    const cell = { row: Math.floor((event.clientY - area.top - top) / this.tall), column: Math.floor((event.clientX - area.left - left) / wide) }
    return this.rows[cell.row] === undefined || this.columns[cell.column] === undefined ? undefined : cell
  }
  private readonly point = (event: PointerEvent) => (this.probe = this.find(event))
  private readonly choose = (event: MouseEvent) => {
    const cell = this.find(event)
    if (cell) emit(this, 'choose', cell)
  }
  private readonly key = (event: KeyboardEvent) => {
    const now = this.probe ?? this.chosen ?? { row: 0, column: 0 }
    if (event.key === 'Enter' || event.key === ' ') emit(this, 'choose', now)
    else {
      const [down, right] = ({ ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0], PageUp: [-10, 0], PageDown: [10, 0], Home: [0, -Infinity], End: [0, Infinity] } as Record<string, [number, number]>)[event.key] ?? []
      if (down === undefined || right === undefined) return
      this.probe = { row: between(now.row + down, 0, this.rows.length - 1), column: between(now.column + right, 0, this.columns.length - 1) }
    }
    event.preventDefault()
    event.stopPropagation()
  }
  private read({ row, column }: HeatCell) {
    const value = this.value(row, column)
    return { place: `${this.rows[row]} · ${this.columns[column]}`, text: value === null ? '–' : this.say(value) }
  }
  private around({ row, column }: HeatCell) {
    const { left, top, wide } = this.frame
    return `left:${left + column * wide - 2}px;top:${top + row * this.tall - 2}px;width:${wide + 3}px;height:${this.tall + 3}px`
  }
  protected override render() {
    const cell = this.probe ?? this.chosen
    const now = cell && this.rows[cell.row] !== undefined && this.columns[cell.column] !== undefined ? this.read(cell) : undefined
    return html`<div class="map"><canvas
        tabindex="0" role="slider" aria-label=${this.label} aria-valuemin="1" aria-valuemax=${this.rows.length * this.columns.length}
        aria-valuenow=${cell ? cell.row * this.columns.length + cell.column + 1 : 1} aria-valuetext=${now ? `${now.place}, ${now.text}` : nothing}
        @pointermove=${this.point} @pointerleave=${() => (this.probe = undefined)} @blur=${() => (this.probe = undefined)}
        @click=${this.choose} @keydown=${this.key}
      ></canvas>${[this.chosen, this.probe].map((cell) => cell && this.frame.wide ? html`<i style=${this.around(cell)}></i>` : nothing)}</div>
      <p>${now ? html`<span>${now.place}</span><b>${now.text}</b>` : html`<span>${this.label}</span>`}</p>`
  }
  protected override updated(changed: PropertyValues) {
    // Pointing at a cell only moves an outline. Thousands of cells stay as drawn.
    const drawn = new Set<PropertyKey>(['probe', 'chosen', 'frame', 'label', 'say'])
    if ([...changed.keys()].every((name) => drawn.has(name))) return
    const canvas = this.renderRoot.querySelector('canvas'), brush = canvas?.getContext('2d')
    if (!canvas || !brush || !this.room || !this.rows.length || !this.columns.length) return
    const { rows, columns, groups, tall } = this, style = getComputedStyle(this)
    const color = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback
    const ink = style.color, faint = color('--heat-line', '#8aa'), font = (size: number) => `${size}px ${style.fontFamily}`
    const small = Math.min(12, tall - 1)
    brush.font = font(small)
    const left = Math.ceil(Math.max(...rows.map((name) => brush.measureText(name).width))) + 8
    const top = this.heads ? 20 : 0, foot = groups.length ? 22 : 0
    const wide = Math.max(this.wide, Math.floor(((this.room - left) / columns.length) * 20) / 20)
    if (left !== this.frame.left || top !== this.frame.top || wide !== this.frame.wide) this.frame = { left, top, wide }
    const width = Math.ceil(left + wide * columns.length), height = top + tall * rows.length + foot, sharp = devicePixelRatio || 1
    // Setting a size also clears the canvas and its state.
    canvas.width = Math.round(width * sharp)
    canvas.height = Math.round(height * sharp)
    canvas.style.width = `${width}px`
    canvas.style.height = `${height}px`
    brush.scale(sharp, sharp)
    brush.textBaseline = 'middle'
    brush.font = font(small)
    brush.textAlign = 'right'
    brush.fillStyle = ink
    for (const [row, name] of rows.entries()) brush.fillText(name, left - 8, top + (row + 0.5) * tall)
    // One pixel of air between the cells, a part of one where they are very thin.
    const air = Math.min(1, wide / 6), low = color('--heat-low', '#c8463c'), high = color('--heat-high', '#2370cd'), zero = color('--heat-zero', '#dde3e4')
    const mix = (value: number) => `color-mix(in srgb, ${value < 0 ? low : high} ${Math.round(Math.min(1, Math.abs(value) / this.span) * 100)}%, ${zero})`
    for (const row of rows.keys()) for (const column of columns.keys()) {
      const value = this.value(row, column)
      if (value === null) continue
      brush.fillStyle = this.tint?.(value, { row, column }) ?? mix(value)
      brush.fillRect(left + column * wide, top + row * tall, wide - air, tall - 1)
    }
    brush.textAlign = 'left'
    brush.font = font(11)
    brush.fillStyle = ink
    if (this.heads) for (const [column, name] of columns.entries()) brush.fillText(name, left + column * wide, 9)
    for (let column = 0, from = 0; column < groups.length; column++) {
      if (groups[column] === groups[column + 1]) continue
      const x = left + from * wide, room = (column + 1 - from) * wide, y = top + rows.length * tall
      brush.fillStyle = faint
      brush.fillRect(x, y + 3, room - 2, 2)
      brush.fillStyle = ink
      if (brush.measureText(groups[column]!).width < room) brush.fillText(groups[column]!, x, y + 14)
      from = column + 1
    }
  }
}
customElements.define('heat-map', HeatMap)
