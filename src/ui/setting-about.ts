import { html, nothing, type PropertyDeclarations } from 'lit'
import { isMacro } from '@waterfallsim/studio/scene/macro-dials'
import { macroLabel } from '@waterfallsim/studio/scene/macros'
import { defaults, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import { emit, SettingsPanel, type Field } from '@waterfallsim/studio/ui/fields'
import { icon } from '@waterfallsim/studio/ui/icons'
import { studioBeats, studioValue } from '@waterfallsim/studio/ui/studio-options'
import { displayValue } from '@waterfallsim/studio/ui/parameter-help'
import { lfoColors, type ParameterRoutes } from '@waterfallsim/studio/ui/parameter-routes'
import { appPath, inspectorPath } from '@waterfallsim/studio/ui/paths'
import { besideSetting, movedBy, moversOf, shortLabel, type Mover } from '@waterfallsim/studio/ui/setting-facts'
import { jumpTo, settingPlace } from '@waterfallsim/studio/ui/setting-place'
import type { SettingChange } from '@waterfallsim/studio/ui/setting-row'
import '@waterfallsim/studio/ui/setting-jump'
import '@waterfallsim/studio/ui/tag-chips'
import styles from './styles/setting-about.css'

const nearby = 6

/** Everything about one setting: where it lives, what it does, its values,
 * what moves it, its tags and its neighbors. It works in any panel and keeps
 * nothing.
 *
 * @fires everything the control does: tune, map-lfo, route-amount, pin-setting
 * @fires reset-setting the field
 * @fires choose-setting another field
 * @fires pick-tag a tag
 * @fires the open events of setting-jump
 */
export class SettingAbout extends SettingsPanel {
  static override properties: PropertyDeclarations = {
    field: {},
    base: { attribute: false },
    origin: { attribute: false },
    tags: { attribute: false },
    change: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare field: Field
  /** Authored values. `settings` adds automation. */
  declare base: Settings
  /** The scene as it was loaded. */
  declare origin: Settings
  declare tags: readonly string[]
  declare change?: SettingChange | undefined

  constructor() {
    super()
    this.tags = []
    this.compactSliders = false
  }
  private get label() {
    const { field, base } = this
    return isMacro(field) ? macroLabel(base, field) : settingLabel(field)
  }
  // The heading owns the pin. Keep the source buttons open for the mover list.
  protected override pin() { return nothing }
  protected override get writtenDials() { return this.base }

  private readonly reset = () => {
    this.renderRoot.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true })
    emit(this, 'reset-setting', this.field)
  }
  private edit(mover: Mover) {
    if (mover.kind === 'px24') emit(this, 'open-instrument', 'px24')
    else if (mover.kind === 'octopus') jumpTo(this, this.field, 'octopus')
    else if (mover.kind === 'macro') jumpTo(this, mover.key)
    else void this.renderRoot.querySelector<ParameterRoutes>('flow-slider, parameter-routes')?.openAmount(mover.bit)
  }
  private mover(mover: Mover) {
    const { kind, name, detail } = mover
    const color = kind === 'lfo' ? lfoColors[mover.channel] : kind === 'sidechain' ? '#fa91bc' : 'var(--aqua)'
    return html`<li><button type="button" class="mover" data-kind=${kind} style=${`--signal:${color}`}
      aria-description=${kind === 'px24' ? 'Open the step sequencer.' : kind === 'octopus' ? 'Edit this arm in Octopus.' : kind === 'macro' ? 'Open this macro.' : 'Edit its amount and range.'}
      @click=${() => this.edit(mover)}><b>${name}</b><small>${detail}</small>${icon(kind === 'macro' || kind === 'px24' || kind === 'octopus' ? 'open' : 'math', 14)}</button></li>`
  }
  private choices(title: string, fields: readonly Field[], limit = nearby) {
    if (!fields.length) return nothing
    const more = fields.length - limit
    return html`<h4>${title}</h4><div class="near">${fields.slice(0, limit).map((key) => html`<button type="button"
        aria-label=${settingLabel(key)} @click=${() => emit(this, 'choose-setting', key)}>${shortLabel(key)}</button>`)}
      ${more > 0 ? html`<small>and ${more} more</small>` : nothing}</div>`
  }
  protected override render() {
    const { field, base, origin, tags, change, label } = this
    const movers = moversOf(base, field)
    const reading = this.settings[field]
    const scale = studioBeats(field as Parameter)
    const live = reading !== base[field] && typeof reading === 'number'
      ? studioValue(field, scale?.stepsPerBeat ? reading : Math.round(reading)) : undefined
    return html`<small class="place" dir="auto">${appPath(inspectorPath(field, base.riverLinked, base.riverEnabled))}</small>
      <header><h3 tabindex="-1">${label}</h3>${super.pin(field, label)}</header>
      ${settingPlace(field, base).window === 'explorer' ? nothing : html`<setting-jump .field=${field} .scene=${base} .label=${label}></setting-jump>`}
      <p>${advice[field]}</p>
      ${this.control(field, label)}
      <dl>${live ? html`<dt>Live</dt><dd>${live}</dd>` : nothing}
        <dt>This scene</dt><dd>${studioValue(field, origin[field]) ?? displayValue(field, origin[field])}</dd>
        <dt>Default</dt><dd>${studioValue(field, defaults[field]) ?? displayValue(field, defaults[field])}</dd></dl>
      ${change ? html`<button type="button" class="back" @click=${this.reset}>${icon('reset', 14)}
        ${change.was === change.now ? 'Restore its automation' : `Back to ${change.was}`}</button>` : nothing}
      ${movers.length ? html`<h4>Moved by</h4><ul>${movers.map((mover) => this.mover(mover))}</ul>` : nothing}
      ${this.choices('Moves', movedBy(base, field), Infinity)}
      ${tags.length ? html`<h4>Tags</h4><tag-chips verb="Show settings tagged" .tags=${tags}></tag-chips>` : nothing}
      ${this.choices('In the same folder', besideSetting(field))}`
  }
}
customElements.define('setting-about', SettingAbout)
