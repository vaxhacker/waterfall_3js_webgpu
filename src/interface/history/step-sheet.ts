import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit } from '../controls/events'
import { foundation } from '../controls/foundation'
import { rowForKey } from '../controls/row-keys'
import { RowWindow } from '../controls/row-window'
import { sortSheet, type SheetColumn, type SheetRow } from './sheet-rows'
import { stepTime } from './step-words'
import styles from './step-sheet.css'

const columns: readonly (readonly [SheetColumn, string])[] = [
  ['step', '#'], ['time', 'Time'], ['name', 'Step'], ['before', 'Before'], ['after', 'After'], ['changes', 'Changes'], ['place', 'Window'],
  ['scene', 'Scene'], ['input', 'Input'], ['control', 'Control'], ['from', 'From'], ['state', 'State'],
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
  private readonly window = new RowWindow(this, 32, 31)

  constructor() {
    super()
    this.rows = []
    this.selected = ''
    this.column = 'step'
    this.down = true
  }
  protected override willUpdate(changed: PropertyValues) {
    if (changed.has('rows') || changed.has('column') || changed.has('down')) this.sorted = sortSheet(this.rows, this.column, this.down)
    if (changed.has('selected')) this.window.reach(this.sorted.findIndex(({ id }) => id === this.selected))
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
    if (column === 'time') return html`<time datetime=${new Date(row.time).toISOString()}>${stepTime(row.time)}</time>`
    if (column === 'from') return row.step ? row.from || 'Start' : ''
    return row[column] || (column === 'step' ? '0' : '')
  }
  protected override render() {
    const active = this.sorted.findIndex(({ id }) => id === this.selected)
    const { rows, from, before, after } = this.window.slice(this.sorted)
    const room = (height: number) => html`<tr role="none" style=${`height:${height}px`}></tr>`
    return html`<table role="grid" aria-label="All steps" aria-rowcount=${this.rows.length + 1}>
        <thead><tr>${columns.map(([column, name]) => html`<th scope="col" data-column=${column}
          aria-sort=${column === this.column ? (this.down ? 'descending' : 'ascending') : nothing}>
          <button type="button" @click=${() => this.sort(column)}>${name}</button></th>`)}</tr></thead>
        <tbody tabindex="0" aria-label="Steps" aria-activedescendant=${active < 0 ? nothing : `line-${active}`} @keydown=${this.keys}>
          ${room(before)}${repeat(rows, ({ id }) => id, (row, i) => html`<tr id=${`line-${from + i}`} aria-rowindex=${from + i + 2} data-id=${row.id}
            data-state=${row.state || nothing} aria-selected=${row.id === this.selected} aria-current=${row.state === 'Now' ? 'step' : nothing}
            @click=${() => emit(this, 'select-row', row.id)} @dblclick=${() => emit(this, 'choose-row', row.id)}>
            ${columns.map(([column]) => html`<td data-column=${column}>${this.cell(row, column)}</td>`)}</tr>`)}${room(after)}</tbody>
      </table>`
  }
}
customElements.define('step-sheet', StepSheet)
