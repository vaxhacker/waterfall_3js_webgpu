import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { emit } from '@waterfallsim/studio/ui/events'
import { PressDrag } from '@waterfallsim/studio/ui/press-drag'
import { tabIndexFor } from '@waterfallsim/studio/ui/tab-keys'
import type { TabEdge, TabItem, TabRequest } from '@waterfallsim/studio/ui/tab-group'
import styles from './styles/movable-tabs.css'

/** Controlled tabs with one slotted panel. Keep the item data in the owner.
 * Drag a tab to reorder it or use Shift with the navigation keys. The dock
 * button takes a click, a key or a vertical drag across the panel.
 *
 * Set add-label and closable for per-tab controls. The tools slot stays in
 * view next to the dock button. The owner always supplies at least one page.
 *
 * @fires tabs-request the operation for the owner to apply
 */
export class MovableTabs extends LitElement {
  static override styles = styles
  static override properties = {
    tabs: { attribute: false }, selected: {}, label: {}, addLabel: { attribute: 'add-label' },
    edge: { reflect: true }, closable: { type: Boolean }, full: { type: Boolean }, target: { state: true },
  }
  declare tabs: readonly TabItem[]
  declare selected: string
  declare label: string
  declare addLabel: string
  declare edge: TabEdge
  declare closable: boolean
  declare full: boolean
  private declare target: TabRequest | undefined
  private readonly drag = new PressDrag()
  private dragged = false

  constructor() {
    super()
    this.tabs = []
    this.selected = ''
    this.label = 'Tabs'
    this.addLabel = ''
    this.closable = false
    this.edge = 'top'
    this.full = false
  }

