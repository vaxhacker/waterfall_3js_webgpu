import type { RackAudio } from '@waterfallsim/studio/scene/sound'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { RackConnection } from '@waterfallsim/studio/ui/rack-audio'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import '@waterfallsim/studio/ui/device-strip'
import face from './styles/output-device.css'

/** Device controls edit the authored frame. Meters can only inspect an
 * existing audio session and never start one to populate the display. */
export abstract class OutputDevice extends SettingsPanel {
  static override properties = { running: { type: Boolean }, base: { attribute: false } }
  static override styles = [...super.styles, face]
  declare running?: boolean
  declare base?: Settings
  protected override get writtenDials() { return this.base ?? super.writtenDials }
  private readonly port = new RackConnection(this)
  // An isolated device can receive a live insert directly, including
  // after it mounts. A normal rack follows its panel's selected bank.
  private supplied: RackAudio | undefined
  protected get audio() { return this.supplied ?? this.port.current }
  protected set audio(value: RackAudio | undefined) {
    if (value === this.supplied) return
    this.supplied = value
    this.requestUpdate()
  }
}
