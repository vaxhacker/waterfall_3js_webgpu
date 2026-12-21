import { LitElement, html, nothing } from 'lit'
import { ifDefined } from 'lit/directives/if-defined.js'
import { type AppPreviewRenderer } from './app-preview'
import './app-preview'
import { appDirectory, appGlyph, findApps, type AppId } from './app-directory'
import type { ScopeReader } from '../gpu/color-scope'
import './kolors-mark'
import { emit } from './events'
import { foundation } from './foundation'
import { icon } from './icons'
import styles from './styles/instrument-menu.css'

/** The launcher owns navigation only. All sound state belongs to the deck. */
export class InstrumentMenu extends LitElement {
  static override properties = {
    open: { attribute: false },
    scope: { attribute: false },
    colorOpen: { type: Boolean },
    preview: { attribute: false },
    shown: { state: true },
    expanded: { type: Boolean, reflect: true },
    current: { state: true },
    query: { state: true },
  }
  static override styles = [...foundation, styles]
  declare scope?: ScopeReader
  declare colorOpen?: boolean
  declare open?: ReadonlySet<AppId>
  declare private expanded: boolean
  declare private current: number
  declare private query: string
  declare preview?: AppPreviewRenderer
  declare private shown: AppId | undefined
  private previewDelay = 0
  private readonly canPreview = matchMedia('(hover: hover) and (min-height: 411px)')
  private results = findApps()

  private peek(id?: AppId) {
    clearTimeout(this.previewDelay)
    if (!id || !this.preview || !this.expanded || !this.canPreview.matches) {
      this.shown = undefined
      return
    }
    if (this.shown !== id)
      this.previewDelay = window.setTimeout(() => {
        if (this.expanded && this.results.ids.includes(id)) this.shown = id
      }, 135)
  }

