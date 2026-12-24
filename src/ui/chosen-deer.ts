import type { ReactiveController, ReactiveControllerHost } from 'lit'

const hosts = new Set<ReactiveControllerHost>()
let slot = 0

/** The deer that has the ring, on the map and in the scene. Whoever shows it
 * draws again when another one is chosen. */
export class ChosenDeer implements ReactiveController {
  constructor(private readonly host: ReactiveControllerHost) {
    host.addController(this)
  }
  hostConnected() { hosts.add(this.host) }
  hostDisconnected() { hosts.delete(this.host) }
  get slot() { return slot }
  set slot(next: number) {
    if (next === slot) return
    slot = next
    for (const host of hosts) host.requestUpdate()
  }
}
