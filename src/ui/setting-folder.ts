import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import type { Crossfader } from '@waterfallsim/studio/scene/crossfader'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Folder } from '@waterfallsim/studio/ui/explorer-nodes'
import { SettingsPanel, type Field } from '@waterfallsim/studio/ui/fields'
import type { FloodMonitor } from '@waterfallsim/studio/ui/flood'
import { revealSetting } from '@waterfallsim/studio/ui/reveal'
import { SettingList } from '@waterfallsim/studio/ui/setting-list'
import type { SettingChange } from '@waterfallsim/studio/ui/setting-row'
import '@waterfallsim/studio/ui/scene-folders'
import controlStack from './styles/control-stack.css'

/** The controls of one folder: the pieces that belong to it,
 * a list of settings, or both. It ignores live values while out of view.
 *
 * @fires everything the controls inside do
 */
export class SettingFolderView extends SettingsPanel {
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
  }
  static override styles = [...super.styles, controlStack]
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
  /** The setting in use. See setting-marks. */
  declare selected?: Field | undefined
  private near = true
  private stale = false
  private readonly watch = new IntersectionObserver((entries) => {
    this.near = !!entries.at(-1)?.isIntersecting
    if (!this.near || !this.stale) return
    this.stale = false
    this.requestUpdate()
  })

  constructor() {
    super()
    this.tags = new Map()
    this.changes = new Map()
    this.paused = this.ready = false
  }
  override connectedCallback() {
    super.connectedCallback()
    this.watch.observe(this)
  }
  override disconnectedCallback() {
    this.watch.disconnect()
    super.disconnectedCallback()
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    if (this.hasUpdated && !this.near && changed.size === 1 && changed.has('settings')) {
      this.stale = true
      return false
    }
    return super.shouldUpdate(changed)
  }
  /** Focus the control of a setting. A folder can leave one out until another
   * setting asks for it. Then this returns false. */
  async reveal(field: Field) {
    await this.updateComplete
    for (const body of this.renderRoot.querySelectorAll<SettingsPanel>('scene-folder, setting-list')) {
      if (body instanceof SettingList && !(await body.show(field))) continue
      if (await revealSetting(body, field)) return true
    }
    return false
  }
  protected override render() {
    const { settings, base, pins, tags, changes } = this
    const { pieces, fields } = this.folder
    return html`${pieces.map(({ place, folder }) => html`<scene-folder .place=${place} .folder=${folder} .settings=${settings}
        .base=${base} .pins=${pins} .floodMonitor=${this.floodMonitor} .mix=${this.mix} .ready=${this.ready} .paused=${this.paused}></scene-folder>`)}
      ${fields.length ? html`<setting-list located .fields=${fields} .settings=${settings} .pins=${pins}
        .tags=${tags} .changes=${changes} .selected=${this.selected}></setting-list>` : nothing}`
  }
}
customElements.define('setting-folder', SettingFolderView)
