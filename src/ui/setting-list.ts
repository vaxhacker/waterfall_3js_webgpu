import { html, type PropertyDeclarations, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { Shortcut } from '@waterfallsim/studio/scene/control-folders'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { inactiveSetting } from '@waterfallsim/studio/ui/setting-availability'
import { SettingsPanel, type Field } from '@waterfallsim/studio/ui/fields'
import { GrowingList } from '@waterfallsim/studio/ui/growing-list'
import { inspectorPath, pathFor } from '@waterfallsim/studio/ui/paths'
import type { SettingChange } from '@waterfallsim/studio/ui/setting-row'
import type { SettingFeed } from '@waterfallsim/studio/ui/setting-feed'
import { known } from '@waterfallsim/studio/ui/setting-finder'
import '@waterfallsim/studio/ui/setting-row'
import controlStack from './styles/control-stack.css'
import styles from './styles/setting-list.css'

const keyOf = (item: Field | Shortcut) => typeof item === 'string' ? item : item.key
const none: readonly string[] = []

/** Any list of settings as rows, built a few at a time as it scrolls.
 *
 * @fires everything setting-row does
 */
export class SettingList extends SettingsPanel {
  static override properties: PropertyDeclarations = {
    fields: { attribute: false },
    links: { attribute: false },
    feed: { attribute: false },
    across: { type: Boolean, reflect: true },
    base: { attribute: false },
    tags: { attribute: false },
    changes: { attribute: false },
    located: { type: Boolean },
    hold: { type: Boolean },
    selected: {},
  }
  static override styles = [...super.styles, controlStack, styles]
  declare fields: readonly Field[]
  /** A saved list preserves aliases and unavailable keys in folder order. */
  declare links?: readonly Shortcut[]
  declare feed?: SettingFeed
  declare across?: boolean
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
    this.fields = []
    this.tags = new Map()
    this.changes = new Map()
    this.located = this.hold = false
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('links') && changed.get('links')?.[0]?.key !== this.links?.[0]?.key) this.rows.reset()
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
    const at = this.links ? this.links.findIndex(link => link.key === field) : this.shown.indexOf(field)
    if (at < 0) return false
    this.rows.reach(at)
    await this.updateComplete
    return true
  }
  protected override render() {
    const { settings, base, pins, changes, located, feed } = this
    const items = this.rows.visible<Field | Shortcut>(this.links ?? this.shown)
    return html`${repeat(items, keyOf, item => {
      const key = keyOf(item)
      const alias = typeof item === 'string' ? undefined : item.alias
      if (!known(key)) return html`<small>${alias || key} · unavailable</small>`
      return html`<setting-row .field=${key} .alias=${alias} .feed=${feed} .base=${base} .compactSliders=${feed ? true : this.compactSliders}
        .path=${located ? pathFor(key) : inspectorPath(key, settings.riverLinked, settings.riverEnabled)} .located=${located}
        .inactive=${base && inactiveSetting(base, key)} .settings=${settings} .pins=${pins} .tags=${this.tags.get(key) ?? none} .change=${changes.get(key)}
        .selected=${key === this.selected}></setting-row>`
    })}
      ${this.rows.tail()}`
  }
}
customElements.define('setting-list', SettingList)
