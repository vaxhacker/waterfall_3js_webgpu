import type { ReactiveController, ReactiveControllerHost } from 'lit'

/** A spot on the ground, in meters. */
export interface Place { readonly x: number, readonly z: number }

/** The one of several that has the ring. */
export interface Choice {
  readonly hosts: Set<ReactiveControllerHost>
  slot: number
}
export const choice = (): Choice => ({ hosts: new Set(), slot: 0 })

/** Shares a choice between the map and the window around it.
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
}
