import { html, LitElement, nothing } from 'lit'
import { savedApps, type AppId } from './app-directory'
import { appButton } from './app-links'
import { foundation } from './foundation'
import styles from './styles/app-shortcuts.css'

const key = 'waterfallsim.app-start.v1'
const starters: AppId[] = ['designer', 'boulder', 'forecast', 'lens', 'color', 'agate', 'ripplez', 'campfire']
const labels: Partial<Record<AppId, string>> = { designer: 'Designer', forecast: 'Weather' }
function load() {
  try {
    const saved = savedApps(localStorage.getItem(key))
    if (saved.size === starters.length) return [...saved]
  } catch { /* Private storage is optional. */ }
  return starters
}

export class AppShortcuts extends LitElement {
  static override properties = { editing: { state: true }, apps: { state: true }, selected: { state: true }, temporary: { state: true } }
  static override styles = [...foundation, styles]
  declare private editing: boolean
  declare private apps: AppId[]
  declare private selected: number | undefined
  declare private temporary: boolean

  constructor() {
    super()
    this.apps = load()
    this.editing = false
  }

  cancel() {
    if (!this.editing) return false
    this.editing = false
    this.selected = undefined
    return true
  }

  assign(id: AppId) {
    if (this.selected === undefined) return false
    this.replace(this.selected, id)
    return true
  }

  private replace(slot: number, id: AppId) {
    const was = this.apps[slot]!
    this.apps = this.apps.map((other, i) => i === slot ? id : other === id ? was : other)
    this.cancel()
    try {
      localStorage.setItem(key, JSON.stringify(this.apps))
      this.temporary = false
    } catch { this.temporary = true }
  }

  protected override render() {
    return html`<button class="edit" aria-label="Edit Start here" aria-pressed=${this.editing}
      @click=${() => { if (!this.cancel()) this.editing = true }}>Start here<small>${this.editing ? 'Cancel' : 'Edit'}</small></button>
      <div role="group" aria-label="Start here">${this.apps.map((id, slot) => appButton(id, {
        slot, label: labels[id], editing: this.editing, selected: slot === this.selected,
        assign: app => this.replace(slot, app),
        pick: () => { if (!this.assign(id)) this.selected = slot },
      }))}</div>
      ${this.editing || this.temporary ? html`<small role="status">${this.editing
        ? this.selected === undefined ? 'Choose a slot' : 'Choose an app to put here'
        : 'Storage unavailable'}</small>` : nothing}`
  }
}
customElements.define('app-shortcuts', AppShortcuts)
