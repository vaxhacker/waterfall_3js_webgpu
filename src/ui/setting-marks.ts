import { html, LitElement, nothing } from 'lit'
import { appPath, pathWindow } from './control-path'
import { emit, focusWindow } from './events'
import type { Field } from './fields'
import { foundation } from './foundation'
import { icon } from './icons'
import styles from './styles/setting-marks.css'

/** The small buttons beside a setting: open its window, tag it, and put it
 * back. It shows only what it is given.
 *
 * @fires edit-tags the field
 * @fires reset-setting the field, when `was` is set
 * @fires open-apps, open-color, open-input, open-macros or open-mixer the
 *   field, when `path` leads to that window
 */
export class SettingMarks extends LitElement {
  static override properties = {
    field: {},
    label: {},
    tags: { attribute: false },
    was: {},
    path: {},
  }
  static override styles = [...foundation, styles]
  declare field: Field
  declare label: string
  declare tags: readonly string[]
  /** The value a reset returns to, in words. */
  declare was?: string | undefined
  /** Where the setting lives, if a button should lead there. */
  declare path?: string | undefined

  constructor() {
    super()
    this.label = ''
    this.tags = []
  }
  /** Return the keyboard here without a hint over the control. */
  override focus() {
    const tag = this.renderRoot.querySelector<HTMLElement>('.tag')
    if (tag) focusWindow(tag)
  }
  private readonly reset = () => {
    // The button goes away with the change. Keep the keyboard on this row.
    if (this.shadowRoot?.activeElement?.classList.contains('reset'))
      this.focus()
    emit(this, 'reset-setting', this.field)
  }
  protected override render() {
    const { field, label, tags, was, path } = this
    const window = path && pathWindow(path)
    const [panel, app] = path ? appPath(path).split(' › ') : []
    const owner = panel === 'Apps' ? app : panel
    return html`${window ? html`<button type="button" class="open" aria-label=${`Open ${label} in ${owner}`}
        data-tip=${`Open ${owner} and show this control.`} @click=${() => emit(this, `open-${window}`, field)}>${icon('open', 14)}</button>` : nothing}
      ${was !== undefined ? html`<button type="button" class="reset" aria-label=${`Reset ${label}`}
        data-tip=${`Back to ${was}, as in the loaded scene.`} @click=${this.reset}>${icon('reset', 14)}</button>` : nothing}
      <button type="button" class="tag" aria-label=${`Tags for ${label}`} aria-pressed=${tags.length > 0}
        data-tip=${tags.length ? `Tagged ${tags.join(', ')}.` : 'Add your own tags to this setting.'}
        @click=${() => emit(this, 'edit-tags', field)}>${icon('tag', 14)}</button>`
  }
}
customElements.define('setting-marks', SettingMarks)
