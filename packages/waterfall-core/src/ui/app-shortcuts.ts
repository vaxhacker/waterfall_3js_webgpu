import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { shortcutTitles } from '@waterfallsim/studio/app/app-titles'
import { appDirectory, families, familyOf, type AppId } from '@waterfallsim/studio/ui/app-directory'
import { acceptLink, appButton, dropLink, leaveLink } from '@waterfallsim/studio/ui/app-links'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appIcon } from '@waterfallsim/studio/ui/app-activity'
import { IconOrder, type IconDrag } from '@waterfallsim/studio/ui/icon-order'
import { emit } from '@waterfallsim/studio/ui/events'
import order from './styles/icon-order.css'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import styles from './styles/app-shortcuts.css'

export interface ShortcutProfile {
  /** Namespace for the eight editable Start here slots. */
  readonly slug?: string
  /** Unspecified slots start empty. Omit for the SDK's standard set. */
  readonly shortcuts?: readonly AppId[]
}

const starters: AppId[] = ['designer', 'boulder', 'forecast', 'lens', 'color', 'agate', 'ripplez', 'campfire']
export const shortcutSlots = starters.length
type Slot = AppId | null

function shortcuts(raw: string | null, initial?: readonly AppId[]): Slot[] {
  if (raw === null) return initial ? starters.map((_, slot) => initial[slot] ?? null) : starters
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
  private static readonly views = new Set<AppShortcuts>()
  static override properties = {
    dock: { type: Boolean },
    profile: { attribute: false },
    open: { attribute: false, hasChanged: (next?: ReadonlySet<AppId>, old?: ReadonlySet<AppId>) =>
      next?.size !== old?.size || !!next && [...next].some(id => !old?.has(id)) },
    apps: { state: true },
    selected: { state: true },
    message: { state: true },
  }
  static override styles = [...foundation, styles, order]
  declare dock?: boolean
  declare profile?: ShortcutProfile
  private get key() { return (this.profile?.slug ?? 'waterfallsim') + '.app-start.v1' }
  lift?: (id: AppId) => IconDrag
  get shortcuts() { return this.apps.slice() }
  pin(id: AppId, slot: number) {
    return Number.isInteger(slot) && slot >= 0 && slot < this.apps.length && this.replace(slot, id)
  }
  declare open?: ReadonlySet<AppId>
  private readonly icons = new IconOrder('apps', 'button', (from, to) => {
    const id = this.apps[from]
    if (!id) return
    this.replace(to, id)
    void this.updateComplete.then(() => this.renderRoot.querySelectorAll('button')[to]?.focus({ preventScroll: true }))
  }, item => {
    const id = this.apps[Number(item.dataset.slot)]
    return id && this.lift ? this.lift(id) : undefined
  })
  declare private apps: Slot[]
  declare private selected: number | undefined
  declare private message: string | undefined
  private raw: string | null = null

  constructor() {
    super()
    this.apps = starters
  }

  protected override willUpdate(changes: PropertyValues) {
    // The parent passes the product before the first update. Read only its
    // slots. A missing saved list can use the product defaults without writes.
    if (this.hasUpdated && !changes.has('profile')) return
    this.message = undefined
    this.selected = undefined
    this.raw = null
    try {
      this.raw = localStorage.getItem(this.key)
    } catch {
      this.apps = shortcuts(null, this.profile?.shortcuts)
      this.message = 'Storage unavailable'
      return
    }
    try {
      this.apps = shortcuts(this.raw, this.profile?.shortcuts)
    } catch {
      this.apps = []
      this.message = 'Could not read shortcuts.'
    }
  }

  override connectedCallback() {
    super.connectedCallback()
    AppShortcuts.views.add(this)
    if (this.dock) window.addEventListener('storage', this.refresh)
  }
  override disconnectedCallback() {
    AppShortcuts.views.delete(this)
    window.removeEventListener('storage', this.refresh)
    super.disconnectedCallback()
  }

  private readonly refresh = (event: StorageEvent) => {
    if (event.key !== this.key && event.key !== null) return
    try {
      this.apps = shortcuts(event.newValue, this.profile?.shortcuts)
      this.raw = event.newValue
      this.message = undefined
    } catch { this.message = 'Could not read shortcuts.' }
  }

  select(slot: number) {
    this.selected = slot
    void this.updateComplete.then(() => this.renderRoot.querySelector('[data-selected]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }))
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
      if (localStorage.getItem(this.key) !== this.raw) {
        this.message = 'Shortcuts changed. Reopen Apps to refresh.'
        return false
      }
      const raw = JSON.stringify(next)
      localStorage.setItem(this.key, raw)
      this.raw = raw
      this.message = undefined
    } catch {
      this.message = 'Storage unavailable'
      return false
    }
    // Start here and its compact view share the same eight slots, including
    // a drag between the launcher and an exposed part of the dock.
    for (const view of AppShortcuts.views) {
      if (view.key !== this.key) continue
      view.raw = this.raw
      view.apps = next
      view.message = this.message
      view.cancel()
    }
    return true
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

  private dockButton(id: Slot, slot: number) {
    const name = id ? appDirectory[id].title : 'Add app to shortcut ' + (slot + 1)
    const edit = () => emit(this, 'choose-shortcut', slot)
    return html`<button type="button" class="shortcut" data-slot=${slot} title=${name}
      aria-label=${id ? 'Open ' + name : name} ?data-open=${id && this.open?.has(id)}
      aria-description="Drag or press Shift and Left or Right to swap. Press F2 to replace or Delete to remove."
      style=${id ? '--family:' + families[familyOf(id)] : nothing}
      @click=${() => id ? emit(this, 'open-app', id) : edit()}
      @contextmenu=${(e: MouseEvent) => { e.preventDefault(); edit() }}
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
        if (e.key !== 'F2' && e.key !== 'Delete') return
        e.preventDefault()
        e.stopPropagation()
        if (e.key === 'F2') edit()
        else if (id) this.replace(slot, null)
      })}
      @dragover=${acceptLink} @dragleave=${leaveLink} @drop=${(e: DragEvent) => {
        const link = dropLink(e)
        if (link) this.replace(slot, link.app)
      }}>
      ${id ? appIcon(id, 21) : icon('plus', 16)}</button>`
  }

  protected override render() {
    if (this.dock) return html`<div class="pins" ${this.icons.bind}>${this.apps.map((id, i) => this.dockButton(id, i))}</div>
      ${this.message ? html`<small role="status">${this.message}</small>` : nothing}`
    return html`<strong>Start here</strong>
      <div role="group" aria-label="Start here">${this.apps.map((id, slot) => this.shortcut(id, slot))}</div>
      ${this.selected !== undefined || this.message ? html`<small role="status">${this.selected !== undefined
        ? 'Choose an app to put here' : this.message}</small>` : nothing}`
  }
}
customElements.define('app-shortcuts', AppShortcuts)