  private request(change: TabRequest) {
    emit(this, 'tabs-request', change)
  }
  private get buttons() {
    return [...this.renderRoot.querySelectorAll<HTMLButtonElement>('[role=tab]')]
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector<HTMLButtonElement>('[aria-selected=true]')?.focus(options)
  }
  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('selected') || changed.has('tabs')) {
      const tab = this.renderRoot.querySelector<HTMLElement>('.item.active')
      const list = tab?.parentElement
      if (!list || !tab) return
      const start = tab.offsetLeft, end = start + tab.offsetWidth
      if (start < list.scrollLeft) list.scrollLeft = start
      else if (end > list.scrollLeft + list.clientWidth) list.scrollLeft = end - list.clientWidth
    }
  }

  private readonly keys = (event: KeyboardEvent) => {
    if (this.drag.escape(event) || event.isComposing) return
    const at = this.buttons.indexOf(event.target as HTMLButtonElement)
    if (at < 0 || event.ctrlKey || event.metaKey || event.altKey) return
    const index = tabIndexFor(event, at, this.tabs.length)
    if (index !== undefined) {
      const item = this.tabs[event.shiftKey ? at : index]
      if (!item) return
      if (event.shiftKey) this.request({ action: 'move', id: item.id, to: index })
      else this.request({ action: 'select', id: item.id })
    } else if (event.key === 'Delete' && this.closable && this.tabs.length > 1) {
      const item = this.tabs[at]
      if (item) this.request({ action: 'close', id: item.id })
    } else return
    event.preventDefault()
    event.stopPropagation()
    // The owner applies the request synchronously. Wait for the reordered DOM.
    void this.refocus()
  }
  private async refocus() {
    await Promise.resolve()
    await this.updateComplete
    if (this.isConnected) this.focus({ preventScroll: true })
  }
  private start(event: PointerEvent, id?: string) {
    if (this.drag.active || !event.isPrimary || event.button !== 0) return
    this.dragged = false
    this.drag.start(event, {
      begin: () => { this.dragged = true },
      move: (_, __, pointer) => {
        const box = this.getBoundingClientRect()
        const below = pointer.clientY >= box.top + box.height / 2
        if (below === (this.edge === 'top')) {
          this.target = { action: 'dock', edge: below ? 'bottom' : 'top' }
          return
        }
        if (!id) { this.target = undefined; return }
        const list = this.renderRoot.querySelector('nav')
        if (!list) return
        const track = list.getBoundingClientRect()
        if (pointer.clientX < track.left + 12) list.scrollLeft -= 14
        if (pointer.clientX > track.right - 12) list.scrollLeft += 14
        const from = this.tabs.findIndex(tab => tab.id === id)
        let to = from
        for (const [i, button] of this.buttons.entries()) {
          const { left, width } = (button.parentElement ?? button).getBoundingClientRect()
          if (i < from && pointer.clientX < left + width / 2) { to = i; break }
          if (i > from && pointer.clientX > left + width / 2) to = i
        }
        this.target = from === to ? undefined : { action: 'move', id, to }
      },
      undo: () => { this.target = undefined },
      end: () => {
        const change = this.target
        this.target = undefined
        if (change) this.request(change)
      },
    })
  }
  override disconnectedCallback() {
    this.target = undefined
    this.drag.drop()
    super.disconnectedCallback()
  }
  private close(id: string) {
    this.request({ action: 'close', id })
    // The focused button leaves the DOM, even for a background tab.
    void this.refocus()
  }
  private activate(event: MouseEvent, change: TabRequest) {
    if (!event.detail || !this.dragged) this.request(change)
  }
  protected override render() {
    const { edge, tabs, selected, target } = this
    const index = tabs.findIndex(tab => tab.id === selected)
    const other = edge === 'top' ? 'bottom' : 'top'
    const dock = `Move tabs to ${other}`
    const canClose = this.closable && tabs.length > 1
    const keys = 'Drag to reorder or hold Shift with the arrow keys.'
    const moving = target?.action === 'move' ? tabs.findIndex(tab => tab.id === target.id) : -1
    return html`<div part="bar" class="bar" @pointermove=${this.drag.move} @pointerup=${this.drag.end}
      @pointercancel=${this.drag.cancel} @lostpointercapture=${this.drag.cancel}
      @keydown=${focusedKey(this.keys)}>
      <button type="button" class="dock" aria-label=${dock} title=${dock}
        @pointerdown=${(e: PointerEvent) => this.start(e)}
        @click=${(e: MouseEvent) => this.activate(e, { action: 'dock', edge: other })}>
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3h14M4 10l6 6 6-6M10 6v10"/></svg>
      </button>
      <nav role="tablist" aria-label=${this.label}>
        ${repeat(tabs, tab => tab.id, ({ id, label, shortLabel }, at) => {
          const active = id === selected
          const add = `${this.addLabel} after ${label}`
          const close = `Close ${label}`
          return html`<div class=${active ? 'item active' : 'item'} role="presentation"
            data-drop=${target?.action === 'move' && at === target.to ? (moving > at ? 'before' : 'after') : nothing}>
            <button type="button" part="tab" id=${`tab-${at}`} role="tab" aria-controls="view"
              aria-label=${label} aria-selected=${active} tabindex=${active ? 0 : -1}
              aria-description=${canClose ? `${keys} Delete closes this tab.` : keys}
              @pointerdown=${(e: PointerEvent) => this.start(e, id)}
              @click=${(e: MouseEvent) => this.activate(e, { action: 'select', id, activate: true })}>
              <span>${label}</span><span class="short">${shortLabel ?? label}</span>
            </button>
            ${this.addLabel ? html`<button type="button" class="add" part="add" aria-label=${add} title=${add}
              tabindex=${active ? 0 : -1} ?disabled=${this.full} @click=${() => this.request({ action: 'add', id })}>+</button>` : nothing}
            ${this.closable ? html`<button type="button" class="close" part="close" aria-label=${close} title=${close}
              tabindex=${active ? 0 : -1} ?disabled=${!canClose} @click=${() => this.close(id)}>−</button>` : nothing}
          </div>`
        })}
      </nav>
      <slot name="tools"></slot>
    </div>
    <div id="view" part="panel" role="tabpanel" aria-labelledby=${index < 0 ? nothing : `tab-${index}`}><slot></slot></div>
    ${target?.action === 'dock' ? html`<div class=${`drop ${target.edge}`}></div>` : nothing}`
  }
}
customElements.define('movable-tabs', MovableTabs)
