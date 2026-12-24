import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { Crossfader } from '../sim/crossfader'
import type { Settings } from '../sim/settings'
import { folderIcon } from './explorer-icon'
import type { Folder } from './explorer-nodes'
import { emit, SettingsPanel, type Field } from './fields'
import type { FloodMonitor } from './flood'
import { GrowingList } from './growing-list'
import { icon } from './icons'
import { revealSetting } from './reveal'
import type { SettingFolderView } from './setting-folder'
import type { SettingRow, SettingChange } from './setting-row'
import './setting-folder'
import './setting-row'
import { inspectorPath } from './paths'
import styles from './styles/settings-folders.css'

/** The folder itself and those inside it, each with controls of its own.
 * What a folder's own controls already contain is not repeated. */
function sectionsOf(folder: Folder): Folder[] {
  return [...(folder.filled ? [folder] : []), ...folder.children.filter(({ inner }) => folder.inner || !inner).flatMap((child) => sectionsOf(child as Folder))]
}

/** The controls of a folder, grouped by the folders inside it. Later groups
 * are built as they scroll into view.
 *
 * @fires everything the controls inside do
 * @fires choose-folder the id of a folder whose heading was pressed
 */
export class SettingsFolders extends SettingsPanel {
  static override properties: PropertyDeclarations = {
    folder: { attribute: false },
    base: { attribute: false },
    tags: { attribute: false },
    changes: { attribute: false },
    floodMonitor: { attribute: false },
    mix: { attribute: false },
    paused: { type: Boolean },
    ready: { type: Boolean },
    selected: {},
    single: { type: Boolean },
    stray: { state: true },
  }
  static override styles = [...super.styles, styles]
  declare folder: Folder
  /** Authored values. `settings` adds automation. */
  declare base: Settings
  declare tags: ReadonlyMap<string, readonly string[]>
  declare changes: ReadonlyMap<Field, SettingChange>
  declare floodMonitor?: FloodMonitor | undefined
  declare mix?: Crossfader | undefined
  declare paused: boolean
  /** The scene is on screen, so a mix can start. */
  declare ready: boolean
  /** The setting in use. */
  declare selected?: Field | undefined
  /** Only the folder itself. The ones inside it have a place of their own. */
  declare single: boolean
  /** A setting someone asked for that its folder leaves out for now. */
  declare private stray: Field | undefined
  private sections: readonly Folder[] = []
  private readonly growing = new GrowingList(this, 1)

  constructor() {
    super()
    this.tags = new Map()
    this.changes = new Map()
    this.paused = this.ready = this.single = false
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('folder')) return
    if (changed.get('folder')?.id !== this.folder.id) {
      this.growing.reset()
      this.stray = undefined
    }
    this.sections = this.single ? [this.folder] : sectionsOf(this.folder)
  }

  /** Focus the control of a setting in this folder. If the folder leaves it
   * out in this scene, show it above the rest. */
  async reveal(field: Field) {
    this.stray = undefined
    const at = this.sections.findIndex(({ named, id }) => named.includes(field) && (id === this.folder.id || !this.folder.named.includes(field)))
    if (at >= 0) {
      this.growing.reach(at)
      await this.updateComplete
      const body = this.renderRoot.querySelectorAll<SettingFolderView>('setting-folder')[at]
      if (await body?.reveal(field)) return true
    }
    this.stray = field
    await this.updateComplete
    const row = this.renderRoot.querySelector<SettingRow>('setting-row')
    return !!row && revealSetting(row, field)
  }

  private lost(field: Field) {
    const { base, settings, pins } = this
    return html`<div class="stray"><small>This scene does not use it right now.</small>
      <setting-row .field=${field} .path=${inspectorPath(field, base.riverLinked)} .settings=${settings} .pins=${pins}
        .tags=${this.tags.get(field) ?? []} .change=${this.changes.get(field)} .selected=${field === this.selected}></setting-row></div>`
  }
  private heading(section: Folder) {
    // Say only what the breadcrumb above does not.
    const name = section.id.slice(this.folder.id.length + 3)
    return html`<h3><button type="button" aria-description="Go to this folder." @click=${() => emit(this, 'choose-folder', section.id)}>
      ${folderIcon(section)}<span>${name}</span>${icon('right', 12)}</button></h3>`
  }
  protected override render() {
    const { folder, stray, settings, base, pins, tags, changes } = this
    return html`${stray ? this.lost(stray) : nothing}
      ${repeat(this.growing.visible(this.sections), ({ id }) => id, (section) => html`<section>
        ${section.id === folder.id ? nothing : this.heading(section)}
        <setting-folder .folder=${section} .settings=${settings} .base=${base} .pins=${pins} .tags=${tags}
          .changes=${changes} .floodMonitor=${this.floodMonitor} .mix=${this.mix} .ready=${this.ready} .paused=${this.paused} .selected=${this.selected}></setting-folder>
      </section>`)}
      ${this.growing.tail()}`
  }
}
customElements.define('settings-folders', SettingsFolders)
