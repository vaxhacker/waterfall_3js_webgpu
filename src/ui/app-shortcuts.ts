import { html, LitElement } from 'lit'
import { appIcon } from './app-activity'
import { appCatalog, appDirectory, families, familyOf, savedApps, type AppId } from './app-directory'
import { emit } from './events'
import { foundation } from './foundation'
import styles from './styles/app-shortcuts.css'

const key = 'waterfallsim.app-start.v1'
const starters: AppId[] = ['designer', 'boulder', 'forecast', 'lens', 'color', 'agate', 'ripplez', 'campfire']
const labels: Partial<Record<AppId, string>> = { designer: 'Designer', forecast: 'Weather' }
const choices = [...appCatalog].sort((a, b) => a.name.localeCompare(b.name))
function load() {
  try {
    const saved = savedApps(localStorage.getItem(key))
    if (saved.size === starters.length) return [...saved]
  } catch { /* Private storage is optional. */ }
  return starters
}

/** Eight independent shortcuts. Choosing an existing shortcut swaps the two. */
export class AppShortcuts extends LitElement {
  static override properties = { editing: { state: true }, apps: { state: true } }
  static override styles = [...foundation, styles]
  declare private editing: boolean
  declare private apps: AppId[]

  constructor() {
    super()
    this.apps = load()
    this.editing = false
  }

  private replace(slot: number, id: AppId) {
    const was = this.apps[slot]!
    this.apps = this.apps.map((other, i) => i === slot ? id : other === id ? was : other)
    try {
      localStorage.setItem(key, JSON.stringify(this.apps))
    } catch { /* Keep this menu usable without storage. */ }
  }

  protected override render() {
    return html`<button class="edit" aria-label="Edit Start here" aria-pressed=${this.editing}
      @click=${() => { this.editing = !this.editing }}>Start here<small>${this.editing ? 'Done' : 'Edit'}</small></button>
      <div role="group" aria-label="Start here">${this.apps.map((id, slot) => this.editing
        ? html`<select aria-label=${'Shortcut ' + (slot + 1)}
          @change=${(e: Event) => this.replace(slot, (e.target as HTMLSelectElement).value as AppId)}>
          ${choices.map(item => html`<option value=${item.id} .selected=${id === item.id}>${item.name}</option>`)}
        </select>`
        : html`<button type="button" style=${`--family:${families[familyOf(id)]}`} aria-label=${'Open ' + appDirectory[id].title}
          title=${appDirectory[id].title}
          @pointerenter=${(event: PointerEvent) => { if (event.pointerType !== 'touch') emit(this, 'peek-app', { id }) }}
          @focus=${() => emit(this, 'peek-app', { id })}
          @click=${() => emit(this, 'open-app', id)}>${appIcon(id, 17)}<span>${labels[id] ?? appDirectory[id].title}</span></button>`)}</div>`
  }
}
customElements.define('app-shortcuts', AppShortcuts)
