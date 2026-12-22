import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { cache } from 'lit/directives/cache.js'
import { keyed } from 'lit/directives/keyed.js'
import { unassignedMacro } from '../sim/macros'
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
import { searchRows } from './setting-availability'
import { describeChanges } from './setting-changes'
import { findSettings, known, settingsTagged } from './setting-finder'
import type { SettingList } from './setting-list'
import type { SettingMarks } from './setting-marks'
import type { SettingChange } from './setting-row'
import { cleanTag, TagController, tagLength, type TagMap } from './setting-tags'
import { byPlace } from './setting-tree'
import type { SettingsFolders } from './settings-folders'
import type { StudioTab, StudioTabs } from './studio-tabs'
import type { TagEditor } from './tag-editor'
import './scene-recipe'
import './simulation-folders'
import './search-field'
import './setting-about'
import './setting-list'
import './setting-marks'
import './settings-folders'
import './studio-tabs'
import './tag-editor'
import './tag-shelf'
import styles from './styles/settings-explorer.css'

export type ExplorerView = 'scene' | 'changed' | 'favorites' | 'all'

const noun = ['setting', 'settings'] as const
const changeList = new Intl.ListFormat('en')
const counted = (n: number) => `${n} ${noun[n === 1 ? 0 : 1]}`
const differs = (a: Settings, b: Settings) => a !== b && (Object.keys(b) as (keyof Settings)[]).some((key) => a[key] !== b[key])
const sameList = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((v, i) => v === b[i])

const paneWidth = 620

