import { html, type LitElement, type TemplateResult } from 'lit'
import { styleMap } from 'lit/directives/style-map.js'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { icon, type Icon } from '@waterfallsim/studio/ui/icons'
import { launcherFinish, type OrbArtwork } from '@waterfallsim/studio/ui/waterfall-orb'
export type { OrbArtwork } from '@waterfallsim/studio/ui/waterfall-orb'
import '@waterfallsim/studio/ui/size-grip'
import '@waterfallsim/studio/ui/desktop-window'
import type { DesktopWindow } from '@waterfallsim/studio/ui/desktop-window'
export { default as appsButtonStyles } from './styles/apps-button.css'

export interface AppsAppearance {
  readonly theme?: string | undefined
  readonly artwork?: OrbArtwork | undefined
}

/** Put the #launcher popover in the same shadow root as this button. */
export function appsButton(expanded: boolean, show: (event?: MouseEvent) => void,
  appearance: string | AppsAppearance = '', prepare?: () => void) {
  const { theme, artwork } = typeof appearance === 'string' ? { theme: appearance, artwork: undefined } : appearance
  const finish = launcherFinish(theme ?? '')
  return html`<button class="trigger" data-finish=${finish} type="button" aria-haspopup="dialog" aria-expanded=${expanded}
    aria-controls="launcher" aria-label="Apps" title="Apps · Open an app or bring its window forward" popovertarget="launcher"
    @pointerenter=${prepare} @focus=${prepare}
    @click=${(e: MouseEvent) => { e.preventDefault(); show(e) }}
    @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault()
        show()
      }
    })}>
    <waterfall-orb finish=${finish} .artwork=${artwork} aria-hidden="true" ?flow=${expanded}></waterfall-orb>
  </button>`
}

/** A host supplies the controls. The desktop owns one frame per open app.
 * Keep document state outside the view. Closing unmounts the view. */
export interface DesktopApp {
  id: string
  title: string
  description?: string
  icon: Icon
  width: number
  view(): TemplateResult
  closed?(): void
}

/** Implemented by the simulator host. Register apps once its element is defined. */
export interface DesktopHost extends HTMLElement {
  readonly desktop: Desktop
}

/** Called after the requested window has mounted and unfolded. Recheck
 * current() after awaiting a lazy editor before moving keyboard focus. */
export type DesktopReady = (current: () => boolean) => void | Promise<void>

export class Desktop {
  private visit = 0
  private mark: OrbArtwork | undefined
  private entries: DesktopApp[] = []
  private readonly opened = new Set<string>()
  private front: string | undefined

  constructor(private readonly host: LitElement, private readonly returnFocus: () => void) {}

  get artwork() { return this.mark }
  set artwork(value: OrbArtwork | undefined) {
    if (value === this.mark) return
    this.mark = value
    this.host.requestUpdate()
  }

  get apps(): readonly DesktopApp[] { return this.entries }
  get active() { return this.front }
  isOpen(id: string) { return this.opened.has(id) }

  install(...apps: DesktopApp[]) {
    const ids = new Set(this.entries.map(app => app.id))
    for (const { id } of apps) {
      if (!/^[a-z][a-z0-9-]*$/.test(id) || ids.has(id)) throw Error('Invalid or duplicate desktop app: ' + id)
      ids.add(id)
    }
    this.entries = [...this.entries, ...apps]
    this.host.requestUpdate()
  }

  private panel(id: string) {
    return this.host.renderRoot.querySelector<DesktopWindow>('#desktop-' + id)
  }

  raise(id?: string) {
    if (this.front === id || (id !== undefined && !this.opened.has(id))) return
    this.visit++
    this.front = id
    if (id) {
      this.opened.delete(id)
      this.opened.add(id)
    }
    this.host.requestUpdate()
  }

  async open(id: string, ready?: DesktopReady) {
    if (!this.entries.some(app => app.id === id)) throw Error('Unknown desktop app: ' + id)
    this.opened.add(id)
    this.raise(id)
    // A newer request for the same window must supersede a slow reveal,
    // even if the window was closed and reopened in a single Lit update.
    const ticket = ++this.visit
    const selected = () => ticket === this.visit && this.front === id
    await this.host.updateComplete
    if (!selected()) return
    const panel = this.panel(id)
    if (!panel) return
    await panel.expand(selected)
    const current = () => selected() && panel.isConnected && !panel.hidden && !panel.folded
    if (ready && current()) await ready(current)
  }

  close(id: string) {
    if (!this.opened.delete(id)) return
    if (this.front === id) {
      this.visit++
      this.front = [...this.opened].at(-1)
      if (this.front) this.panel(this.front)?.focusHandle()
      else this.returnFocus()
    }
    this.host.requestUpdate()
    this.entries.find(app => app.id === id)?.closed?.()
  }

  /** Stable slots keep open controls and document frames mounted when focus changes. */
  windows(hidden = false) {
    if (!this.opened.size) return null
    return this.entries.map((app, index) => {
      const { id, title, icon: glyph, width } = app
      if (!this.opened.has(id)) return null
      const raise = () => this.raise(id)
      return html`<desktop-window id=${'desktop-' + id} class="desktop-app" .heading=${title}
        style=${styleMap({ '--desktop-width': width + 'px', '--desktop-slot': String(index) })}
        ?hidden=${hidden} ?front=${this.front === id}
        @pointerdown=${raise} @focusin=${raise} @dismiss=${() => this.close(id)}>
        <span slot="wordmark">${icon(glyph, 17)} ${title}</span>
        ${app.view()}<size-grip></size-grip>
      </desktop-window>`
    })
  }
}
