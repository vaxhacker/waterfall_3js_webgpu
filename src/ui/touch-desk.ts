import { nothing, type ReactiveController, type ReactiveElement } from 'lit'
import { cache } from 'lit/directives/cache.js'
import type { FreeArea } from '../sim/free-view'
import { layout } from './layout'
import { windowDesk } from './window-desk'

interface Shell<Id extends string> {
  /** Close a window that another one replaces. */
  close(id: string): void
  /** Which of them can be kept for later. */
  keeps(id: string): id is Id
  free(area: FreeArea | undefined): void
  undo(): void
  readonly canUndo: boolean
}

/** So many apps wait out of sight on a phone, with their page and place. */
const waiting = 3

/** The app's side of the docked windows on a touch screen: one app at a time
 * on a phone, the way back to the last few, and room for the falls. */
export class TouchDesk<Id extends string> implements ReactiveController {
  private kept: Id[] = []
  private attached = false

  constructor(private readonly host: ReactiveElement, private readonly shell: Shell<Id>) {
    host.addController(this)
    host.addEventListener('undo-edit', () => shell.undo())
    host.addEventListener('swap-sides', () => windowDesk(host.renderRoot as ShadowRoot).swap())
  }
  hostUpdated() {
    const { shell } = this
    if (layout() === 'desktop' && !this.attached) return
    const desk = windowDesk(this.host.renderRoot as ShadowRoot)
    desk.undoable = shell.canUndo
    if (this.attached) return
    this.attached = true
    desk.attach({
      leave: (ids) => {
        if (layout() === 'phone') this.kept = [...this.kept, ...ids.filter(shell.keeps)].slice(-waiting)
        for (const id of ids) shell.close(id)
      },
      free: (box) => shell.free(box && {
        left: box.left / innerWidth, top: box.top / innerHeight, right: box.right / innerWidth, bottom: box.bottom / innerHeight,
      }),
    })
  }
  /** The open apps, and before them those that wait. */
  apps(open: ReadonlySet<Id>): Iterable<Id> {
    if (!this.kept.length) return open
    // The Close button of an app that came back closes it for good.
    this.kept = this.kept.filter((id) => !open.has(id))
    return [...this.kept, ...open]
  }
  /** Keeps a closed window on a phone, where another one may have replaced it. */
  hold(window: unknown) {
    return layout() === 'phone' ? cache(window) : window
  }
  /** A window of `apps`. One that waits is not on the page. */
  app(open: boolean, window: () => unknown) {
    return cache(open ? window() : nothing)
  }
}
