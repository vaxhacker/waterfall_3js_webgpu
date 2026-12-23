import { html, LitElement, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit } from './events'
import { foundation } from './foundation'
import type { HistoryRow } from './history-rows'
import { icon } from './icons'
import { rowForKey } from './row-keys'
import { RowWindow } from './row-window'
import styles from './styles/step-list.css'

export const clockTime = (at: number) =>
  new Date(at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', second: '2-digit' })
/** The time, with the day if that was not today. */
export const stepTime = (at: number) => {
  const day = new Date(at)
  return (day.toDateString() === new Date().toDateString() ? '' : day.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ', ') + clockTime(at)
}

/** Steps from the newest down, joined by a line that shows where versions part.
 *
 * @fires select-row a row's id, clicked or moved to with the keys
 * @fires choose-row a row's id, clicked twice or opened with Enter. One click opens a folded row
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
  private readonly window = new RowWindow(this, 32)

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
    this.window.reach(this.rows.findIndex(({ id }) => id === this.selected))
  }
  private readonly keys = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const row = this.rows.find(({ id }) => id === this.selected)
    const next = rowForKey(event, this.rows, this.selected)
    if (next) emit(this, 'select-row', next.id)
    else if (row && (event.key === 'Enter' || event.key === ' ')) emit(this, 'choose-row', row.id)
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
        @click=${() => emit(this, fork ? 'choose-row' : 'select-row', id)} @dblclick=${() => !fork && emit(this, 'choose-row', id)}>
      <i aria-hidden="true">${lines}</i>
      ${fork ? html`<span class="turn">${icon('right', 13)}</span>` : nothing}
      <span class="words"><strong>${name}</strong> <small>${effect}</small></span>
      ${state ? html`<em>${state === 'now' ? 'Now' : 'Undone'}</em>` : nothing}
      <time datetime=${new Date(at).toISOString()}>${clockTime(at)}</time>
    </li>`
  }
  protected override render() {
    const active = this.rows.findIndex(({ id }) => id === this.selected)
    const { rows, from, before, after } = this.window.slice(this.rows)
    return html`<ul role="tree" tabindex="0" aria-label="Steps, newest first" aria-activedescendant=${active < 0 ? nothing : `row-${active}`}
      @keydown=${this.keys}><li role="none" style=${`height:${before}px`}></li>
      ${repeat(rows, ({ id }) => id, (row, i) => this.row(row, from + i))}<li role="none" style=${`height:${after}px`}></li></ul>`
  }
}
customElements.define('step-list', StepList)
