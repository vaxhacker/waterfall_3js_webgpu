import type { ReactiveController, ReactiveControllerHost } from 'lit'

/** How many of the screen's pixels stand on one CSS pixel. A zoom or a move
 * to another screen updates the element, so it can draw itself sharp again. */
export class Density implements ReactiveController {
  private screen: MediaQueryList | undefined
  constructor(private readonly host: ReactiveControllerHost) {
    host.addController(this)
  }
  get now() {
    return Math.min(3, Math.max(1, devicePixelRatio))
  }
  private readonly changed = () => {
    this.watch()
    this.host.requestUpdate()
  }
  private watch() {
    this.screen?.removeEventListener('change', this.changed)
    this.screen = matchMedia(`(resolution: ${devicePixelRatio}dppx)`)
    this.screen.addEventListener('change', this.changed)
  }
  hostConnected() {
    this.watch()
  }
  hostDisconnected() {
    this.screen?.removeEventListener('change', this.changed)
  }
}
