import { html, nothing, type LitElement } from 'lit'

// A view preference, scoped to one window or insert. Leave the actual
// controls mounted so that edits, pins and live mappings survive a toggle.
// On a desk that starts with the used rows only, the key adds the others.
function usedRoutes(name: string, used: boolean, sparse: boolean, change: () => void) {
  const help = sparse
    ? used ? 'Show all A–D and EF rows. Hold Shift to see assigned rows.' : 'Hide inline A–D and EF rows.'
    : used ? 'Show all A–D and sidechain rows.' : 'Show only A–D and sidechain rows with connections.'
  return html`<button class="used-routes" type="button" aria-pressed=${used !== sparse}
    aria-label=${(sparse ? 'Modulation · ' : 'Used routes only · ') + name} title=${help} aria-description=${help}
    @click=${change} @dblclick=${(event: Event) => event.stopPropagation()}>
    <svg aria-hidden="true" width="17" height="16" viewBox="0 0 17 16" fill="none" stroke="currentColor" stroke-width="1.5">
      <path d="M4 4H7C11 4 6 12 11 12H13"/><circle cx="2.5" cy="4" r="1.7"/><circle cx="14.5" cy="12" r="1.7"/>
      <path d="M1 12H5M12 4H16" opacity=".55"/>
    </svg><span>${sparse ? 'Modulation' : 'Used routes'}</span>
  </button>`
}

// Windows own the default, devices can override it. Connecting again
// after a keyed reorder keeps the user's explicit choice for that row.
export class RouteView {
  private parent?: RouteView
  private readonly children = new Set<RouteView>()
  private available = false
  private local: boolean | undefined
  /** With `sparse`, everything inside this host starts with the used rows only. */
  constructor(private readonly host: LitElement, private readonly changed?: (used: boolean) => void,
    private readonly sparse = false) {
    host.addController(this)
    host.addEventListener('route-owner', event => {
      const child = (event as CustomEvent<RouteView>).detail
      if (child === this) return
      event.stopPropagation()
      child.parent = this
      this.children.add(child)
    })
    host.addEventListener('routes-available', event => {
      if (this.available || event.composedPath().some(el => el instanceof Element && el.matches('rack-add,app-preview'))) return
      this.available = true
      host.requestUpdate()
    })
  }
  hostConnected() {
    this.host.dispatchEvent(new CustomEvent('route-owner', { bubbles: true, composed: true, detail: this }))
    this.apply()
  }
  hostDisconnected() {
    this.parent?.children.delete(this)
    delete this.parent
  }
  get used(): boolean { return this.local ?? this.parent?.used ?? this.sparse }
  /** This desk starts with the used rows only. */
  get starts(): boolean { return this.parent?.starts ?? this.sparse }
  private apply() {
    this.host.toggleAttribute('data-used-only', this.used)
    this.changed?.(this.used)
    this.host.requestUpdate()
  }
  private set(used?: boolean) {
    this.local = used
    this.apply()
    for (const child of this.children) child.set()
  }
  button(name: string) {
    return this.available ? usedRoutes(name, this.used, this.starts, () => this.set(!this.used)) : nothing
  }
}
