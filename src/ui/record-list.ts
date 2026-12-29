import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, type PropertyValues, type TemplateResult } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import styles from './styles/record-list.css'

export interface ListRecord {
  readonly id: string
  readonly name: string
  readonly badge?: TemplateResult
  readonly action?: TemplateResult
  /** A small picture before the name. */
  readonly mark: TemplateResult
  /** What the picture and the dimming mean, in a word. */
  readonly state: string
  /** Short facts in columns after the name. */
  readonly facts: readonly string[]
  readonly dim?: boolean
}

/** A single-choice list in columns, moved through with the arrow keys, Home,
 * End, Page Up and Page Down.
 *
 * @fires select-record the record's id
 */
export class RecordList extends LitElement {
  static override properties = { label: {}, records: { attribute: false }, selected: {} }
  static override styles = [...foundation, styles]
  declare label: string
  declare records: readonly ListRecord[]
  declare selected: string

  constructor() {
    super()
    this.label = 'List'
    this.records = []
    this.selected = ''
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector<HTMLElement>('ul')?.focus(options)
  }
  private readonly keys = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const at = this.records.findIndex(({ id }) => id === this.selected)
    const last = this.records.length - 1
    const to = { ArrowDown: at + 1, ArrowUp: at - 1, PageDown: at + 10, PageUp: at - 10, Home: 0, End: last }[event.key]
    if (to === undefined) return
    event.preventDefault()
    event.stopPropagation()
    const record = this.records[Math.max(0, Math.min(last, to))]
    if (record && record.id !== this.selected) emit(this, 'select-record', record.id)
  }
  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('selected')) this.renderRoot.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
  }
  protected override render() {
    const { records, selected } = this
    const active = records.findIndex(({ id }) => id === selected)
    return html`<ul role="listbox" tabindex="0" aria-label=${this.label} aria-activedescendant=${active < 0 ? '' : `record-${active}`}
      @keydown=${inputDispatcher.focused(this.keys)}>${repeat(records, ({ id }) => id, ({ id, name, badge, action, mark, state, facts, dim }, i) => html`
      <li role="option" id=${`record-${i}`} data-id=${id} aria-selected=${id === selected} ?data-dim=${dim}
        aria-label=${[name, state, ...facts.filter(Boolean)].join(', ')} @click=${() => emit(this, 'select-record', id)}>
        <i>${mark}</i><span>${badge}${name}</span>${facts.map((fact) => html`<small>${fact}</small>`)}${action}</li>`)}</ul>`
  }
}
customElements.define('record-list', RecordList)
