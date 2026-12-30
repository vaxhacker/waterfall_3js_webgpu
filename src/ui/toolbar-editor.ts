import { html, LitElement, nothing, type TemplateResult } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import styles from './styles/toolbar-editor.css'

/** The owner supplies its own item IDs, catalog, shortcuts and commands.
 * All persistent edits go back to that owner. */
export interface ToolbarEditorModel<Id extends string> {
  bars: readonly string[]
  selected: number
  select(index: number): void
  commands: readonly { name: string; visible: boolean; toggle(): void }[]
  items: readonly Id[]
  pinned: readonly Id[]
  slots: readonly (Id | null)[] | undefined
  title(id: Id): string
  color(id: Id): string
  icon(id: Id, size: number): TemplateResult
  launch(id: Id): void
  first(id: Id): void
  toggle(id: Id, slot: number): void
  message: string
}

/** Keep search, focus and slot selection local to this popover. */
export class ToolbarEditor<Id extends string = string> extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { model: { attribute: false }, query: { state: true } }
  declare model: ToolbarEditorModel<Id> | undefined
  declare private query: string
  private shortcut = 0
  private readonly popup = createRef<HTMLDivElement>()

  constructor() {
    super()
    this.query = ''
  }

  async show(model: ToolbarEditorModel<Id>) {
    this.model = model
    this.query = ''
    this.shortcut = 0
    await this.updateComplete
    const popup = this.popup.value
    if (!popup?.isConnected) return
    popup.showPopover()
    popup.querySelector('select')?.focus({ preventScroll: true })
  }

  override disconnectedCallback() {
    super.disconnectedCallback()
    this.model = undefined
  }

  private close() { this.popup.value?.hidePopover() }

  private editor(model: ToolbarEditorModel<Id>) {
    const { title, color, icon: itemIcon, commands, pinned } = model
    const active = new Set(pinned)
    const query = this.query.trim().toLowerCase()
    const matches = query ? model.items.filter(id => title(id).toLowerCase().includes(query)) : model.items
    return html`<header><strong>Customize bar</strong>
      <button aria-label="Done" @click=${this.close}>${icon('close', 17)}</button>
    </header>
    <select aria-label="Toolbar to customize" @change=${(e: Event) => model.select((e.currentTarget as HTMLSelectElement).selectedIndex)}>
      ${model.bars.map((name, i) => html`<option ?selected=${i === model.selected}>${name}</option>`)}
    </select>
    ${model.slots ? html`<label>Replace a Start here shortcut
      <select aria-label="Shortcut to replace" @change=${(e: Event) => {
        this.shortcut = (e.currentTarget as HTMLSelectElement).selectedIndex
      }}>${model.slots.map((id, i) => html`<option ?selected=${i === this.shortcut}>
        ${i + 1} · ${id ? title(id) : 'Empty'}</option>`)}</select></label>` : nothing}
    ${commands.length ? html`<details><summary>Built-in buttons</summary>
      <div class="builtins">${commands.map(item => html`<button aria-pressed=${item.visible}
        @click=${() => item.toggle()}>
        ${icon(item.visible ? 'check' : 'plus', 14)}<span>${item.name}</span></button>`)}</div>
    </details>` : nothing}
    ${pinned.length ? html`<div class="pinned" aria-label="Pinned apps">
      ${pinned.map(id => html`<div style=${color(id)}>
        <button title=${title(id)} aria-label=${'Open ' + title(id)}
          @click=${() => { this.close(); model.launch(id) }}>
          ${itemIcon(id, 16)}<span>${title(id)}</span></button>
        ${pinned.length > 1 ? html`<button aria-label=${'Show ' + title(id) + ' first'} title="Move to first app slot"
          @click=${() => model.first(id)}>${icon('up', 14)}</button>` : nothing}
        <button aria-label=${'Unpin ' + title(id)} @click=${() => model.toggle(id, this.shortcut)}>${icon('close', 14)}</button>
      </div>`)}
    </div>` : nothing}
    <input type="search" aria-label="Find an app to pin" placeholder="Find an app to pin" .value=${this.query}
      @input=${(e: Event) => { this.query = (e.currentTarget as HTMLInputElement).value }}>
    <div class="pin-list">${matches.length ? matches.map(id => html`<button
      aria-label=${(active.has(id) ? 'Unpin ' : 'Pin ') + title(id)} aria-pressed=${active.has(id)}
      style=${color(id)} @click=${() => model.toggle(id, this.shortcut)}>
      ${itemIcon(id, 18)}<span>${title(id)}</span>${icon(active.has(id) ? 'check' : 'plus', 16)}</button>`)
      : html`<small>No matching apps</small>`}</div>
    <small role="status">${model.message || 'Drag shortcuts between bars or onto another button to swap.'}</small>`
  }

  protected override render() {
    return html`<div class="glass bar-editor" role="dialog" aria-label="Customize bar" popover="auto" ${ref(this.popup)}
      @toggle=${(e: ToggleEvent) => {
        if (e.newState === 'closed') {
          this.model = undefined
          emit(this, 'editor-close', undefined)
        }
      }}
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => e.stopPropagation())}>
      ${this.model ? this.editor(this.model) : nothing}
    </div>`
  }
}
customElements.define('toolbar-editor', ToolbarEditor)
