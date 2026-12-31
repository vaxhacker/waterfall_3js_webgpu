// What every view of the running song shares: it follows one transport, and it
// lets go of it when the view is closed or gets another one.

import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import { LitElement, type ReactiveControllerHost } from 'lit'

/** Share the host clock across windows. Rebuild templates on transport or
 * project changes. Ticks only repaint a cursor or meter on the mounted view. */
export function bindTransportDisplay(
  host: ReactiveControllerHost & HTMLElement & { transport: MusicTransport },
  paint: () => void,
  observeOutput = false,
) {
  let clock: MusicTransport | undefined
  const refresh = () => host.requestUpdate()
  const bind = (next: MusicTransport | undefined) => {
    if (clock === next) return
    clock?.removeEventListener('tick', paint)
    clock?.removeEventListener('change', refresh)
    if (observeOutput) clock?.midi.removeEventListener('change', refresh)
    clock?.project.removeEventListener('change', refresh)
    clock?.project.removeEventListener('audio-name', refresh)
    clock?.project.sequence.removeEventListener('channel-name', refresh)
    clock?.project.sequence.removeEventListener('signature', refresh)
    clock?.project.chain.removeEventListener('request', refresh)
    clock = next
    clock?.addEventListener('tick', paint)
    clock?.addEventListener('change', refresh)
    if (observeOutput) clock?.midi.addEventListener('change', refresh)
    clock?.project.addEventListener('change', refresh)
    clock?.project.addEventListener('audio-name', refresh)
    clock?.project.sequence.addEventListener('channel-name', refresh)
    clock?.project.sequence.addEventListener('signature', refresh)
    clock?.project.chain.addEventListener('request', refresh)
  }
  host.addController({
    hostConnected() {
      bind(host.transport)
      // A detached window may have missed play, pause or a project replacement.
      refresh()
    },
    hostUpdate() {
      if (host.isConnected) bind(host.transport)
    },
    hostUpdated() {
      if (clock) paint()
    },
    hostDisconnected() {
      bind(undefined)
    },
  })
}

/** A view of one transport. It is drawn again when the song or the transport
 * changes, and only `paint` runs on every tick. */
export abstract class ClockPanel extends LitElement {
  static override properties = { transport: { attribute: false } }
  declare transport: MusicTransport
  protected abstract paint(): void
  constructor(observeOutput = false) {
    super()
    bindTransportDisplay(this, () => this.paint(), observeOutput)
  }
}
