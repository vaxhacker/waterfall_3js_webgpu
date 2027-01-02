import type { ParameterRoutes } from '@waterfallsim/studio/ui/parameter-routes'
import { keyed } from 'lit/directives/keyed.js'
import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { isMacro } from '@waterfallsim/studio/scene/macro-dials'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import { beatTime, studioBeats } from '@waterfallsim/studio/ui/studio-options'
import { mistClockChanged } from '@waterfallsim/studio/ui/mistbank-clock'
import { emit, SettingsPanel, type Field } from '@waterfallsim/studio/ui/fields'
import { inactiveSetting } from '@waterfallsim/studio/ui/setting-availability'
import { readFeed, type SettingFeed } from '@waterfallsim/studio/ui/setting-feed'
import '@waterfallsim/studio/ui/control-path'
import '@waterfallsim/studio/ui/setting-marks'
import '@waterfallsim/studio/ui/tag-chips'
import controlStack from './styles/control-stack.css'
import styles from './styles/setting-row.css'

/** How a setting differs from the scene it came from, in words. */
export interface SettingChange {
  readonly was: string
  readonly now: string
  /** Its automation differs. The value may be the same. */
  readonly rewired: boolean
}

const wiring = ['routes', 'routeAmounts', 'routeRanges', 'chainLanes'] as const
/** Whether a control of this setting would look different. */
export function moved(a: Settings, b: Settings, field: Field) {
  if (a[field] !== b[field] || isMacro(field)) return true
  const key = field as Parameter
  // The sounding gap can change when only tempo, offset or sync changes.
  const scale = studioBeats(key)
  if (scale && beatTime(key, scale, a) !== beatTime(key, scale, b)) return true
  if (mistClockChanged(key, a, b)) return true
  return wiring.some((part) => a[part] !== b[part] && a[part]?.[key] !== b[part]?.[key])
}

/** One setting away from its panel: the usual control with what it needs to
 * be found again. Values, tags and changes come in as properties. The row
 * keeps nothing.
 *
 * @fires everything the control does: tune, map-lfo, route-amount, pin-setting
 * @fires edit-tags, reset-setting the field
 * @fires prepare-spheres when the count control appears
 * @fires pick-tag a tag shown under the control
 * @fires open-section and the open events of control-path
 */
export class SettingRow extends SettingsPanel {
  static override properties: PropertyDeclarations = {
    field: {},
    alias: {},
    feed: { attribute: false },
    base: { attribute: false },
    path: {},
    located: { type: Boolean },
    unnamed: { type: Boolean, reflect: true },
    inline: { type: Boolean, reflect: true },
    hostMarks: { type: Boolean },
    inactive: {},
    tags: { attribute: false },
    change: { attribute: false },
    selected: { type: Boolean },
  }
  static override styles = [...super.styles, controlStack, styles]
  declare field: Field
  declare alias?: string
  /** A compact row can follow live edits without redrawing its parent tree. */
  declare feed?: SettingFeed
  declare base?: Settings
  /** Where the setting lives. */
  declare path: string
  /** The row is already in that place. Leave out the line that names it. */
  declare located: boolean
  /** Something right above already shows the name. It stays the control's
   * name for assistive technology. */
  declare unnamed: boolean
  /** On one line, without the path and the tags. For a place that shows the
   * name in front of it. */
  declare inline: boolean
  /** The embedding editor owns its address, tags, pin and jump target. */
  declare hostMarks: boolean
  declare inactive?: 'macro' | 'insert' | undefined
  declare tags: readonly string[]
  declare change?: SettingChange | undefined
  /** It is the one in use. See setting-marks. */
  declare selected: boolean