  constructor() {
    super()
    this.expanded = false
    this.current = -1
    this.query = ''
  }
  private get drawer() {
    return this.renderRoot.querySelector<HTMLElement>('#launcher')!
  }
  private get trigger() {
    return this.renderRoot.querySelector<HTMLButtonElement>('.trigger')!
  }
  override focus(options?: FocusOptions) {
    this.trigger.focus(options)
  }
  private listen(enabled: boolean) {
    const method = enabled ? 'addEventListener' : 'removeEventListener'
    window[method]('resize', this.place)
    window.visualViewport?.[method]('resize', this.place)
    window.visualViewport?.[method]('scroll', this.place)
  }
  override disconnectedCallback() {
    this.listen(false)
    this.peek()
    this.expanded = false
    super.disconnectedCallback()
  }
  private place = () => {
    const button = this.trigger.getBoundingClientRect()
    if (!button.width) {
      this.drawer.hidePopover()
      return
    }
    const view = window.visualViewport
    const width = view?.width ?? window.innerWidth
    const height = view?.height ?? window.innerHeight
    const left = view?.offsetLeft ?? 0
    const top = view?.offsetTop ?? 0
    const style = this.drawer.style
    // The mobile launcher may be low in the controls sheet. Fill the
    // visual viewport when a keyboard or landscape orientation leaves no room.
    const y = height - (button.bottom - top) > 300 ? Math.max(top + 8, button.bottom + 8) : top + 8
    const w = Math.min(this.preview && this.canPreview.matches ? 1400 : 760, width - 16)
    if (!this.canPreview.matches) this.peek()
    else if (!this.shown) this.peek(this.results.ids[Math.max(0, this.current)])
    style.width = `${w}px`
    style.left = `${Math.max(left + 8, Math.min(left + width - w - 8, button.right - w))}px`
    style.top = `${y}px`
    style.setProperty('--room', `${Math.max(95, top + height - y - 9)}px`)
  }
  private async show() {
    if (this.drawer.matches(':popover-open')) {
      this.dismiss()
      return
    }
    this.filter('')
    this.expanded = true
    this.drawer.showPopover()
    this.peek(this.results.ids[0])
    this.place()
    this.listen(true)
    await this.updateComplete
    this.renderRoot.querySelector('input')?.focus({ preventScroll: true })
  }
  private toggle(e: ToggleEvent) {
    if (e.newState === 'closed' && !this.drawer.matches(':popover-open')) {
      this.expanded = false
      this.peek()
      this.listen(false)
    }
  }
  private dismiss() {
    this.drawer.hidePopover()
    this.peek()
    this.expanded = false
    this.listen(false)
    this.focus({ preventScroll: true })
  }
  private choose(id: AppId) {
    this.dismiss()
    emit(this, 'open-instrument', id)
  }
  private filter(value: string) {
    this.query = value
    this.results = findApps(value)
    this.current = value.trim() && this.results.ids.length ? 0 : -1
    this.peek(this.results.ids[Math.max(0, this.current)])
    this.renderRoot.querySelector('.directory')?.scrollTo(0, 0)
  }
  private key(e: KeyboardEvent) {
    e.stopPropagation()
    if (e.isComposing) return
    const { ids } = this.results
    if (e.key === 'Tab') {
      this.dismiss()
      return
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      if (this.query) this.filter('')
      else this.dismiss()
      return
    }
    if (!ids.length) return
    if (e.key === 'Enter') {
      e.preventDefault()
      const id = ids[this.current]
      if (id) this.choose(id)
      return
    }
    const up = e.key === 'ArrowUp'
    if (!up && e.key !== 'ArrowDown') return
    e.preventDefault()
    this.current =
      this.current < 0 ? (up ? ids.length - 1 : 0) : (this.current + (up ? -1 : 1) + ids.length) % ids.length
    this.peek(ids[this.current])
    this.renderRoot.querySelector(`#app-${ids[this.current]}`)?.scrollIntoView({ block: 'nearest' })
  }
  private row(id: AppId) {
    const active = this.results.ids[this.current] === id
    const shown = id==='color' ? this.colorOpen : this.open?.has(id)
    return html`<div role="option" id="app-${id}" data-app=${id} aria-selected=${active}
      @pointerenter=${(e: PointerEvent) => {
        if (e.pointerType !== 'touch') this.peek(id)
      }}
      @mousedown=${(event: MouseEvent) => event.preventDefault()} @click=${() => this.choose(id)}>
      <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65"><path d=${appGlyph(id)} /></svg>
      ${id === 'color' ? html`<kolors-mark .scope=${this.scope}></kolors-mark>` : html`<span>${appDirectory[id].title}</span>`}${shown ? html`<i title="Open" aria-label="Open"></i>` : nothing}
    </div>`
  }
  private directory() {
    const { ids, groups } = this.results
    const id = ids[this.current]
    return html`
      <label>
        ${icon('search', 18)}
        <input type="search" role="combobox" aria-label="Find an app" placeholder="Search apps"
          autocomplete="off" spellcheck="false" .value=${this.query}
          aria-autocomplete="list" aria-expanded="true" aria-controls="choices"
          aria-activedescendant=${ifDefined(id ? `app-${id}` : undefined)}
          @input=${(e: InputEvent) => this.filter((e.target as HTMLInputElement).value)}>
        <small aria-live="polite">${ids.length} ${ids.length === 1 ? 'app' : 'apps'}</small>
      </label>
      <div class="browser">
      <div id="choices" role="listbox" class="directory" aria-label="Available apps"><div class="groups">
        ${groups.map(
          (column) => html`<div class="column">
          ${column.map(
            ({ label, ids }) => html`<div role="group" aria-label=${label}>
            <h3>${label}</h3>${ids.map((id) => this.row(id))}
          </div>`,
          )}
        </div>`,
        )}
      </div></div>
      ${
        ids.length && this.preview
          ? html`<div class="preview" aria-hidden="true">
        ${this.shown && ids.includes(this.shown) ? html`<app-preview .app=${this.shown} .preview=${this.preview}></app-preview>` : nothing}
      </div>`
          : nothing
      }
      </div>
      ${!ids.length ? html`<p>No matching apps</p>` : nothing}
    `
  }
  protected override render() {
    return html`<button class="trigger" type="button" aria-haspopup="dialog" aria-expanded=${this.expanded}
        aria-controls="launcher" title="Open an app or bring its window forward" popovertarget="launcher"
        @click=${(e: MouseEvent) => {
          e.preventDefault()
          void this.show()
        }}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            void this.show()
          }
        }}>
        Apps ${icon(this.expanded ? 'up' : 'down', 13)}
      </button>
      <div class="glass" id="launcher" popover="auto" role="dialog" aria-label="Apps"
          @toggle=${this.toggle} @keydown=${this.key}>
        ${this.expanded ? this.directory() : nothing}
      </div>`
  }
}
customElements.define('instrument-menu', InstrumentMenu)
