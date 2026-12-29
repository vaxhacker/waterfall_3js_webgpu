import { html, LitElement, type PropertyDeclarations } from 'lit'
import { appIcon, ownerIcon } from '@waterfallsim/studio/ui/app-activity'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { icon } from '@waterfallsim/studio/ui/icons'
import { appPath, pathFor, pathWindow } from '@waterfallsim/studio/ui/paths'
import { jumpTo, settingPlace, type SettingPlace } from '@waterfallsim/studio/ui/setting-place'
import focus from './styles/focus.css'
import styles from './styles/setting-jump.css'

const placeIcon = ({ app, window }: Partial<SettingPlace>) =>
  !window || window === 'explorer' ? icon('explorer', 14) : app ? appIcon(app, 14) : icon(window === 'mix' ? 'swap' : 'sliders', 14)

/** Opens a setting where it lives, with a ring around its control. As a
 * button it names the window, `compact` is an icon for a row, and `trail` is
 * the whole path as a link. The path of a folder leads to that folder. With
 * `explorer` it opens the setting in its Explorer folder instead.
 *
 * @fires open-apps, open-color, open-explorer, open-input, open-macros,
 *   open-mix or open-mixer the field
 * @fires open-section the field, from the path of a folder
 */
export class SettingJump extends LitElement {
  static override properties: PropertyDeclarations = {
    field: {},
    path: {},
    scene: { attribute: false },
    label: {},
    look: { reflect: true },
    preview: { type: Boolean },
    unreached: { type: Boolean },
    explorer: { type: Boolean },
  }
  static override styles = [focus, styles]
  declare field: Field | undefined
  /** The path to show as a trail, if it is not the usual one. */
  declare path?: string | undefined
  /** A few settings belong to another app while its effect is on. */
  declare scene?: Settings | undefined
  /** The setting's name, if it goes by another one here. */
  declare label?: string | undefined
  declare look: 'button' | 'compact' | 'trail'
  /** The effect is not in use. Its window only shows what it would do. */
  declare preview: boolean
  /** Leave it out of the Tab order, for a row that has a key for it. */
  declare unreached: boolean
  declare explorer: boolean

  constructor() {
    super()
    this.look = 'button'
    this.preview = this.unreached = this.explorer = false
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector('button')?.focus(options)
  }
  private readonly go = () => {
    if (!this.field) return
    if (this.explorer) emit(this, 'open-explorer', this.field)
    else jumpTo(this, this.field)
  }
  private trail(field: Field, label: string) {
    const { preview } = this
    const own = pathFor(field, this.scene)
    const path = this.path === pathFor(field) ? own : this.path ?? own
    const place = appPath(path)
    const go = pathWindow(path) ? this.go : () => emit(this, 'open-section', field)
    return html`<button type="button" class="path" dir="auto" aria-label="${place} · ${preview ? 'not in use' : label}"
      aria-description=${preview ? 'Preview this effect in the mixer without adding it.' : `Open ${label} in ${place.split(' › ')[0]} and focus the control.`}
      @click=${go}>${ownerIcon(field, path)}${place}${preview ? ' · not in use' : ''}&nbsp;↗</button>`
  }
  protected override render() {
    const { field, look } = this
    if (!field) return
    const label = this.label || settingLabel(field)
    if (look === 'trail') return this.trail(field, label)
    const place: Pick<SettingPlace, 'name'> & Partial<SettingPlace> = this.explorer ? { name: 'Explorer' } : settingPlace(field, this.scene)
    const tip = `Open ${place.name} and highlight this control.`
    return html`<button type="button" aria-label=${`Open ${label} in ${place.name}`} data-tip=${tip} aria-description=${tip}
      tabindex=${this.unreached ? -1 : 0} @click=${this.go}>${look === 'compact' ? icon(this.explorer ? 'explorer' : 'open', 14)
        : html`${placeIcon(place)}<span>Open in ${place.name}</span>${icon('open', 14)}`}</button>`
  }
}
customElements.define('setting-jump', SettingJump)
