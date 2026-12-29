import { html, LitElement, nothing } from 'lit'
import { shortcutTitles } from '@waterfallsim/studio/app/app-titles'
import { appDirectory, type AppId } from '@waterfallsim/studio/ui/app-directory'
import { acceptLink, appButton, dropLink, leaveLink } from '@waterfallsim/studio/ui/app-links'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import styles from './styles/app-shortcuts.css'

const key = 'waterfallsim.app-start.v1'
const starters: AppId[] = ['designer', 'boulder', 'forecast', 'lens', 'color', 'agate', 'ripplez', 'campfire']
type Slot = AppId | null

function shortcuts(raw: string | null): Slot[] {
  if (raw === null) return starters
  const saved: unknown = JSON.parse(raw)
  if (!Array.isArray(saved) || saved.length !== starters.length) throw Error('Invalid shortcuts')
  const seen = new Set<string>()
  return saved.map(id => {
    if (typeof id !== 'string' || !Object.hasOwn(appDirectory, id) || seen.has(id)) return null
    seen.add(id)
    return id as AppId
  })
}

export class AppShortcuts extends LitElement {
  static override properties = { apps: { state: true }, selected: { state: true }, message: { state: true } }
  static override styles = [...foundation, styles]
  declare private apps: Slot[]
  declare private selected: number | undefined
  declare private message: string | undefined
  private raw: string | null = null

  constructor() {
    super()
    try {
      this.raw = localStorage.getItem(key)
    } catch {
      this.apps = starters
      this.message = 'Storage unavailable'
      return
    }
    try {
      this.apps = shortcuts(this.raw)
    } catch {
      this.apps = []
      this.message = 'Could not read shortcuts.'
    }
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
    const next = this.apps.map((other, i) => i === slot ? id : id && other === id ? was : other)
    this.cancel()
    try {
      if (localStorage.getItem(key) !== this.raw) {
        this.message = 'Shortcuts changed. Reopen Apps to refresh.'
        return
      }
      const raw = JSON.stringify(next)
      localStorage.setItem(key, raw)
      this.raw = raw
      this.message = undefined
    } catch { this.message = 'Storage unavailable' }
    this.apps = next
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
      ${id ? html`${appButton(id, { slot, label: shortcutTitles[id], selected, pick })}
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
      ${this.selected !== undefined || this.message ? html`<small role="status">${this.selected !== undefined
        ? 'Choose an app to put here' : this.message}</small>` : nothing}`
  }
}
customElements.define('app-shortcuts', AppShortcuts)
