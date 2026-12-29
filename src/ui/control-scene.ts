import type { ReactiveControllerHost } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'

const request = 'get-control-scene'
type Control = { scene?: object | undefined }

/** A nested editor can be many shadow roots away from the shell. Subscribe
 * once, so a cut reaches even a folded rack or an unchanged Explorer row.
 * A control with an explicit visit continues to follow its own editor. */
export class ControlScene {
  private readonly controls = new Set<Control>()
  private readonly written = new WeakMap<Settings, Settings>()
  private visit: object | undefined

  constructor(shell: EventTarget) {
    shell.addEventListener(request, event => {
      event.stopPropagation()
      ;(event as CustomEvent<(scene: ControlScene) => void>).detail(this)
    })
  }
  static find(element: Element) {
    let found: ControlScene | undefined
    emit(element, request, (scene: ControlScene) => { found = scene })
    return found
  }
  /** Follow the surrounding editor for the lifetime of this connection.
   * A panel showing the other deck supplies its own visit instead. */
  static connect(host: Element & ReactiveControllerHost & Control) {
    let leave: (() => void) | undefined
    host.addController({
      hostConnected() {
        if (!host.scene) leave = ControlScene.find(host)?.follow(host)
      },
      hostDisconnected() {
        leave?.()
        leave = undefined
      },
    })
  }
  follow(control: Control) {
    this.controls.add(control)
    control.scene = this.visit
    return () => {
      if (this.controls.delete(control) && control.scene === this.visit) control.scene = undefined
    }
  }
  get current() { return this.visit }
  load(visit: object | undefined) {
    if (this.visit === visit) return
    const previous = this.visit
    this.visit = visit
    for (const control of this.controls) {
      if (control.scene && control.scene !== previous) this.controls.delete(control)
      else control.scene = visit
    }
  }

  // Pair only the exact samples the shell handed its editors. A panel's
  // own defaults or camera positions must remain valid starting points.
  sample(live: Settings, base: Settings) {
    if (live !== base) this.written.set(live, base)
    else this.written.delete(live)
    return live
  }
  base(live: Settings) { return this.written.get(live) ?? live }
}
