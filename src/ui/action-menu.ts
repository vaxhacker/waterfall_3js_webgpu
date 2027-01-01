import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { emit, focusWindow, watchScroll } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import styles from './styles/action-menu.css'

/** Something to do, as a row in a menu. */
export interface Action {
  readonly id: string
  readonly label: string
  readonly hint?: string
  /** A short fact at the end of a row, such as the current choice. */
  readonly detail?: string
  /** Begins a new group of rows. */
  readonly apart?: boolean
}

/** One key for the things that are used now and then. A choice closes the
 * menu, gives the focus back to the key and reports `act` with its id. */
export class ActionMenu extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    label: {},
    actions: { attribute: false },
    point: { attribute: false },
    open: { state: true },
  }
  declare label: string
  declare actions: readonly Action[]
  /** Mounted at a pointer or keyboard position by a context-menu owner.
   * The owner handles its own cancel shortcut and unmounts on `menu-closed`. */
  declare point?: { x: number; y: number }
  declare private open?: boolean
  private watching: AbortController | undefined

  get key() {
    return this.renderRoot.querySelector<HTMLButtonElement>('.key')!
  }
  private get menu() {
    return this.renderRoot.querySelector<HTMLElement>('#menu')!
  }
  private get rows() {
    return [...this.renderRoot.querySelectorAll<HTMLElement>('[role=menuitem]')]
  }
  protected override updated(changes: PropertyValues<this>) {
    if (this.point && changes.has('point') && this.isConnected) void this.show()
  }
  override disconnectedCallback() {
    this.closed()
    super.disconnectedCallback()
  }

  private readonly close = () => {
    if (this.open) this.menu.hidePopover()
  }
  private closed() {
    this.watching?.abort()
    this.watching = undefined
    this.open = false
  }
  private async show() {
    this.watching?.abort()
    if (!this.open) {
      this.open = true
      this.menu.showPopover()
    }
    this.watching = new AbortController()
    const { signal } = this.watching
    await this.updateComplete
    if (!this.open || signal.aborted) return
    this.place()
    // The key can move under an open menu. A phone also reports a new size some
    // time after a turn, or when its keyboard or address bar goes away. So the
    // menu goes along with the key, and closes only once that is out of sight.
    window.addEventListener('resize', this.follow, { signal })
    if (this.point) {
      this.menu.scrollTop = 0
      window.addEventListener('pointerdown', event => {
        if (!event.composedPath().includes(this)) this.close()
      }, { signal, capture: true })
    } else {
      watchScroll(this, this.follow, signal)
      const sight = new IntersectionObserver(([key]) => {
        // A report queued before disconnect belongs to the previous opening.
        if (!signal.aborted && !key!.isIntersecting) this.close()
      })
      sight.observe(this.key)
      signal.addEventListener('abort', () => sight.disconnect())
    }
    const first = this.rows[0]
    if (first) focusWindow(first)
  }
  /** Later in the same frame, when the window around it has found its place. */
  private readonly follow = () => requestAnimationFrame(() => this.place())
  /** Hangs from the right end of its key, or stands on it near the bottom. */
  private place() {
    const { menu } = this
    if (!this.open) return
    const { width, height } = menu.getBoundingClientRect()
    if (this.point) {
      menu.style.left = `${Math.max(6, Math.min(this.point.x, innerWidth - width - 6))}px`
      menu.style.top = `${Math.max(6, Math.min(this.point.y, innerHeight - height - 6))}px`
      return
    }
    const key = this.key.getBoundingClientRect()
    const below = window.innerHeight - key.bottom >= height + 11
    menu.style.left = `${Math.max(6, Math.min(key.right - width, window.innerWidth - width - 6))}px`
    menu.style.top = `${Math.max(6, below ? key.bottom + 5 : key.top - height - 5)}px`
  }

  private walk(event: KeyboardEvent) {
    if (event.ctrlKey || event.altKey || event.metaKey) return
    const { key } = event, { rows } = this
    if (key === 'Tab') return this.close()
    if (key === 'Enter' || key === ' ') return event.stopPropagation()
    const at = rows.indexOf(event.target as HTMLElement), last = rows.length - 1
    if (key === 'Escape' && !this.point) this.close()
    else if (key === 'ArrowDown') rows[at === last ? 0 : at + 1]?.focus()
    else if (key === 'ArrowUp') rows[at > 0 ? at - 1 : last]?.focus()
    else if (key === 'Home') rows[0]?.focus()
    else if (key === 'End') rows[last]?.focus()
    else if (key.length === 1) {
      const named = (row: HTMLElement) => row.innerText.toLowerCase().startsWith(key.toLowerCase())
      const next = [...rows.slice(at + 1), ...rows.slice(0, at + 1)].find(named)
      next?.focus()
    } else return
    event.preventDefault()
    event.stopPropagation()
  }

  protected override render() {
    const { label, open } = this
    return html`${this.point ? nothing : html`<button type="button" class="key" part="key" popovertarget="menu" aria-haspopup="menu"
        aria-label=${label} aria-expanded=${!!open} data-tip=${open ? nothing : label}
        @keydown=${inputDispatcher.focused(open ? this.walk : nothing)}
        @click=${(event: Event) => {
          // The native target keeps a second press from reopening the menu.
          event.preventDefault()
          if (this.open) this.close()
          else void this.show()
        }}>${icon('more', 18)}</button>`}
      <div id="menu" popover=${this.point ? 'manual' : 'auto'} role="menu" aria-label=${label} @keydown=${inputDispatcher.focused(this.walk)}
        @beforetoggle=${(event: ToggleEvent) => {
          if (event.newState !== 'closed') return
          // Dismissal belongs to the menu. A studio window also listens
          // for its own close command on the containing element.
          if (this.point) this.dispatchEvent(new Event('menu-closed'))
          else if (this.menu.contains(this.shadowRoot!.activeElement)) focusWindow(this.key)
          this.closed()
        }}>
        ${open ? this.actions.map(({ id, label: name, hint, detail, apart }) => html`<button type="button" role="menuitem"
            tabindex="-1" ?data-apart=${apart} aria-label=${name} aria-description=${[detail, hint].filter(Boolean).join('. ') || nothing}
            @pointermove=${(event: Event) => (event.currentTarget as HTMLElement).focus({ preventScroll: true })}
            @click=${() => {
              this.close()
              emit(this, 'act', id)
            }}><span>${name}</span>${detail ? html`<small>${detail}</small>` : nothing}</button>`) : nothing}
      </div>`
  }
}
customElements.define('action-menu', ActionMenu)
