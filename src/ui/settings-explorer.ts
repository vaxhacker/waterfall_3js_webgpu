import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { cache } from 'lit/directives/cache.js'
import { keyed } from 'lit/directives/keyed.js'
import { sceneRecipe } from '../sim/recipe'
import { resetScene, resetSetting, structureChanges } from '../sim/scene-changes'
import type { Settings } from '../sim/settings'
import { findsAudioInput, settingLabel } from './catalog'
import { ControlMarks } from './control-marks'
import { emit, SettingsPanel, type Field } from './fields'
import type { FloodMonitor } from './flood'
import { icon } from './icons'
import { pathFor } from './paths'
import { PinController } from './pins'
import { revealSetting } from './reveal'
import type { SearchField } from './search-field'
import { describeChanges } from './setting-changes'
import { findSettings, known, settingsTagged } from './setting-finder'
import type { SettingList } from './setting-list'
import type { SettingMarks } from './setting-marks'
import type { SettingChange } from './setting-row'
import { TagController, tagLength } from './setting-tags'
import { byPlace } from './setting-tree'
import type { SettingsFolders } from './settings-folders'
import type { StudioTab, StudioTabs } from './studio-tabs'
import type { TagEditor } from './tag-editor'
import './scene-recipe'
import './simulation-folders'
import './search-field'
import './setting-list'
import './setting-marks'
import './settings-folders'
import './studio-tabs'
import './tag-editor'
import './tag-shelf'
import styles from './styles/settings-explorer.css'

export type ExplorerView = 'scene' | 'changed' | 'favorites' | 'all'

const noun = ['setting', 'settings'] as const
const counted = (n: number) => `${n} ${noun[n === 1 ? 0 : 1]}`
const sameList = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((v, i) => v === b[i])

/** Every setting in one place: search and tags over four views. It arranges
 * other elements and turns their events into edits. The controls themselves
 * come from the Simulation folders and from setting-list.
 *
 * @fires tune, map-lfo, route-amount and the open events of its controls
 */
export class SettingsExplorer extends SettingsPanel {
  static override properties: PropertyDeclarations = {
    base: { attribute: false },
    origin: { attribute: false },
    scene: {},
    floodMonitor: { attribute: false },
    paused: { type: Boolean },
    view: { state: true },
    query: { state: true },
    picked: { state: true },
    filtering: { state: true },
    tagging: { state: true },
  }
  static override styles = [...super.styles, styles]
  /** Authored values of the side being edited. `settings` adds automation. */
  declare base: Settings
  /** The same scene as it was loaded. Changed compares against it. */
  declare origin: Settings
  declare scene?: string
  declare floodMonitor?: FloodMonitor
  declare paused: boolean
  declare private view: ExplorerView
  declare private query: string
  /** Tags chosen as a filter, in lower case. */
  declare private picked: ReadonlySet<string>
  declare private filtering: boolean
  declare private tagging: Field | undefined

  private readonly tagged = new TagController(this)
  private readonly beside = new ControlMarks(this, (field, label) => html`<setting-marks .field=${field} .label=${label}
    .tags=${this.tagged.tags.of(field)} .was=${this.changes.get(field)?.was} .path=${pathFor(field)}></setting-marks>`)
  private changes: ReadonlyMap<Field, SettingChange> = new Map()
  private structure: readonly string[] = []
  private list: readonly Field[] | undefined
  private tabs: readonly StudioTab<ExplorerView>[] = []
  /** What the marks last showed. */
  private drawn: readonly unknown[] = []
  /** The marks that opened the tag editor. A macro's name comes from them. */
  private opener: SettingMarks | undefined

  constructor() {
    super()
    new PinController(this)
    this.view = 'scene'
    this.query = ''
    this.picked = new Set()
    this.filtering = this.paused = false
  }

  /** It supplies the marks, and has no pins of its own to put them beside. */
  protected override findMarks() {
    return undefined
  }

