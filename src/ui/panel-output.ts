import type { ReactiveController } from 'lit'
import type { FallsAudio } from '../sim/sound'
import { BroadcastWatch, type Broadcast } from './broadcast'
import { emit } from './events'
import type { SettingsPanel } from './fields'

type Destination = 'speakers' | 'stream' | undefined

/** The speaker fader can be down while the instrument is on the air.
 * Read the live destinations without changing the scene or starting audio. */
export class PanelOutput implements ReactiveController {
  private air: Broadcast | undefined
  private shown: Destination
  constructor(
    private readonly panel: SettingsPanel & { running?: boolean },
    private readonly attach?: (audio: FallsAudio) => void,
  ) {
    panel.addController(this)
    new BroadcastWatch(panel, () => panel.running === false ? undefined : this.air, () => {
      // Most ON AIR changes only refresh the meters.
      if (this.destination !== this.shown) panel.requestUpdate()
    })
  }
  hostConnected() {
    this.air = undefined
    // A passive instrument panel never asks for the audio engine.
    if (this.attach) emit(this.panel, 'get-audio', this.attach)
    emit(this.panel, 'get-broadcast', (air: Broadcast) => { this.air = air })
    if (this.destination !== this.shown) this.panel.requestUpdate()
  }
  hostUpdate() { this.shown = this.destination }
  get destination(): Destination {
    const air = this.air
    const split = air?.active && air.streamLevel !== undefined
    if (this.panel.settings?.audioLevel && !(split && air.speakersMuted)) return 'speakers'
    return split && air.sound && air.streamLevel ? 'stream' : undefined
  }
  muteReason(label = 'Master level at zero') {
    return this.panel.settings.audioLevel ? 'Outputs muted' : label
  }
  get notice() {
    if (!this.destination) return this.muteReason('Master at zero')
    return this.destination === 'stream' ? 'Stream only' : ''
  }
}
