import { html, LitElement, nothing } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { emit, focusWindow } from '@waterfallsim/studio/ui/events'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/setting-jump'
import { settingPlace } from '@waterfallsim/studio/ui/setting-place'
import styles from './styles/setting-marks.css'

/** The small buttons beside a setting: open its window, if it has another than
 * Explorer, tag it, and put it back. The first two show on the selected setting only.
 *
 * @fires edit-tags the field
 * @fires reset-setting the field, when `was` is set
 * @fires the open event of setting-jump
 */
export class SettingMarks extends LitElement {
  static override properties = {
    field: {},
    label: {},
    scene: { attribute: false },
    tags: { attribute: false },
    was: {},
    selected: { type: Boolean, reflect: true },
  }
  static override styles = [...foundation, styles]
  declare field: Field
  declare label: string
  /** The scene it is shown for, to name the right window. */
  declare scene?: Settings | undefined
  declare tags: readonly string[]
  /** The value a reset returns to, in words. */
  declare was?: string | undefined
  declare selected: boolean

  constructor() {
    super()
    this.label = ''
    this.tags = []
    this.selected = false
  }
  /** Return the keyboard here without a hint over the control. */
  override focus() {
    const tag = this.renderRoot.querySelector<HTMLElement>('.tag')
    if (tag) focusWindow(tag)
  }
  private readonly reset = () => {
    // The button goes away with the change. Keep the keyboard on this row,
    // whose tag button is only there once the row is selected.
    if (this.shadowRoot?.activeElement?.classList.contains('reset')) {
      this.toggleAttribute('selected', true)
      this.focus()
    }
    emit(this, 'reset-setting', this.field)
  }
  protected override render() {
    const { field, label, tags, was } = this
    return html`${settingPlace(field, this.scene).window === 'explorer' ? nothing
        : html`<setting-jump look="compact" .scene=${this.scene} .field=${field} .label=${label}></setting-jump>`}
      ${was !== undefined ? html`<button type="button" class="reset" aria-label=${`Reset ${label}`}
        data-tip=${`Back to ${was}, as in the loaded scene.`} @click=${this.reset}>${icon('reset', 14)}</button>` : nothing}
      <button type="button" class="tag" aria-label=${`Tags for ${label}`} aria-pressed=${tags.length > 0}
        data-tip=${tags.length ? `Tagged ${tags.join(', ')}.` : 'Add your own tags to this setting.'}
        @click=${() => emit(this, 'edit-tags', field)}>${icon('tag', 14)}</button>`
  }
}
customElements.define('setting-marks', SettingMarks)
