import { html, LitElement, nothing } from 'lit'
import { appDirectory, type AppId } from './app-directory'
import { acceptLink, appButton, dropLink, leaveLink } from './app-links'
import { foundation } from './foundation'
import { icon } from './icons'
import styles from './styles/app-shortcuts.css'

const key = 'waterfallsim.app-start.v1'
const starters: AppId[] = ['designer', 'boulder', 'forecast', 'lens', 'color', 'agate', 'ripplez', 'campfire']
const labels: Partial<Record<AppId, string>> = { designer: 'Designer', forecast: 'Weather' }
type Slot = AppId | null

function load(): Slot[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (Array.isArray(saved) && saved.length === starters.length) {
      const seen = new Set<string>()
      return saved.map(id => {
        if (typeof id !== 'string' || !Object.hasOwn(appDirectory, id) || seen.has(id)) return null
        seen.add(id)
        return id as AppId
      })
    }
  } catch { /* Private storage is optional. */ }
  return starters
}

export class AppShortcuts extends LitElement {
  static override properties = { apps: { state: true }, selected: { state: true }, temporary: { state: true } }
  static override styles = [...foundation, styles]
  declare private apps: Slot[]
  declare private selected: number | undefined
  declare private temporary: boolean

  constructor() {
    super()
    this.apps = load()
  }

  cancel() {
    if (this.selected === undefined) return false
    this.selected = undefined
    return true
  }

  assign(id: AppId) {
    if (this.selected === undefined) return false
    this.replace(this.selected, id)
    return true
  }

  private replace(slot: number, id: Slot) {
    const was = this.apps[slot] ?? null
    this.apps = this.apps.map((other, i) => i === slot ? id : id && other === id ? was : other)
    this.cancel()
    try {
      localStorage.setItem(key, JSON.stringify(this.apps))
      this.temporary = false
    } catch { this.temporary = true }
  }

  private shortcut(id: Slot, slot: number) {
    const selected = slot === this.selected
    const pick = () => { this.selected = selected ? undefined : slot }
    return html`<div class="slot" ?data-selected=${selected}
      @dragover=${acceptLink} @dragleave=${leaveLink}
      @drop=${(e: DragEvent) => {
        const link = dropLink(e)
        if (link) this.replace(slot, link.app)
      }}>
      ${id ? html`${appButton(id, { slot, label: labels[id], selected, pick })}
        <button class="remove" aria-label=${'Remove ' + appDirectory[id].title + ' from Start here'}
          @click=${async (e: MouseEvent) => {
            const row = (e.currentTarget as Element).parentElement
            this.replace(slot, null)
            await this.updateComplete
            row?.querySelector('button')?.focus({ preventScroll: true })
          }}>${icon('close', 13)}</button>`
        : html`<button class="empty" aria-label=${'Add app to shortcut ' + (slot + 1)}
          aria-pressed=${selected} @click=${pick}>${icon('plus', 14)} Add app</button>`}
    </div>`
  }

  protected override render() {
    return html`<strong>Start here</strong>
      <div role="group" aria-label="Start here">${this.apps.map((id, slot) => this.shortcut(id, slot))}</div>
      ${this.selected !== undefined || this.temporary ? html`<small role="status">${this.selected !== undefined
        ? 'Choose an app to put here' : 'Storage unavailable'}</small>` : nothing}`
  }
}
customElements.define('app-shortcuts', AppShortcuts)