  // Live values arrive on every frame. Two views show authored values only.
  protected override shouldUpdate(changed: PropertyValues<this>) {
    if (this.hasUpdated && changed.size === 1 && changed.has('settings')) {
      const live = this.list ? this.view !== 'changed' || !!this.query : this.view === 'all'
      if (!live) return false
    }
    return super.shouldUpdate(changed)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (this.hasUpdated && changed.size === 1 && changed.has('settings')) return
    if (changed.has('base') || changed.has('origin')) this.compare()
    const list = this.fields()
    if (!list || !this.list || !sameList(list, this.list)) this.list = list
    const count = (n: number | undefined) => (n ? ' ' + n : '')
    const [changes, pins] = [count(this.changes.size), count(this.pins?.length)]
    if (this.tabs[1]?.label !== 'Changed' + changes || this.tabs[2]?.label !== 'Favorites' + pins)
      this.tabs = [
        { id: 'scene', label: 'This scene', help: 'What this scene sets, as in Quick.' },
        { id: 'changed', label: 'Changed' + changes, help: 'What you changed since the scene loaded, with a way back.' },
        { id: 'favorites', label: 'Favorites' + pins, help: 'Settings you pinned here or in Simulation.' },
        { id: 'all', label: 'All', help: 'Every setting, in folders.' },
      ]
  }
  protected override updated() {
    const now = [this.changes, this.tagged.tags.entries]
    if (sameList(now, this.drawn)) return
    this.drawn = now
    this.beside.refresh()
  }

  private compare() {
    const { origin, base } = this
    this.changes = describeChanges(origin, base)
    this.structure = structureChanges(origin, base)
  }
  /** The settings to list, or nothing when the view has a layout of its own. */
  private fields(): readonly Field[] | undefined {
    const { view, base, query } = this
    const { tags } = this.tagged
    const only = this.picked.size ? settingsTagged(tags, (name) => this.picked.has(name)) : undefined
    let list: readonly Field[] | undefined
    if (query.trim()) list = findSettings(query, base, tags)
    else if (view === 'changed') list = [...this.changes.keys()]
    else if (view === 'favorites') list = this.pins ?? []
    else if (only) list = byPlace(view === 'scene' ? sceneRecipe(base).filter(known) : [...new Set(only)])
    return only ? list?.filter((key) => only.includes(key)) : list
  }

  private toTop() {
    this.renderRoot.querySelector<StudioTabs>('studio-tabs')?.toTop()
  }
  private search(text: string) {
    this.query = text
    this.toTop()
  }
  private show(view: ExplorerView) {
    this.view = view
    this.query = ''
  }
  private pick(tag: string) {
    const picked = new Set(this.picked)
    const name = tag.toLowerCase()
    if (!picked.delete(name)) picked.add(name)
    this.picked = picked
    this.toTop()
  }

  /** Go to a setting in its folder and focus its control. */
  async reveal(field: Field) {
    this.show('all')
    this.picked = new Set()
    await this.updateComplete
    if (await this.renderRoot.querySelector<SettingsFolders>('settings-folders')?.reveal(field)) return true
    // The folder leaves this control out for now. Search has them all, and
    // finding one never changes the scene.
    this.search(settingLabel(field))
    await this.updateComplete
    const list = this.renderRoot.querySelector<SettingList>('setting-list')
    if (list && (await list.show(field)) && (await revealSetting(list, field))) return true
    this.renderRoot.querySelector<SearchField>('search-field')?.focus()
    return false
  }

  private async editTags(event: CustomEvent<Field>) {
    this.opener = event.composedPath()[0] as SettingMarks
    this.tagging = event.detail
    await this.updateComplete
    this.renderRoot.querySelector<TagEditor>('tag-editor')?.focus()
  }
  private closeTags() {
    this.tagging = undefined
    if (this.opener?.isConnected) this.opener.focus()
    else this.focus()
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector<SearchField>('search-field')?.focus(options)
  }

