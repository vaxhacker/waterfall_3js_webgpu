import type { ReactiveController } from 'lit'
import { BroadcastWatch, type Broadcast } from '@waterfallsim/studio/ui/broadcast'
import { emit } from '@waterfallsim/studio/ui/events'
import type { SettingsPanel } from '@waterfallsim/studio/ui/fields'

type Destination = 'speakers' | 'stream' | undefined

/** The speaker fader can be down while the instrument is on the air.
 * Read the live destinations without changing the scene or starting audio. */
export class PanelOutput implements ReactiveController {
  private air: Broadcast | undefined
  private shown: Destination
  constructor(
    private readonly panel: SettingsPanel & { running?: boolean },
    private readonly read = () => panel.settings,
  ) {
    panel.addController(this)
    new BroadcastWatch(panel, () => panel.running === false ? undefined : this.air, () => {
      // Most ON AIR changes only refresh the meters.
      if (this.destination !== this.shown) panel.requestUpdate()
    })
  }
  hostConnected() {
    emit(this.panel, 'get-broadcast', (air: Broadcast) => { this.air = air })
    // The first read can be inside render, after hostUpdate has run.
    const previous = this.shown
    this.shown = this.destination
    if (this.shown !== previous) this.panel.requestUpdate()
  }
  hostDisconnected() { this.air = undefined }
  hostUpdate() { this.shown = this.destination }
  get destination(): Destination {
    const air = this.air
    const split = air?.active && air.streamLevel !== undefined
    if (this.read()?.audioLevel && !(split && air.speakersMuted)) return 'speakers'
    return split && air.sound && air.streamLevel ? 'stream' : undefined
  }
  muteReason(label = 'Master level at zero') {
    return this.read().audioLevel ? 'Outputs muted' : label
  }
  get notice() {
    if (!this.destination) return this.muteReason('Master at zero')
    return this.destination === 'stream' ? 'Stream only' : ''
  }
}
