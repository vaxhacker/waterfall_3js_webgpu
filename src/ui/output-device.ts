import type { Settings } from '../sim/settings'
import type { FallsAudio } from '../sim/sound'
import type { Broadcast } from './broadcast'
import { emit, SettingsPanel } from './fields'
import './device-strip'
import face from './styles/output-device.css'

/** Device controls edit the authored frame. Meters can only inspect an
 * existing audio session and never start one to populate the display. */
export abstract class OutputDevice extends SettingsPanel {
  static override properties = { running: { type: Boolean }, base: { attribute: false } }
  static override styles = [...super.styles, face]
  declare running?: boolean
  declare base?: Settings
  protected audio?: FallsAudio
  protected broadcast: Broadcast | undefined

  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-audio', (audio: FallsAudio, broadcast?: Broadcast) => {
      this.audio = audio
      this.broadcast = broadcast
    })
  }
}
