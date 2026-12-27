import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { isMacro } from '../sim/macro-dials'
import { assignable } from '../sim/destinations'
import { slideHolds, slideIdles } from '../sim/rock-slide'
import { quickSource } from './quick-source'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { settingLabel } from './catalog'
import { emit, SettingsPanel, type Field } from './fields'
import './control-path'
import './setting-marks'
import './tag-chips'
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
  return wiring.some((part) => a[part] !== b[part] && a[part]?.[key] !== b[part]?.[key])
}

/** One setting away from its panel: the usual control with what it needs to
 * be found again. Values, tags and changes come in as properties. The row
 * keeps nothing.
 *
 * @fires everything the control does: tune, map-lfo, route-amount, pin-setting
 * @fires edit-tags, reset-setting the field
 * @fires pick-tag a tag shown under the control
 * @fires open-section and the open events of control-path
 */
export class SettingRow extends SettingsPanel {
  static override properties: PropertyDeclarations = {
    authored: { attribute:false },
    field: {},
    path: {},
    located: { type: Boolean },
    unnamed: { type: Boolean, reflect: true },
    inline: { type: Boolean, reflect: true },
    inactive: {},
    tags: { attribute: false },
    change: { attribute: false },
    selected: { type: Boolean },
  }
  static override styles = [...super.styles, controlStack, styles]
  declare authored?: Settings
  protected override get pinnedBase() { return this.pins?.includes(this.field) ? this.authored : undefined }
  declare field: Field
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
  declare inactive?: 'macro' | 'insert'
  declare tags: readonly string[]
  declare change?: SettingChange | undefined
  /** It is the one in use. See setting-marks. */
  declare selected: boolean

  constructor() {
    super()
    this.path = ''
    this.located = this.unnamed = this.inline = this.selected = false
    this.tags = []
  }
  // Live values arrive on every frame. Only this setting matters here.
  protected override shouldUpdate(changed: PropertyValues<this>) {
    const before = changed.get('settings')
    if (this.hasUpdated && changed.size === 1 && before && !moved(before, this.settings, this.field)) return false
    return super.shouldUpdate(changed)
  }
  // The row draws its own marks, so it does not ask for the view's.
  protected override findMarks() {
    return undefined
  }
  private get shortcut() {
    const key = this.field as Parameter
    return this.pins?.includes(key) && !this.inline && !this.inactive && Object.hasOwn(controls,key)
      && assignable(key) && !slideHolds(key,this.settings) && !slideIdles(key,this.settings)
      ? quickSource(key,settingLabel(key),this.settings) : nothing
  }
  protected override pin(field: Field, label: string) {
    if (this.inline) return super.pin(field, label)
    return html`<span class="beside">${this.unnamed ? this.shortcut : nothing}<setting-marks .scene=${this.settings} .field=${field} .label=${label} .tags=${this.tags}
      ?selected=${this.selected}></setting-marks>${super.pin(field, label)}</span>`
  }
  private readonly reset = () => {
    // This button goes away with the change. Keep the keyboard on the row.
    const control = this.renderRoot.querySelector('flow-slider, flow-select')
    const target = control?.shadowRoot?.querySelector<HTMLElement>('input, select') ?? this.renderRoot.querySelector<HTMLElement>('[data-setting]')
    target?.focus({ preventScroll: true })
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
    if (!inactive) return this.control(field)
    if (!change && !tags.length && !this.pins?.includes(field)) return nothing
    const label = settingLabel(field)
    return html`<div class="change"><small>${label}${inactive === 'macro' ? ' · unassigned' : ''}</small>${this.pin(field, label)}</div>`
  }
  protected override render() {
    const { field, change, tags, inactive } = this
    const body = html`${this.savedControl()}${change ? this.changed(change) : nothing}
      ${tags.length ? html`<tag-chips verb="Show settings tagged" .tags=${tags}></tag-chips>` : nothing}`
    const picker = !this.located && !this.unnamed ? this.shortcut : nothing
    if (picker !== nothing) return html`
      <div class="source-line"><control-path .scene=${this.settings} .field=${field} .path=${this.path}></control-path>
        ${picker}</div>${body}`
    return this.located || this.inline ? body : html`<control-path .scene=${this.settings} .field=${field} .path=${this.path} .preview=${inactive === 'insert'}>${body}</control-path>`
  }
}
customElements.define('setting-row', SettingRow)
