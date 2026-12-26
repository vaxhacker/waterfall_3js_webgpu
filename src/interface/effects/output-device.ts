import type { Settings } from '../../simulation/settings/settings'
import type { FallsAudio } from '../../simulation/sound/sound'
import { emit, SettingsPanel } from '../settings/fields'
import './device-strip'
import face from './output-device.css'

/** Device controls edit the authored frame. Meters can only inspect an
 * existing audio session and never start one to populate the display. */
export abstract class OutputDevice extends SettingsPanel {
  static override properties = { running: { type: Boolean }, base: { attribute: false } }
  static override styles = [...super.styles, face]
  declare running?: boolean
  declare base?: Settings
  protected audio?: FallsAudio

  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-audio', (audio: FallsAudio) => { this.audio = audio })
  }
}
