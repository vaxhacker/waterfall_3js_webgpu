import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit } from './events'
import { foundation } from './foundation'
import { GrowingList } from './growing-list'
import { rowForKey } from './row-keys'
import styles from './styles/row-table.css'

export interface TableRow {
  readonly id: string
}
export interface TableColumn<T extends TableRow = TableRow> {
  readonly id: string
  readonly name: string
  /** What the column sorts by, and shows unless there is a `cell`. */
  value(row: T): string | number
  cell?(row: T): unknown
  /** Sort from the largest or newest on the first click. */
  readonly down?: boolean
  /** Takes the room that the other columns leave. */
  readonly wide?: boolean
}

const order = new Intl.Collator('en', { numeric: true })
/** Rows that are equal in the column keep the order they came in. */
export function sortRows<T extends TableRow>(rows: readonly T[], { value }: TableColumn<T>, down: boolean) {
  const way = down ? -1 : 1
  return rows
    .map((row) => ({ row, key: value(row) }))
    .sort((a, b) => (typeof a.key === 'number' && typeof b.key === 'number' ? a.key - b.key : order.compare(String(a.key), String(b.key))) * way)
    .map(({ row }) => row)
}

/** Any list of records as a table: sorted by a click on a heading, one row
 * selected. It knows nothing about what the rows are. Style a cell from the
 * outside through its part, which is the id of its column. Its heading's part
 * has `head-` in front. `cell` and `head` are all of them. `--row-*` sets the colors.
 *
 * @fires select-row a row's id, clicked or moved to with the keys
 */
export class RowTable extends LitElement {
  static override properties: PropertyDeclarations = {
    rows: { attribute: false }, columns: { attribute: false }, selected: {}, label: {}, sort: {}, down: { type: Boolean },
  }
  static override styles = [...foundation, styles]
  declare rows: readonly TableRow[]
  declare columns: readonly TableColumn[]
  declare selected: string
  declare label: string
  /** The id of the column it is sorted by. */
  declare sort: string
  declare down: boolean
  private sorted: readonly TableRow[] = []
  private readonly growing = new GrowingList(this, 60)

  constructor() {
    super()
    this.rows = []
    this.columns = []
    this.selected = this.label = this.sort = ''
    this.down = false
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('rows') && !changed.has('columns') && !changed.has('sort') && !changed.has('down')) return
    const column = this.columns.find(({ id }) => id === this.sort)
    this.sorted = column ? sortRows(this.rows, column, this.down) : this.rows
  }
  protected override updated(changed: PropertyValues<this>) {
    // Also after a click. Whatever opens for the row can leave less room here.
    if (changed.has('selected')) this.renderRoot.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }
  private sortBy({ id, down = false }: TableColumn) {
    this.down = id === this.sort ? !this.down : down
    this.sort = id
  }
  private readonly keys = (event: KeyboardEvent) => {
    const next = rowForKey(event, this.sorted, this.selected)
    if (!next) return
    this.growing.reach(this.sorted.indexOf(next))
    emit(this, 'select-row', next.id)
    event.preventDefault()
    event.stopPropagation()
  }
  protected override render() {
    const { columns, selected } = this
    const rows = this.growing.visible(this.sorted)
    const active = rows.some(({ id }) => id === selected)
    return html`<table role="grid" aria-label=${this.label} aria-rowcount=${this.rows.length + 1}>
        <thead><tr>${columns.map((column) => html`<th scope="col" part=${`head head-${column.id}`} ?data-wide=${column.wide}
          aria-sort=${column.id === this.sort ? (this.down ? 'descending' : 'ascending') : nothing}>
          <button type="button" @click=${() => this.sortBy(column)}>${column.name}</button></th>`)}</tr></thead>
        <tbody tabindex="0" aria-label=${this.label} aria-activedescendant=${active ? `row-${selected}` : nothing} @keydown=${this.keys}>
          ${repeat(rows, ({ id }) => id, (row) => html`<tr id=${`row-${row.id}`} aria-selected=${row.id === selected}
            @click=${() => emit(this, 'select-row', row.id)}>
            ${columns.map((column) => html`<td part=${`cell ${column.id}`} ?data-wide=${column.wide}>${column.cell ? column.cell(row) : column.value(row)}</td>`)}</tr>`)}</tbody>
      </table>${this.growing.tail()}`
  }
}
customElements.define('row-table', RowTable)