/** The setting a click or focus landed on, with whether it was its name. */
function settingAt(event: Event) {
  let named = false
  for (const at of event.composedPath()) {
    if (at === event.currentTarget) return
    if (!(at instanceof HTMLElement)) continue
    if (at.localName === 'label') named = true
    const { param, field } = at as HTMLElement & { param?: string; field?: string }
    const key = at.localName === 'flow-slider' ? param
      : at.localName === 'flow-select' || at.localName === 'setting-row' ? field : at.dataset.setting
    if (key && known(key)) return { key, named }
  }
  return
}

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
    chosen: { state: true },
    wide: { state: true },
    opened: { state: true },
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
  /** The setting the details are about. */
  declare private chosen: Field | undefined
  /** There is room for the details beside the settings. */
  declare private wide: boolean
  /** Without that room, the details open under them on request. */
  declare private opened: boolean
  private readonly size = new ResizeObserver(([entry]) => {
    if (entry) this.wide = entry.contentRect.width >= paneWidth
  })

  private readonly tagged = new TagController(this)
  private readonly beside = new ControlMarks(this, (field, label) => html`<setting-marks .field=${field} .label=${label}
    .tags=${this.tagged.tags.of(field)} .was=${this.changes.get(field)?.was} .path=${pathFor(field)}></setting-marks>`)
  private changes: ReadonlyMap<Field, SettingChange> = new Map()
  private structure: readonly string[] = []
  private list: readonly Field[] | undefined
  /** Counts loaded scenes, so that each one starts with rows of its own. */
  private loads = 0
  private tabs: readonly StudioTab<ExplorerView>[] = []
  /** What the marks last showed. */
  private drawnTags?: TagMap
  private drawnChanges?: ReadonlyMap<Field, SettingChange>
  /** The marks that opened the tag editor. A macro's name comes from them. */
  private opener: SettingMarks | undefined

  constructor() {
    super()
    new PinController(this)
    this.view = 'scene'
    this.query = ''
    this.picked = new Set()
    this.filtering = this.paused = this.wide = this.opened = false
    // Let controls handle arrows first. No arrow in this window, including
    // the tag shelf and editor outside the tabs, should change the scene.
    this.addEventListener('keydown', (event) => {
      if (event.key.startsWith('Arrow') && !event.altKey && !event.ctrlKey && !event.metaKey) event.stopPropagation()
    })
  }

  override connectedCallback() {
    super.connectedCallback()
    this.size.observe(this)
  }
  override disconnectedCallback() {
    this.size.disconnect()
    super.disconnectedCallback()
  }

  /** It supplies the marks, and has no pins of its own to put them beside. */
  protected override findMarks() {
    return undefined
  }

  // A storage event can arrive in the same update as a frame of live values.
  private frameOnly(changed: PropertyValues<this>) {
    return changed.size === 1 && changed.has('settings') && this.drawnTags === this.tagged.tags.entries
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    if (this.frameOnly(changed)) {
      const live = this.list ? this.view !== 'changed' || !!this.query.trim() : this.view === 'all'
      if (!live && !this.detailed) return false
    }
    return super.shouldUpdate(changed)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (this.frameOnly(changed)) return
    // The last assignment can disappear from a row, the manager or another
    // tab. Only keep filters that still have a chip to turn them off.
    if (this.picked.size && this.drawnTags !== this.tagged.tags.entries) {
      const names = new Set(this.tagged.tags.all().map(({ name }) => name.toLowerCase()))
      const kept = [...this.picked].filter((tag) => names.has(tag))
      if (kept.length !== this.picked.size) this.picked = new Set(kept)
    }
    if (changed.has('base') || changed.has('origin')) this.compare()
    const before = changed.get('origin')
    // A display that refuses HDR also replaces the origin. Rows stay for that.
    if (before && differs({ ...before, hdr: this.origin.hdr }, this.origin)) {
      this.loads++
      if (this.renderRoot.querySelector('setting-list')?.matches(':focus-within')) this.holdFocus()
    }
    const list = this.fields()
    if (!list || !this.list || !sameList(list, this.list)) this.list = list
    const label = (name: string, count: number) => count ? `${name} ${count}` : name
    const changes = label('Changed', this.changes.size + this.structure.length)
    const pins = label('Favorites', this.favorites.length)
    if (this.tabs[1]?.label !== changes || this.tabs[2]?.label !== pins)
      this.tabs = [
        { id: 'scene', label: 'This scene', help: 'What this scene sets, as in Quick.' },
        { id: 'changed', label: changes, help: 'What you changed since the scene loaded, with a way back.' },
        { id: 'favorites', label: pins, help: 'Settings you pinned here or in Simulation.' },
        { id: 'all', label: 'All', help: 'Every setting, in folders.' },
      ]
  }
  protected override updated() {
    if (this.drawnChanges === this.changes && this.drawnTags === this.tagged.tags.entries) return
    this.drawnChanges = this.changes
    this.drawnTags = this.tagged.tags.entries
    this.beside.refresh()
  }

  /** The setting whose details show, unless a macro has lost its targets. */
  private get detailed() {
    const { chosen } = this
    return chosen && (this.wide || this.opened) && !unassignedMacro(this.base, chosen) ? chosen : undefined
  }
  // The pane beside the list follows the control in use. It has a size of
  // its own, so nothing moves. Under the list only a pressed name opens it.
  private readonly follow = (event: Event) => {
    const found = settingAt(event)
    if (!found || (!this.wide && !(found.named && event.type === 'click'))) return
    this.opened = true
    this.chosen = found.key
  }
  private async choose(field: Field) {
    this.chosen = field
    await this.reveal(field)
    this.chosen = field
  }
  private details() {
    const { detailed: field, wide } = this
    if (!field && !wide) return nothing
    return html`<aside aria-label="About this setting" tabindex="-1">
      ${wide ? nothing : html`<button class="shut" aria-label="Close details" @click=${() => { this.opened = false; this.holdFocus() }}>${icon('close', 14)}</button>`}
      ${field ? keyed(field, html`<setting-about .field=${field} .settings=${this.settings} .base=${this.base} .origin=${this.origin}
        .pins=${this.pins} .tags=${this.tagged.tags.of(field)} .change=${this.changes.get(field)}></setting-about>`)
        : html`<small>Choose a setting to see what it does and what moves it.</small>`}
    </aside>`
  }

  private compare() {
    const { origin, base } = this
    this.changes = describeChanges(origin, base)
    this.structure = structureChanges(origin, base)
  }
  private get favorites() {
    return this.pins?.filter((key) => !unassignedMacro(this.base, key)) ?? []
  }
  /** The settings to list, or nothing when the view has a layout of its own. */
  private fields(): readonly Field[] | undefined {
    const { view, base, query } = this
    const { tags } = this.tagged
    const only = this.picked.size ? new Set(settingsTagged(tags, (name) => this.picked.has(name))) : undefined
    let list: readonly Field[] | undefined
    if (query.trim()) list = findSettings(query, base, tags)
    else if (view === 'changed') list = [...this.changes.keys()]
    else if (view === 'favorites') list = this.favorites
    else if (only) list = byPlace(view === 'scene' ? sceneRecipe(base).filter(known) : [...only])
    if (!list) return
    const selected = only ? list.filter((key) => only.has(key)) : list
    if (query.trim()) return searchRows(base, selected)
    // Changed keeps an old slot recoverable after its last target goes.
    return view === 'changed' ? selected : selected.filter((key) => !unassignedMacro(base, key))
  }

  /** Rows are about to go. Without this the keyboard falls to the page,
   * where the next arrow key loads another scene. */
  private holdFocus() {
    this.renderRoot.querySelector<StudioTabs>('studio-tabs')?.focus({ preventScroll: true })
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
  private resetOne({ detail }: CustomEvent<Field>) {
    // A reset removes its row from Changed. Give the keyboard a stable
    // destination and let the list release rows held during a drag.
    if (this.view === 'changed' && !this.query.trim()) this.holdFocus()
    this.tune(resetSetting(this.origin, this.base, detail))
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

  private focusTags() {
    this.renderRoot.querySelector<HTMLElement>('.tags')?.focus({ preventScroll: true })
  }
  private shelf() {
    const { tags } = this.tagged
    return html`<tag-shelf .tags=${tags.all().map(({ name, keys }) => ({
      name, count: keys.filter((key) => known(key) && !unassignedMacro(this.base, key)).length,
    }))}
      .picked=${this.picked} .noun=${noun} .limit=${tagLength}
      hint="Use the tag button beside any setting to add your own tags."
      @pick-tag=${(e: CustomEvent<string>) => this.pick(e.detail)}
      @clear-tags=${() => { this.focusTags(); this.picked = new Set() }}
      @rename-tag=${({ detail: { from, to } }: CustomEvent<{ from: string; to: string }>) => {
        const name = cleanTag(to)
        if (!name) return
        tags.rename(from, name)
        this.picked = new Set([...this.picked].map((tag) => (tag === from.toLowerCase() ? name.toLowerCase() : tag)))
      }}
      @delete-tag=${(e: CustomEvent<string>) => {
        tags.delete(e.detail)
        // The list closes with its last tag.
        if (!tags.all().length) this.focusTags()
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
    const parts = list.length ? [counted(list.length), ...this.structure] : this.structure
    const summary = changeList.format(parts)
    return html`<div class="changed">
      <small role="status">${summary.charAt(0).toUpperCase() + summary.slice(1)} changed since ${loaded}.</small>
      <button class="all" @click=${() => { this.holdFocus(); emit(this, 'tune', resetScene(this.origin, this.base)) }}>Reset all</button>
    </div>`
  }
  private listing(list: readonly Field[]) {
    const { view, query, tagged } = this
    const authored = view === 'changed' && !query.trim()
    // A key gives each list its own rows and its own length.
    return html`${this.heading(list)}${keyed(query.trim() ? 'search' : [view, this.loads, ...this.picked].join(), html`<setting-list
      .fields=${list} .base=${this.base} .settings=${authored ? this.base : this.settings} .pins=${this.pins} .hold=${authored}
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
      <div class="panes" ?data-wide=${this.wide}
        @open-section=${(e: CustomEvent<Field>) => { e.stopPropagation(); void this.reveal(e.detail) }}
        @reset-setting=${this.resetOne}
        @edit-tags=${this.editTags}
        @choose-setting=${(e: CustomEvent<Field>) => void this.choose(e.detail)}
        @pick-tag=${(e: CustomEvent<string>) => { this.holdFocus(); this.filtering = true; this.pick(e.detail) }}>
      <studio-tabs scrollable label="Settings to show" .tabs=${this.tabs}
        .selected=${this.query.trim() ? 'all' : this.view} .reselect=${!!this.query.trim()}
        @change-view=${(e: CustomEvent<ExplorerView>) => this.show(e.detail)}
        @focusin=${this.follow} @click=${this.follow}>
        <div class="view">${cache(this.content())}</div>
      </studio-tabs>
      ${this.details()}</div>
      ${tagging ? keyed(tagging, html`<tag-editor .subject=${this.opener?.label || settingLabel(tagging)} .tags=${tags.of(tagging)} .limit=${tagLength}
        .known=${tags.all().map(({ name }) => name)}
        @add-tag=${(e: CustomEvent<string>) => tags.add(tagging, e.detail)}
        @remove-tag=${(e: CustomEvent<string>) => tags.remove(tagging, e.detail)}
        @close-editor=${this.closeTags}></tag-editor>`) : nothing}`
  }
}
customElements.define('settings-explorer', SettingsExplorer)
