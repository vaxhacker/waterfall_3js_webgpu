import type { Settings } from '../sim/settings'
import { RackConnection } from './rack-audio'
import { SettingsPanel } from './fields'
import './device-strip'
import face from './styles/output-device.css'

/** Device controls edit the authored frame. Meters can only inspect an
 * existing audio session and never start one to populate the display. */
export abstract class OutputDevice extends SettingsPanel {
  static override properties = { running: { type: Boolean }, base: { attribute: false } }
  static override styles = [...super.styles, face]
  declare running?: boolean
  declare base?: Settings
  private readonly port = new RackConnection(this)
  protected get audio() { return this.port.current }
}
