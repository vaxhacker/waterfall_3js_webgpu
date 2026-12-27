import { inputDispatcher } from '../controls/input-dispatcher'
import { html, nothing, type TemplateResult } from 'lit'

interface Column {
  id: string
  name: string
  wide?: boolean
}

interface Grid<C extends Column> {
  label: string
  bodyLabel?: string
  count: number
  active: string | undefined
  columns: readonly C[]
  sorted: string
  down: boolean
  sort(column: C): void
  keys(event: KeyboardEvent): void
}

/** The grid owns its focus target and column headings. Callers choose
 * which rows to mount and how to reveal a selection outside that range. */
export function recordGrid<C extends Column>(grid: Grid<C>, body: TemplateResult) {
  return html`<table role="grid" aria-label=${grid.label} aria-rowcount=${grid.count + 1}>
    <thead><tr>${grid.columns.map(column => html`<th scope="col" data-column=${column.id}
      part=${`head head-${column.id}`} ?data-wide=${column.wide}
      aria-sort=${column.id === grid.sorted ? (grid.down ? 'descending' : 'ascending') : nothing}>
      <button type="button" @click=${() => grid.sort(column)}>${column.name}</button></th>`)}</tr></thead>
    <tbody tabindex="0" aria-label=${grid.bodyLabel ?? grid.label}
      aria-activedescendant=${grid.active ?? nothing} @keydown=${inputDispatcher.focused(grid.keys)}>${body}</tbody>
  </table>`
}