  private observed?: Field
  constructor() {
    super()
    this.path = ''
    this.located = this.unnamed = this.inline = this.hostMarks = this.selected = false
    this.tags = []
    readFeed(this, ({ base, settings }) => {
      if (!base || !settings || !this.field) return
      if (this.field === this.observed && base === this.base && this.settings && !moved(this.settings, settings, this.field)) return
      this.observed = this.field
      this.base = base
      this.settings = settings
      this.inactive = inactiveSetting(base, this.field)
    })
  }
  protected override get writtenDials() { return this.base ?? super.writtenDials }
  protected override get directEdits() { return !!this.feed }
  // Live values arrive on every frame. Only this setting matters here.
  protected override shouldUpdate(changed: PropertyValues<this>) {
    const before = changed.get('settings')
    if (this.hasUpdated && changed.size === 1 && before && !moved(before, this.settings, this.field)
      && (this.base ?? this.writtenFor(before))[this.field] === this.writtenDials[this.field]) return false
    return super.shouldUpdate(changed)
  }
  protected override updated(changed: PropertyValues<this>) {
    super.updated(changed)
    if (changed.has('field') && this.field === 'orbCount') emit(this, 'prepare-spheres', undefined)
  }
  // The row draws its own marks, so it does not ask for the view's.
  protected override findMarks() {
    return undefined
  }
  protected override pin(field: Field, label: string) {
    if (this.hostMarks) return nothing
    if (this.inline || this.feed) return super.pin(field, label)
    return html`<span class="beside"><setting-marks .scene=${this.settings} .field=${field} .label=${label} .tags=${this.tags}
      ?selected=${this.selected}></setting-marks>${super.pin(field, label)}</span>`
  }
  // A menu, dial or radio group can put the setting on its own active
  // input. Look one shadow root down, only when someone presses Reset.
  private markedInput() {
    const selector = `[data-setting="${this.field}"]`
    const direct = this.renderRoot.querySelector<HTMLElement>(selector)
    if (direct) return direct
    for (const child of this.renderRoot.querySelectorAll('*')) {
      const input = child.shadowRoot?.querySelector<HTMLElement>(selector)
      if (input) return input
    }
    return
  }
  openAmount(bit: number) {
    return this.renderRoot.querySelector<ParameterRoutes>('flow-slider, parameter-routes')?.openAmount(bit)
  }
  override focus(options?: FocusOptions) {
    const control = this.renderRoot.querySelector('flow-slider, flow-select, beat-strip, precise-value, gate-steps, .mist-feel picture-choice')
    const target = control?.shadowRoot?.querySelector<HTMLElement>('input, select, [data-entry], [aria-checked="true"]') ?? this.markedInput()
    target?.focus(options)
  }
  private readonly reset = () => {
    // This button goes away with the change. Keep the keyboard on the row.
    this.focus({ preventScroll: true })
    emit(this, 'reset-setting', this.field)
  }
  private changed({ was, now, rewired }: SettingChange) {
    return html`<div class="change">
      <small>${was === now ? 'Same value, different automation' : html`<s>${was}</s> → <b>${now}</b>${rewired ? ' and automation' : nothing}`}</small>
      <button type="button" aria-description="Return to the value in the loaded scene."
        @click=${this.reset}>Reset</button>
    </div>`
  }
  // A saved pin or edit can outlive the assignment. Keep the actions that
  // still work without suggesting a slider will affect the output.
  private savedControl() {
    const { field, change, tags, inactive } = this
    if (!inactive) return this.control(field, this.alias)
    if (this.feed) {
      const name = this.alias || settingLabel(field)
      return html`<div class="toggle-row"><span class="field-name">${name}</span><output aria-label=${name}>—</output></div>`
    }
    if (!change && !tags.length && !this.pins?.includes(field)) return nothing
    const label = settingLabel(field)
    return html`<div class="change"><small>${label}${inactive === 'macro' ? ' · unassigned' : ''}</small>${this.pin(field, label)}</div>`
  }
  protected override render() {
    const { field, change, tags, inactive } = this
    if (!field || !this.settings) return nothing
    if (this.feed) {
      if (!this.feed.base || !this.feed.settings) return nothing
      return keyed(this.feed, this.savedControl())
    }
    const body = html`${this.savedControl()}${change ? this.changed(change) : nothing}
      ${tags.length ? html`<tag-chips verb="Show settings tagged" .tags=${tags}></tag-chips>` : nothing}`
    return this.located || this.inline ? body : html`<control-path .scene=${this.settings} .field=${field} .path=${this.path} .preview=${inactive === 'insert'}>${body}</control-path>`
  }
}
customElements.define('setting-row', SettingRow)
