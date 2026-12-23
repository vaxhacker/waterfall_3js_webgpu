import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit } from './events'
import { foundation } from './foundation'
import { GrowingList } from './growing-list'
import type { HistoryRow } from './history-rows'
import { icon } from './icons'
import styles from './styles/step-list.css'

export const clockTime = (at: number, seconds = false) =>
  new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', ...(seconds && { second: '2-digit' }) })

/** Steps from the newest down, joined by a line that shows where versions part.
 *
 * @fires select-row a row's id, moved to with the keys
 * @fires choose-row a row's id, clicked or opened with Enter
 */
export class StepList extends LitElement {
  static override properties: PropertyDeclarations = {
    rows: { attribute: false }, selected: {}, loose: { type: Boolean, reflect: true },
  }
  static override styles = [...foundation, styles]
  declare rows: readonly HistoryRow[]
  declare selected: string
  /** Search results. They do not follow each other, so no line joins them. */
  declare loose: boolean
  private readonly growing = new GrowingList(this, 60)

  constructor() {
    super()
    this.rows = []
    this.selected = ''
    this.loose = false
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector<HTMLElement>('[role=tree]')?.focus(options)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('selected')) return
    this.growing.reach(this.rows.findIndex(({ id }) => id === this.selected))
  }
  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('selected')) this.renderRoot.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }
  private readonly keys = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const { rows } = this
    const at = rows.findIndex(({ id }) => id === this.selected)
    const row = rows[at]
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, PageDown: at + 10, PageUp: at - 10, Home: 0, End: rows.length - 1 }[event.key]
    if (to !== undefined) {
      const next = rows[Math.max(0, Math.min(rows.length - 1, to))]
      if (next && next !== row) emit(this, 'select-row', next.id)
    } else if (row && (event.key === 'Enter' || event.key === ' ')) emit(this, 'choose-row', row.id)
    else if (row?.fork && event.key === (row.fork === 'open' ? 'ArrowLeft' : 'ArrowRight')) emit(this, 'choose-row', row.id)
    else if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    event.stopPropagation()
  }
  private row(row: HistoryRow, i: number) {
    const { id, name, effect, at, level, state, fork } = row
    const lines = Array.from({ length: level + 1 }, (_, n) =>
      html`<b class=${n < level || fork ? '' : [row.tip ? 'tip' : '', row.joins && level ? 'joins' : '', id === '0' ? 'start' : ''].join(' ')}></b>`)
    return html`<li role="treeitem" id=${`row-${i}`} data-id=${id} aria-level=${level + 1} aria-selected=${id === this.selected}
        aria-expanded=${fork ? fork === 'open' : nothing} aria-current=${state === 'now' ? 'step' : nothing}
        data-state=${state ?? nothing} ?data-opens=${row.opens} ?data-fork=${!!fork}
        @click=${() => emit(this, 'choose-row', id)}>
      <i aria-hidden="true">${lines}</i>
      ${fork ? html`<span class="turn">${icon('right', 13)}</span>` : nothing}
      <span class="words"><strong>${name}</strong> <small>${effect}</small></span>
      ${state ? html`<em>${state === 'now' ? 'Now' : 'Undone'}</em>` : nothing}
      <time datetime=${new Date(at).toISOString()}>${clockTime(at)}</time>
    </li>`
  }
  protected override render() {
    const active = this.rows.findIndex(({ id }) => id === this.selected)
    return html`<ul role="tree" tabindex="0" aria-label="Steps, newest first" aria-activedescendant=${active < 0 ? nothing : `row-${active}`}
      @keydown=${this.keys}>${repeat(this.growing.visible(this.rows), ({ id }) => id, (row, i) => this.row(row, i))}</ul>${this.growing.tail()}`
  }
}
customElements.define('step-list', StepList)
