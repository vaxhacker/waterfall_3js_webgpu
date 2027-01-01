import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { tabIndexFor } from '@waterfallsim/studio/ui/tab-keys'
import { html, LitElement, type PropertyValues } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import styles from './styles/divider-notebook.css'

export interface Divider {
  readonly id: string
  readonly name: string
  /** A short note on the tab, and how to say it. */
  readonly note: string
  readonly spoken: string
  /** The color of the tab as a hue. Leave it out for plain paper. */
  readonly hue?: number
}

/** A spiral-bound page with colored divider tabs down its right side, or
 * along its top where there is no room. The content is slotted and stays the
 * same element for every tab.
 *
 * @fires change-divider the tab's id
 */
export class DividerNotebook extends LitElement {
  static override properties = { label: {}, dividers: { attribute: false }, selected: {} }
  static override styles = [...foundation, styles]
  declare label: string
  declare dividers: readonly Divider[]
  declare selected: string

  constructor() {
    super()
    this.label = 'Sections'
    this.dividers = []
    this.selected = ''
  }
  private readonly keys = (event: KeyboardEvent) => {
    const at = this.dividers.findIndex(({ id }) => id === this.selected)
    const index = tabIndexFor(event, at, this.dividers.length, 1)
    if (index === undefined) return
    const next = this.dividers[index]!
    event.preventDefault()
    event.stopPropagation()
    emit(this, 'change-divider', next.id)
    this.renderRoot.querySelector<HTMLElement>(`[data-id="${CSS.escape(next.id)}"]`)?.focus()
  }
  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('selected')) this.renderRoot.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  protected override render() {
    return html`<div class="book">
      <div class="page" id="page" role="tabpanel" aria-label=${this.dividers.find(({ id }) => id === this.selected)?.name ?? this.label}><slot></slot></div>
      <div class="tabs" role="tablist" aria-label=${this.label} @keydown=${inputDispatcher.focused(this.keys)}>${this.dividers.map(({ id, name, note, spoken, hue }) => html`
        <button type="button" role="tab" data-id=${id} aria-controls="page" aria-selected=${id === this.selected} tabindex=${id === this.selected ? 0 : -1}
          aria-label=${`${name}, ${spoken}`} style=${hue === undefined ? '' : `--tab:hsl(${hue} 58% 80%)`} @click=${() => emit(this, 'change-divider', id)}>
          <span>${name}</span><small>${note}</small></button>`)}</div></div>`
  }
}
customElements.define('divider-notebook', DividerNotebook)
