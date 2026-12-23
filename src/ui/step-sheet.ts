import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit } from './events'
import { foundation } from './foundation'
import { GrowingList } from './growing-list'
import { rowForKey } from './row-keys'
import { sortSheet, type SheetColumn, type SheetRow } from './sheet-rows'
import { clockTime } from './step-list'
import styles from './styles/step-sheet.css'

const columns: readonly (readonly [SheetColumn, string])[] = [
  ['step', '#'], ['time', 'Time'], ['name', 'Step'], ['before', 'Before'], ['after', 'After'], ['changes', 'Changes'], ['place', 'Window'],
  ['control', 'Control'], ['input', 'Input'], ['scene', 'Scene'], ['from', 'From'], ['state', 'State'],
]

/** Steps as a spreadsheet: one line each, sorted by any column.
 *
 * @fires select-row a row's id, clicked or moved to with the keys
 * @fires choose-row a row's id, clicked twice or opened with Enter
 */
export class StepSheet extends LitElement {
  static override properties: PropertyDeclarations = {
    rows: { attribute: false }, selected: {}, column: { state: true }, down: { state: true },
  }
  static override styles = [...foundation, styles]
  declare rows: readonly SheetRow[]
  declare selected: string
  declare private column: SheetColumn
  declare private down: boolean
  private sorted: readonly SheetRow[] = []
  private readonly growing = new GrowingList(this, 60)

  constructor() {
    super()
    this.rows = []
    this.selected = ''
    this.column = 'step'
    this.down = true
  }
  protected override willUpdate(changed: PropertyValues) {
    if (changed.has('rows') || changed.has('column') || changed.has('down')) this.sorted = sortSheet(this.rows, this.column, this.down)
    if (changed.has('selected')) this.growing.reach(this.sorted.findIndex(({ id }) => id === this.selected))
  }
  protected override updated(changed: PropertyValues) {
    if (changed.has('selected')) this.renderRoot.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  private sort(column: SheetColumn) {
    // The newest and the largest first, words from A.
    this.down = column === this.column ? !this.down : ['step', 'time', 'changes', 'from'].includes(column)
    this.column = column
  }
  private readonly keys = (event: KeyboardEvent) => {
    const next = rowForKey(event, this.sorted, this.selected)
    if (next) emit(this, 'select-row', next.id)
    else if ((event.key === 'Enter' || event.key === ' ') && this.sorted.some(({ id }) => id === this.selected)) emit(this, 'choose-row', this.selected)
    else return
    event.preventDefault()
    event.stopPropagation()
  }
  private cell(row: SheetRow, column: SheetColumn) {
    if (column === 'time') return html`<time datetime=${new Date(row.time).toISOString()}>${clockTime(row.time)}</time>`
    if (column === 'from') return row.step ? row.from || 'Start' : ''
    return row[column] || (column === 'step' ? '0' : '')
  }
  protected override render() {
    const active = this.sorted.findIndex(({ id }) => id === this.selected)
    return html`<table role="grid" aria-label="All steps" aria-rowcount=${this.rows.length + 1}>
        <thead><tr>${columns.map(([column, name]) => html`<th scope="col" data-column=${column}
          aria-sort=${column === this.column ? (this.down ? 'descending' : 'ascending') : nothing}>
          <button type="button" @click=${() => this.sort(column)}>${name}</button></th>`)}</tr></thead>
        <tbody tabindex="0" aria-label="Steps" aria-activedescendant=${active < 0 ? nothing : `line-${active}`} @keydown=${this.keys}>
          ${repeat(this.growing.visible(this.sorted), ({ id }) => id, (row, i) => html`<tr id=${`line-${i}`} data-id=${row.id}
            data-state=${row.state || nothing} aria-selected=${row.id === this.selected} 
            @click=${() => emit(this, 'select-row', row.id)} @dblclick=${() => emit(this, 'choose-row', row.id)}>
            ${columns.map(([column]) => html`<td data-column=${column}>${this.cell(row, column)}</td>`)}</tr>`)}</tbody>
      </table>${this.growing.tail()}`
  }
}
customElements.define('step-sheet', StepSheet)
