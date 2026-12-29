import { html, type LitElement, type ReactiveController } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { ref } from 'lit/directives/ref.js'
import type { Devices } from '@waterfallsim/studio/controls/devices'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import type { Folders, Shortcut } from '@waterfallsim/studio/scene/control-folders'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { folderId, folderPath, owner, personalFolders, storage } from '@waterfallsim/studio/ui/folder-library'
import type { StudioWindow } from '@waterfallsim/studio/ui/studio-window'
import '@waterfallsim/studio/ui/studio-window'
import '@waterfallsim/studio/ui/folder-panel'

export interface OpenFolder {
  path: string
  name: string
  links: readonly Shortcut[]
  keep?: boolean
}
interface WindowState extends OpenFolder {
  id: string
  across: boolean
  folders?: Folders
  x?: number
  y?: number
}
const layoutKey = 'cascade.folderWindow.v1.'
function layout(id: string): { across: boolean; x?: number; y?: number } {
  try {
    const { across, x, y } = JSON.parse(localStorage.getItem(layoutKey + id) ?? '{}')
    if (Number.isFinite(x) && Number.isFinite(y)) return { across: across === true, x, y }
    return { across: across === true }
  } catch { return { across: false } }
}
const remember = ({ id, across, x, y }: WindowState) => {
  try { localStorage.setItem(layoutKey + id, JSON.stringify({ across, x, y })) } catch { /* local only */ }
}

/** Render siblings of Explorer so every panel shares the window stack,
 * gesture routing, glass, sizing and title-bar behavior of a regular app. */
