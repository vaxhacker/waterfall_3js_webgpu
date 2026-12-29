import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { Crossfader } from '@waterfallsim/studio/scene/crossfader'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { folderIcon } from '@waterfallsim/studio/ui/explorer-icon'
import type { Folder } from '@waterfallsim/studio/ui/explorer-nodes'
import { emit, SettingsPanel, type Field } from '@waterfallsim/studio/ui/fields'
import type { FloodMonitor } from '@waterfallsim/studio/ui/flood'
import { GrowingList } from '@waterfallsim/studio/ui/growing-list'
import { icon } from '@waterfallsim/studio/ui/icons'
import { drawsSetting, revealSetting } from '@waterfallsim/studio/ui/reveal'
import type { SettingFolderView } from '@waterfallsim/studio/ui/setting-folder'
import type { SettingRow, SettingChange } from '@waterfallsim/studio/ui/setting-row'
import '@waterfallsim/studio/ui/setting-folder'
import '@waterfallsim/studio/ui/setting-row'
import { inspectorPath, sharedWater } from '@waterfallsim/studio/ui/paths'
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
  /** A setting someone asked for that its folder leaves out for now. */
  declare private stray: Field | undefined
  /** Its own control was just used. The edit arrives with the next `base`. */
  private strayMoved = false
  private sections: readonly Folder[] = []
  private readonly growing = new GrowingList(this, 1)

  constructor() {
    super()
    this.tags = new Map()
    this.changes = new Map()
    this.paused = this.ready = false
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('folder')) return
    if (changed.get('folder')?.id !== this.folder.id) {
      this.growing.reset()
      this.stray = undefined
    }
    this.sections = sectionsOf(this.folder)
  }

  protected override updated(changed: PropertyValues<this>) {
    super.updated(changed)
    if (!changed.has('base')) return
    const { stray, strayMoved } = this
    this.strayMoved = false
    // Not while it is moved itself, which may be a drag.
    if (stray && !strayMoved) void this.recheck(stray)
  }
  /** Another choice or scene can bring the control back to its folder. Then
   * the copy above it goes, and the folder's own has the keyboard if it had. */
  private async recheck(field: Field) {
    const body = this.bodyAt(this.sectionOf(field))
    if (!body || !(await drawsSetting(body, field)) || this.stray !== field) return
    const held = this.renderRoot.querySelector('.stray:focus-within')
    this.stray = undefined
    if (held) await body.reveal(field)
  }
  private sectionOf(field: Field) {
    return this.sections.findIndex(({ named, id }) => named.includes(field) && (id === this.folder.id || !this.folder.named.includes(field)))
  }
  private bodyAt(index: number) {
    return this.renderRoot.querySelectorAll<SettingFolderView>('setting-folder')[index]
  }

  /** Focus the control of a setting in this folder. If the folder leaves it
   * out in this scene, show it above the rest. */
  async reveal(field: Field) {
    this.stray = undefined
    const at = this.sectionOf(field)
    if (at >= 0) {
      this.growing.reach(at)
      await this.updateComplete
      if (await this.bodyAt(at)?.reveal(field)) return true
    }
    this.stray = field
    await this.updateComplete
    const row = this.renderRoot.querySelector<SettingRow>('setting-row')
    return !!row && revealSetting(row, field)
  }

  private lost(field: Field) {
    const { base, settings, pins } = this
    // The falls use some of them without the river. Their row says where.
    return html`<div class="stray" @tune=${() => { this.strayMoved = true }}>${sharedWater.includes(field) ? nothing : html`<small>This scene does not use it right now.</small>`}
      <setting-row .field=${field} .path=${inspectorPath(field, base.riverLinked, base.riverEnabled)} .settings=${settings} .pins=${pins}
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
