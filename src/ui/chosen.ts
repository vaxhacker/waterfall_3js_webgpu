import type { ReactiveController, ReactiveControllerHost } from 'lit'

/** A spot on the ground, in meters. */
export interface Place { readonly x: number, readonly z: number }

/** The one of several that has the ring, and where a hand is dragging it. */
export interface Choice {
  readonly hosts: Set<ReactiveControllerHost>
  slot: number
  hand?: Place | undefined
}
export const choice = (): Choice => ({ hosts: new Set(), slot: 0 })

/** Shares a choice between the map, the window around it and the scene.
 * Whoever shows it draws again when another one is chosen. */
export abstract class Chosen implements ReactiveController {
  protected constructor(private readonly host: ReactiveControllerHost, private readonly choice: Choice) {
    host.addController(this)
  }
  hostConnected() { this.choice.hosts.add(this.host) }
  hostDisconnected() { this.choice.hosts.delete(this.host) }
  private tell() { for (const host of this.choice.hosts) host.requestUpdate() }
  get slot() { return this.choice.slot }
  set slot(next: number) {
    if (next === this.choice.slot) return
    this.choice.slot = next
    this.tell()
  }
  /** Where a hand is dragging it, which can be a place that carries nothing. */
  get hand() { return this.choice.hand }
  set hand(next: Place | undefined) {
    if (next === this.choice.hand) return
    this.choice.hand = next
    this.tell()
  }
}