  private shelf() {
    const { tags } = this.tagged
    return html`<tag-shelf .tags=${tags.all().map(({ name, keys }) => ({ name, count: keys.filter(known).length }))}
      .picked=${this.picked} .noun=${noun} .limit=${tagLength}
      hint="Use the tag button beside any setting to add your own tags."
      @pick-tag=${(e: CustomEvent<string>) => this.pick(e.detail)}
      @clear-tags=${() => (this.picked = new Set())}
      @rename-tag=${({ detail: { from, to } }: CustomEvent<{ from: string; to: string }>) => {
        tags.rename(from, to)
        this.picked = new Set([...this.picked].map((tag) => (tag === from.toLowerCase() ? to.toLowerCase() : tag)))
      }}
      @delete-tag=${(e: CustomEvent<string>) => {
        tags.delete(e.detail)
        this.picked = new Set([...this.picked].filter((tag) => tag !== e.detail.toLowerCase()))
      }}></tag-shelf>`
  }
  private heading(list: readonly Field[]) {
    const { view, scene } = this
    if (this.query.trim())
      return html`${findsAudioInput(this.query) ? html`<simulation-folder place="Sound" folder="input"
          .settings=${this.settings} .base=${this.base} .pins=${this.pins} .paused=${this.paused}></simulation-folder>` : nothing}
        <small role="status">${list.length ? counted(list.length) : 'No settings found. Try “flow” or “light”.'}</small>`
    if (this.picked.size) return html`<small role="status">${counted(list.length)} with the chosen tags</small>`
    if (view === 'favorites')
      return html`<small role="status">${list.length ? 'Pinned here or in Simulation' : 'Pin a setting anywhere to keep it here.'}</small>`
    const loaded = scene ? `${scene} loaded` : 'the scene loaded'
    if (!list.length && !this.structure.length) return html`<small role="status">Nothing has changed since ${loaded}.</small>`
    return html`<div class="changed">
      <small role="status">${counted(list.length)} changed since ${loaded}.${this.structure.length
        ? ` Also ${new Intl.ListFormat('en').format(this.structure)}. Reset all puts everything back.` : nothing}</small>
      <button class="all" @click=${() => emit(this, 'tune', resetScene(this.origin, this.base))}>Reset all</button>
    </div>`
  }
  private listing(list: readonly Field[]) {
    const { view, query, tagged } = this
    const authored = view === 'changed' && !query
    // A key gives each list its own rows and its own length.
    return html`${this.heading(list)}${keyed(query ? 'search' : [view, ...this.picked].join(), html`<setting-list
      .fields=${list} .settings=${authored ? this.base : this.settings} .pins=${this.pins} .hold=${view === 'changed'}
      .tags=${tagged.tags.entries} .changes=${this.changes}></setting-list>`)}`
  }
  private content() {
    const { list, base, pins } = this
    if (list) return this.listing(list)
    if (this.view === 'scene') return html`<scene-recipe .scene=${this.scene} .settings=${base} .pins=${pins}></scene-recipe>`
    return html`<settings-folders .settings=${this.settings} .base=${base} .pins=${pins} .tags=${this.tagged.tags.entries}
      .changes=${this.changes} .floodMonitor=${this.floodMonitor} .paused=${this.paused}></settings-folders>`
  }
  protected override render() {
    const { picked, tagging } = this
    const { tags } = this.tagged
    return html`<div class="tools">
        <search-field label="Search settings" .value=${this.query}
          hint="Search by name, place, option or your own tags. Escape clears."
          @search-change=${(e: CustomEvent<string>) => this.search(e.detail)}></search-field>
        <button class="tags" aria-expanded=${this.filtering} aria-pressed=${picked.size > 0}
          aria-description="Show only settings with your own tags, or rename and delete tags."
          @click=${() => (this.filtering = !this.filtering)}>${icon('tag', 15)} Tags${picked.size ? html`<b>${picked.size}</b>` : nothing}</button>
      </div>
      ${this.filtering ? this.shelf() : nothing}
      <studio-tabs scrollable label="Settings to show" .tabs=${this.tabs} .selected=${this.query ? 'all' : this.view}
        @change-view=${(e: CustomEvent<ExplorerView>) => this.show(e.detail)}
        @open-section=${(e: CustomEvent<Field>) => { e.stopPropagation(); void this.reveal(e.detail) }}
        @reset-setting=${(e: CustomEvent<Field>) => emit(this, 'tune', resetSetting(this.origin, this.base, e.detail))}
        @edit-tags=${this.editTags}
        @pick-tag=${(e: CustomEvent<string>) => { this.filtering = true; this.pick(e.detail) }}
        @keydown=${(e: KeyboardEvent) => {
          // The app loads another scene on a stray left or right arrow.
          if (e.key.startsWith('Arrow') && !e.altKey && !e.ctrlKey && !e.metaKey) e.stopPropagation()
        }}>
        <div class="view">${cache(this.content())}</div>
      </studio-tabs>
      ${tagging ? html`<tag-editor .subject=${this.opener?.label || settingLabel(tagging)} .tags=${tags.of(tagging)} .limit=${tagLength}
        .known=${tags.all().map(({ name }) => name)}
        @add-tag=${(e: CustomEvent<string>) => tags.add(tagging, e.detail)}
        @remove-tag=${(e: CustomEvent<string>) => tags.remove(tagging, e.detail)}
        @close-editor=${this.closeTags}></tag-editor>` : nothing}`
  }
}
customElements.define('settings-explorer', SettingsExplorer)