export class FolderWindows implements ReactiveController {
  private panels: WindowState[] = []
  private front = ''
  private origin?: Settings
  private mine: Folders = personalFolders()
  constructor(private host: LitElement, private actions: {
    claimFocus: () => () => boolean
    bindings: () => Devices
    show: (path: string) => void
    tune: (event: CustomEvent<Partial<Settings>>) => void
    map: (event: CustomEvent) => void
    amount: (event: CustomEvent) => void
  }) { host.addController(this) }
  private readonly actionFor = (event: KeyboardEvent) => {
    const device = this.actions.bindings()
    if (!device.testing && !device.learn) return device.explorer.actionFor(event)
    return
  }
  get active() { return this.panels.length > 0 }
  get raised() { return !!this.front && this.panels.some(p => p.id === this.front) }
  hostConnected() {
    window.addEventListener('storage', this.sync)
    this.host.addEventListener('personal-folders', this.personal)
  }
  hostDisconnected() {
    window.removeEventListener('storage', this.sync)
    this.host.removeEventListener('personal-folders', this.personal)
  }
  private readonly sync = (e: StorageEvent) => {
    if (!e.key || e.key === storage) {
      this.mine = personalFolders()
      if (this.active) this.host.requestUpdate()
    }
  }
  private readonly personal = (e: Event) => {
    this.mine = (e as CustomEvent<Folders>).detail
    if (this.active) this.host.requestUpdate()
  }
  open(item: OpenFolder, origin: Settings) {
    const scope = owner(item.path)
    const id = 'controls-' + (scope ? scope + '-' + folderId(item.path) : encodeURIComponent(item.path))
    if (this.origin !== origin) this.panels = this.panels.filter(p => owner(p.path) !== 'shared')
    this.origin = origin
    const old = this.panels.find(p => p.id === id)
    if (old) Object.assign(old, item)
    else this.panels = [...this.panels, { ...item, id, ...layout(id) }]
    this.raise(id)
    const focused = this.actions.claimFocus()
    const current = () => focused() && this.front === id
    this.host.requestUpdate()
    void this.host.updateComplete.then(() => {
      if (!current()) return
      const window = this.host.shadowRoot?.getElementById(id) as StudioWindow | null
      if (window) void window.expand(current)
    })
  }
  raise(id = '') {
    if (id === this.front) return
    this.front = id
    this.host.requestUpdate()
  }
  private close(id: string) {
    this.panels = this.panels.filter(p => p.id !== id)
    if (this.front === id) this.front = ''
    this.host.requestUpdate()
  }
  private place(panel: WindowState, el: StudioWindow, snap: boolean) {
    if (!el.hasAttribute('floating')) return
    const box = el.getBoundingClientRect()
    const fraction = (at: number, size: number) => {
      if (snap && at < 22) return 0
      if (snap && size - at < 22) return 1
      return Math.max(0, Math.min(1, at / Math.max(1, size)))
    }
    panel.x = fraction(box.left, innerWidth - box.width)
    panel.y = fraction(box.top, innerHeight - box.height)
    if (snap) el.restorePosition(panel.x, panel.y)
    remember(panel)
  }
  render(base: Settings, live: Settings, origin: Settings, hidden: boolean) {
    // A scene may replace a folder with an unrelated one of the same ID.
    if (this.origin !== origin) {
      this.panels = this.panels.filter(p => owner(p.path) !== 'shared')
      this.origin = origin
    }
    for (const panel of this.panels) {
      const scope = owner(panel.path)
      if (!scope) continue
      const list = scope === 'mine' ? this.mine : base.explorerFolders
      if (list === panel.folders) continue
      panel.folders = list
      const id = folderId(panel.path)
      const folder = list.find(f => f.id === id)
      if (!folder) {
        this.panels = this.panels.filter(p => p !== panel)
        continue
      }
      panel.name = folder.name
      panel.links = folder.links
      panel.path = folderPath(scope, list, folder.id)
    }
    return repeat(this.panels, p => p.id, (panel, index) => {
      const { id, path, name, across } = panel
      const close = () => this.close(id)
      const show = () => { close(); this.actions.show(path) }
      return html`<studio-window class="folder-window" id=${id} .heading=${name}
        ?hidden=${hidden} ?front=${id === this.front} ?across=${across}
        ${ref((node?: Element) => {
          if (!node || node.hasAttribute('data-placed')) return
          node.setAttribute('data-placed', '')
          const window = node as StudioWindow
          if (!index && panel.x === undefined) return
          // The nested setting rows give the panel its height after the
          // window's own update. Restore its fractions before the first paint.
          requestAnimationFrame(() => {
            if (!window.isConnected || window.hasAttribute('floating') || innerWidth <= 600) return
            if (panel.x !== undefined && panel.y !== undefined) window.restorePosition(panel.x, panel.y)
            else if (index) window.restorePosition(Math.max(.05, .96 - index * .14), .18 + index * .08)
          })
        })}
        @keydown=${focusedKey((e: KeyboardEvent) => {
          const target = e.composedPath()[0]
          if (e.defaultPrevented || !(target instanceof HTMLElement) || target.isContentEditable ||
            target.matches('input:not([type=range]),textarea,select')) return
          if (this.actionFor(e) !== 'cancel') return
          e.preventDefault()
          e.stopPropagation()
          if (!e.repeat) close()
        })}
        @pointerdown=${() => this.raise(id)}
        @focusin=${() => {
          this.actions.claimFocus()
          this.raise(id)
        }}
        @pointerup=${(e: PointerEvent) => {
          if (e.composedPath().some(node => node instanceof HTMLElement && node.matches('.handle')))
            this.place(panel, e.currentTarget as StudioWindow, true)
        }}
        @dock-change=${(e: CustomEvent<boolean>) => { if (e.detail) { delete panel.x; delete panel.y; remember(panel) } }}
        @dismiss=${close} @return-folder=${show}
        @turn-folder=${() => { panel.across = !across; remember(panel); this.host.requestUpdate() }}
        @tune=${this.actions.tune} @map-lfo=${this.actions.map} @route-amount=${this.actions.amount}>
        <folder-panel .editKey=${this.actionFor} .links=${panel.links} .base=${base} .settings=${live} ?across=${across}></folder-panel>
      </studio-window>`
    })
  }
}
