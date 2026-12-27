import { html, type PropertyDeclarations, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { Shortcut } from '../sim/control-folders'
import type { Settings } from '../sim/settings'
import { inactiveSetting } from './setting-availability'
import { SettingsPanel, type Field } from './fields'
import { GrowingList } from './growing-list'
import { inspectorPath, pathFor } from './paths'
import type { SettingChange } from './setting-row'
import './setting-row'
import controlStack from './styles/control-stack.css'

const none: readonly string[] = []

/** Any list of settings as rows, built a few at a time as it scrolls.
 *
 * @fires everything setting-row does
 */
export class SettingList extends SettingsPanel {
  static override properties: PropertyDeclarations = {
    links: { attribute: false }, recent: { type: Boolean },
    fields: { attribute: false },
    base: { attribute: false },
    tags: { attribute: false },
    changes: { attribute: false },
    located: { type: Boolean },
    hold: { type: Boolean },
    selected: {},
  }
  static override styles = [...super.styles, controlStack]
  declare links?: readonly Shortcut[]
  declare recent: boolean
  declare fields: readonly Field[]
  declare base?: Settings
  declare tags: ReadonlyMap<string, readonly string[]>
  declare changes: ReadonlyMap<Field, SettingChange>
  /** The list is the place its settings live in. See setting-row. */
  declare located: boolean
  /** Keep a row that leaves the list while a control in the list has focus,
   * so nothing moves under a drag. It goes when the list is next opened. */
  declare hold: boolean
  /** The setting in use. */
  declare selected?: Field | undefined
  private shown: readonly Field[] = []
  private readonly rows = new GrowingList(this)

  constructor() {
    super()
    this.recent = false
    this.fields = []
    this.tags = new Map()
    this.changes = new Map()
    this.located = this.hold = false
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('fields')) return
    const { fields, shown } = this
    if (this.hold && this.shadowRoot?.activeElement) {
      const set = new Set(shown)
      this.shown = [...shown, ...fields.filter((key) => !set.has(key))]
      return
    }
    // A list that starts differently is another list. Begin at its top.
    if (fields[0] !== shown[0]) this.rows.reset()
    this.shown = fields
  }
  /** Build far enough to have a row for this setting. */
  async show(field: Field) {
    const at = this.shown.indexOf(field)
    if (at < 0) return false
    this.rows.reach(at)
    await this.updateComplete
    return true
  }
  protected override render() {
    const { settings, base, pins, changes, located } = this
    return html`${repeat(this.rows.visible(this.shown), (key) => key, (key) => html`<setting-row
        .alias=${this.links?.find(l => l.key === key)?.alias} .saved=${!!this.links}
        .recent=${this.recent} .base=${base} .field=${key} .path=${located ? pathFor(key) : inspectorPath(key, settings.riverLinked, settings.riverEnabled)} .located=${located}
        .inactive=${base && inactiveSetting(base, key)} .settings=${settings} .pins=${pins} .tags=${this.tags.get(key) ?? none} .change=${changes.get(key)}
        .selected=${key === this.selected}></setting-row>`)}
      ${this.rows.tail()}`
  }
}
customElements.define('setting-list', SettingList)
