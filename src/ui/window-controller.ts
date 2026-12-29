import type { LitElement } from 'lit'
import type { AppId } from '@waterfallsim/studio/ui/app-directory'
import type { InstrumentId } from '@waterfallsim/studio/ui/instrument-catalog'
import type { StudioWindow } from '@waterfallsim/studio/ui/studio-window'

/** Fallback order after the last instrument closes. */
const studios = ['timeline', 'input', 'color', 'mixer', 'explorer', 'macros'] as const
export type StudioId = typeof studios[number]
export type WindowId = StudioId | InstrumentId
const isStudio = (id: string): id is StudioId => studios.some(studio => studio === id)
const listed = ['timeline', 'color', 'mixer', 'input'] as const satisfies readonly StudioId[]

/** The shell binds these values directly to the menu and cached views. */
type WindowHost = Pick<LitElement, 'addEventListener' | 'renderRoot' | 'requestUpdate' | 'updateComplete'> & {
  [K in StudioId as `${K}Open`]: boolean
} & {
  apps: ReadonlySet<InstrumentId>
  foreground: WindowId
}

interface Actions {
  opened(id: WindowId, first: boolean): void
  closed(id: WindowId): void
  visible(): boolean
  focusTool(id: WindowId): boolean
  focusCanvas(): void
}

/** Opening order, activation and keyboard return for the nonmodal editors.
 * The editor inside a window still decides how to reveal a setting. */
export class WindowController {
  private turn = 0

  constructor(private readonly host: WindowHost, private readonly actions: Actions) {
    // A press anywhere in the shell can choose a new control. Capture it
    // before that control has a chance to start a fresh command.
    host.addEventListener('pointerdown', () => { this.turn++ }, { capture: true })
  }

  private isOpen(id: string): id is WindowId {
    const apps: ReadonlySet<string> = this.host.apps
    return isStudio(id) ? this.host[`${id}Open`] : apps.has(id)
  }

  get listed() {
    return new Set<AppId>([...this.host.apps, ...listed.filter(id => this.isOpen(id))])
  }

  private get next() {
    return [...this.host.apps].at(-1) ?? studios.find(id => this.isOpen(id))
  }

  /** Escape closes the front window, or the first remaining window after restore. */
  get closable() {
    const { foreground } = this.host
    return this.isOpen(foreground) ? foreground : this.next
  }

  /** A queued command may wait for an earlier visit before it can even
   * start. Keep the user's choice if they took the keyboard meanwhile. */
  watchFocus() {
    const turn = this.turn
    return () => this.turn === turn
  }

  /** Folder panels share the keyboard with the editors, even though they
   * have their own IDs and do not change the editor to return to. */
  claimFocus() {
    this.turn++
    return this.watchFocus()
  }

  /** Focusing the current window's own title completes its visit. */
  raise(id: string) {
    const { host } = this
    if (!this.isOpen(id) || host.foreground === id) return
    this.turn++
    host.foreground = id
    host.requestUpdate()
  }

  /** Tour playback, session restore and a small-screen Explorer making way
   * change visibility without a launch, an announcement or a focus transfer. */
  setVisible(id: StudioId, open: boolean, position: 'front' | 'keep' = 'keep') {
    if (open) {
      this.host[`${id}Open`] = true
      if (position === 'front') {
        this.turn++
        this.host.foreground = id
      }
    } else this.close(id)
  }

  private close(id: WindowId) {
    const { host } = this
    if (isStudio(id)) host[`${id}Open`] = false
    else {
      const remaining = new Set(host.apps)
      remaining.delete(id)
      host.apps = remaining
    }
    if (host.foreground === id) {
      this.turn++
      host.foreground = this.next ?? 'macros'
    }
    this.actions.closed(id)
  }

  private activate(id: WindowId) {
    const { host } = this
    const first = !this.isOpen(id)
    this.turn++
    if (isStudio(id)) host[`${id}Open`] = true
    else if (first) host.apps = new Set(host.apps).add(id)
    host.foreground = id
    if (first || !isStudio(id)) this.actions.opened(id, first)
    host.requestUpdate()
  }

  /** A command from a different app can close a window and keep the keyboard. */
  toggle(id: WindowId, focus = true) {
    const opening = isStudio(id) && !this.isOpen(id)
    if (opening) this.activate(id)
    else {
      this.close(id)
      this.host.requestUpdate()
    }
    if (!focus) return
    const current = this.claimFocus()
    void this.host.updateComplete.then(() => {
      if (!current() || !this.actions.visible()) return
      if (!opening && this.actions.focusTool(id)) return
      const front = this.closable
      const panel = front && this.panel(front)
      if (panel) return panel.focusHandle()
      if (id !== 'macros' && id !== 'explorer')
        return this.host.renderRoot.querySelector<HTMLElement>('instrument-menu')?.focus({ preventScroll: true })
      const launch = this.host.renderRoot.querySelector(`studio-launch[kind=${id}]`)
      const button = launch?.shadowRoot?.querySelector('button')
      if (button?.getClientRects().length) button.focus({ preventScroll: true })
      else this.actions.focusCanvas()
    })
  }

  private panel(id: WindowId) {
    const panel = this.host.renderRoot.querySelector<StudioWindow>(`#${id}`)
    return panel?.hidden || panel?.isConnected === false ? null : panel
  }

  /** A later activation wins even if it reopens the very same window. */
  async show(id: WindowId, current?: () => boolean) {
    this.activate(id)
    const focused = this.watchFocus()
    const here = () => focused() && this.host.foreground === id && this.isOpen(id) &&
      this.actions.visible() && (current?.() ?? true)
    await this.host.updateComplete
    if (!here()) return null
    const panel = this.panel(id)
    if (!panel) return null
    const active = () => here() && !panel.hidden && panel.isConnected !== false
    await panel.expand(active)
    return active() ? { panel, current: active } : null
  }
}
