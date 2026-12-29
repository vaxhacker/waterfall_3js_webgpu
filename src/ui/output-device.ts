import type { RackAudio } from '@waterfallsim/studio/scene/sound'
import { html } from 'lit'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { effectPower } from '@waterfallsim/studio/ui/device-power'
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
  // The switch restores the saved state. The adjacent routing button
  // always edits the same parameter, even during live automation.
  protected bypassSwitch(field: Parameter, label: string, hint: string) {
    return html`
      ${effectPower({ settings: this.writtenDials, field, label, hint })}
      ${this.routing(field, `${label} bypass`)}
    `
  }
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
