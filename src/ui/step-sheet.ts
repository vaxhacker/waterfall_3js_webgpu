import gridStyles from './styles/record-grid.css'
import { recordGrid } from '@waterfallsim/studio/ui/record-grid'
import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { rowForKey } from '@waterfallsim/studio/ui/row-keys'
import { RowWindow } from '@waterfallsim/studio/ui/row-window'
import { sortSheet, type SheetColumn, type SheetRow } from '@waterfallsim/studio/ui/sheet-rows'
import { stepTime } from '@waterfallsim/studio/ui/step-words'
import styles from './styles/step-sheet.css'

const labels: readonly (readonly [SheetColumn, string])[] = [
  ['step', '#'], ['time', 'Time'], ['name', 'Step'], ['before', 'Before'], ['after', 'After'], ['changes', 'Changes'], ['place', 'Window'],
  ['scene', 'Scene'], ['input', 'Input'], ['control', 'Control'], ['from', 'From'], ['state', 'State'],
]
const usual = labels.map(([id, name]) => ({ id, name }))

/** Steps as a spreadsheet: one line each, sorted by any column.
 *
 * @fires select-row a row's id, clicked or moved to with the keys
 * @fires choose-row a row's id, clicked twice or opened with Enter
 */
export class StepSheet extends LitElement {
  static override properties: PropertyDeclarations = {
    columns: { attribute: false },
    rows: { attribute: false }, selected: {}, column: { state: true }, down: { state: true },
  }
  static override styles = [...foundation, gridStyles, styles]
  declare rows: readonly SheetRow[]
  declare columns?: readonly { id: SheetColumn; name: string }[]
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
    const columns = this.columns ?? usual
    const active = this.sorted.findIndex(({ id }) => id === this.selected)
    const { rows, from, before, after } = this.window.slice(this.sorted)
    const room = (height: number) => html`<tr role="none" style=${`height:${height}px`}></tr>`
    return recordGrid({
      label: 'All steps', bodyLabel: 'Steps', count: this.rows.length,
      active: active >= from && active < from + rows.length ? 'line-' + active : undefined,
      columns, sorted: this.column, down: this.down, sort: column => this.sort(column.id), keys: this.keys,
    }, html`
          ${room(before)}${repeat(rows, ({ id }) => id, (row, i) => html`<tr id=${`line-${from + i}`} aria-rowindex=${from + i + 2} data-id=${row.id}
            data-state=${row.state || nothing} aria-selected=${row.id === this.selected} aria-current=${row.state === 'Now' ? 'step' : nothing}
            @click=${() => emit(this, 'select-row', row.id)} @dblclick=${() => emit(this, 'choose-row', row.id)}>
            ${columns.map(({ id: column }) => html`<td data-column=${column}>${this.cell(row, column)}</td>`)}</tr>`)}${room(after)}`)
  }
}
customElements.define('step-sheet', StepSheet)
