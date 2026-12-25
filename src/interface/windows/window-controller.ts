/**
 * The windows over the picture: which are open, which one is in front, and
 * where the keyboard goes when one closes. What stands inside them is in
 * main.ts, and jump-controller.ts goes to one setting in them.
 */
import type { ReactiveControllerHost } from 'lit'
import type { AppId } from '../apps/app-directory'
import { type InstrumentId, isInstrument } from '../apps/instrument-catalog'
import type { ProbeController } from '../camera/probe/probe-controller'
import { smallScreen } from './small-screen'
import type { StudioWindow } from './studio-window'
import { isToolApp, type ToolApp } from '../apps/tools/tool-catalog'

/** The windows that belong to the shell. When the one in front closes and no
 * app is open, the first of these that is open takes its place. */
const studioIds = ['timeline', 'input', 'color', 'mixer', 'explorer', 'macros'] as const
export type StudioId = (typeof studioIds)[number]
export type WindowId = StudioId | InstrumentId

/** Those of them that the Apps menu has as well, in its order. */
const inMenu = ['timeline', 'color', 'mixer', 'input'] as const satisfies readonly StudioId[]

const isStudio = (id: string): id is StudioId => (studioIds as readonly string[]).includes(id)

/** What the windows need from the app around them. */
export interface WindowShell extends ReactiveControllerHost {
  readonly canvas: HTMLCanvasElement
  readonly renderRoot: HTMLElement | DocumentFragment
  /** It steps aside for a window that would cover its aim. */
  readonly probe: Pick<ProbeController, 'purpose' | 'end'>
  /** Close the menu and show the controls. Windows are hidden without them. */
  showControls(): void
  /** Someone asked for this window. */
  opened(id: WindowId): void
  /** Someone closed it. */
  closed(id: WindowId): void
  /** Give the keyboard back to the button in the dock that opens this tool. */
  focusTool(id: ToolApp): void
}

export class WindowController {
  /** Apps, in the order they were opened. Every change makes a new set. */
  apps: ReadonlySet<InstrumentId> = new Set()
  private readonly studios = new Set<StudioId>()
  /** Escape closes this one, if it is open. */
  front: WindowId = 'macros'

  constructor(private readonly shell: WindowShell) {}

  isOpen(id: WindowId) {
    return isInstrument(id) ? this.apps.has(id) : this.studios.has(id)
  }

  /** The open ones that are in the Apps menu. */
  get listed() {
    return new Set<AppId>([...this.apps, ...inMenu.filter((id) => this.studios.has(id))])
  }

  /** The window that Escape closes. */
  get closable() {
    if (!this.apps.size && !this.studios.size) return undefined
    return this.isOpen(this.front) ? this.front : this.next
  }

  /** A pointer or the keyboard in a window brings it to the front. */
  readonly raise = ({ currentTarget }: Event) => {
    const { id } = currentTarget as HTMLElement
    if (id === this.front || !(isStudio(id) || isInstrument(id))) return
    this.front = id
    this.shell.requestUpdate()
  }

  /** Open an app, or bring it to the front. */
  showApp(id: InstrumentId) {
    const { shell } = this
    this.clearProbe()
    shell.showControls()
    this.apps = new Set(this.apps).add(id)
    this.front = id
    shell.opened(id)
    shell.requestUpdate()
    return this.unfold(id)
  }

  /** Open a window of the shell, or bring it to the front. */
  show(id: StudioId) {
    const { shell } = this
    if (this.studios.has(id)) {
      // It was there before the pick, which goes on beside it.
      if (smallScreen()) shell.probe.end()
      this.front = id
      shell.requestUpdate()
    } else this.toggle(id)
    return this.unfold(id)
  }

  /** Open or close a window of the shell, or close an app. */
  toggle(id: WindowId, focus = true) {
    const { shell } = this
    this.clearProbe()
    const opening = isStudio(id) && !this.studios.has(id)
    if (opening) {
      this.studios.add(id)
      this.front = id
      shell.opened(id)
      shell.showControls()
    } else {
      shell.closed(id)
      this.close(id)
    }
    shell.requestUpdate()
    if (focus) void shell.updateComplete.then(() => this.passFocus(id, opening))
  }

  /** Open or close one that nobody asked for. The keyboard stays where it is. */
  set(id: StudioId, open: boolean) {
    if (open) this.studios.add(id)
    else this.close(id)
  }

  /** On a small screen Explorer covers the falls. It makes way for what
   * happens there. */
  uncover() {
    if (!smallScreen() || !this.studios.has('explorer')) return
    this.close('explorer')
    this.shell.requestUpdate()
  }

  private close(id: WindowId) {
    if (isInstrument(id)) this.apps = new Set([...this.apps].filter((open) => open !== id))
    else this.studios.delete(id)
    if (this.front === id) this.front = this.next
  }

  /** The one that comes forward when the front one closes. */
  private get next(): WindowId {
    return [...this.apps].at(-1) ?? studioIds.find((id) => this.studios.has(id)) ?? 'macros'
  }

  /** A new window ends a pick. On a phone it covers the aim as well. */
  private clearProbe() {
    const { probe } = this.shell
    if (probe.purpose || smallScreen()) probe.end()
  }

  private panel(id: WindowId) {
    return this.shell.renderRoot.querySelector<StudioWindow>(`#${id}`)
  }

  private async unfold(id: WindowId) {
    await this.shell.updateComplete
    const panel = this.panel(id)
    await panel?.expand()
    return panel
  }

  /** The keyboard goes to the window in front. Without one it goes to the
   * button that this window came from. */
  private passFocus(id: WindowId, opening: boolean) {
    const { shell } = this
    if (!opening && isToolApp(id)) return shell.focusTool(id)
    const front = this.panel(this.front)
    if (front) return front.focusHandle()

    if (id !== 'macros' && id !== 'explorer') {
      const menu = shell.renderRoot.querySelector<HTMLElement>('instrument-menu')
      return menu?.focus({ preventScroll: true })
    }
    const launch = shell.renderRoot.querySelector(`studio-launch[kind=${id}]`)
    const button = launch?.shadowRoot?.querySelector('button')
    const target = button?.getClientRects().length ? button : shell.canvas
    target.focus({ preventScroll: true })
  }
}
