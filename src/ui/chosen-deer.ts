import type { ReactiveController, ReactiveControllerHost } from 'lit'

/** A spot on the ground, in meters. */
export interface Place { readonly x: number, readonly z: number }
const hosts = new Set<ReactiveControllerHost>()
let slot = 0, hand: Place | undefined
const tell = () => { for (const host of hosts) host.requestUpdate() }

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
    tell()
  }
  /** Where a hand is dragging it, which can be a place that carries no deer. */
  get hand() { return hand }
  set hand(next: Place | undefined) {
    if (next === hand) return
    hand = next
    tell()
  }
}
