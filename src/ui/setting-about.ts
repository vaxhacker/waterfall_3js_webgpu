import { html, nothing, type PropertyDeclarations } from 'lit'
import { isMacro } from '../sim/macro-dials'
import { macroLabel } from '../sim/macros'
import { defaults, type Parameter, type Settings } from '../sim/settings'
import { advice } from './advice'
import { isChoice, isSwitch, isText, settingLabel } from './catalog'
import { emit, SettingsPanel, type Field } from './fields'
import { icon } from './icons'
import { studioBeats, studioOptions, studioValue } from './studio-options'
import { displayValue } from './parameter-help'
import { lfoColors, type ParameterRoutes } from './parameter-routes'
import { appPath, inspectorPath } from './paths'
import { besideSetting, movedBy, moversOf, shortLabel, type Mover } from './setting-facts'
import { jumpTo, settingPlace } from './setting-place'
import type { SettingChange } from './setting-row'
import './setting-jump'
import './tag-chips'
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
  }
  private get label() {
    const { field, base } = this
    return isMacro(field) ? macroLabel(base, field) : settingLabel(field)
  }
  // There is room here for the source buttons, so they need no opening. The
  // heading above shows the name and the marks.
  protected override get writtenDials() { return this.base }
  private editor() {
    const { field, settings, label } = this
    if (isText(field) || isChoice(field) || isSwitch(field)) return this.control(field)
    const key = field as Parameter
    if (studioBeats(key)) return this.beatStrip(key, label)
    if (studioOptions(key)) return this.indexed(key, label)
    return html`<flow-slider .param=${key} .label=${label} .value=${this.base[key]} .sources=${settings}
      .live=${settings[key] !== this.base[key] ? settings[key] : undefined}
      .mask=${settings.routes[key] ?? 0} .amounts=${settings.routeAmounts?.[key]}
      .ranges=${settings.routeRanges?.[key]}></flow-slider>`
  }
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
      <header><h3 tabindex="-1">${label}</h3>${isChoice(field) || isSwitch(field) || scale || studioOptions(field as Parameter) ? nothing : this.pin(field, label)}</header>
      ${settingPlace(field, base).window === 'explorer' ? nothing : html`<setting-jump .field=${field} .scene=${base} .label=${label}></setting-jump>`}
      <p>${advice[field]}</p>
      ${this.editor()}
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
