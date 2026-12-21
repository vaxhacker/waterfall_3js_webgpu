import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { repeat } from 'lit/directives/repeat.js'
import { legacyColorKey } from '../sim/material-edits'
import { sceneRecipe } from '../sim/recipe'
import { resetScene, resetSetting, rewired, sceneChanges, structureChanges } from '../sim/scene-changes'
import { controls, type Settings } from '../sim/settings'
import { ownerIcon } from './app-activity'
import { findsAudioInput, isField, searchSettings, settingLabel } from './catalog'
import { ControlMarks } from './control-marks'
import { emit, SettingsPanel, type Field } from './fields'
import type { FloodMonitor } from './flood'
import { icon } from './icons'
import { displayValue } from './parameter-help'
import { pathFor } from './paths'
import { PinController } from './pins'
import { revealSetting } from './reveal'
import type { SearchField } from './search-field'
import { SettingList } from './setting-list'
import type { SettingMarks } from './setting-marks'
import type { SettingChange } from './setting-row'
import { TagController, tagLength } from './setting-tags'
import { byPlace, folderTrail, SettingTree, type SettingFolder } from './setting-tree'
import { simulationPieces, type SimulationPlace } from './simulation-folders'
import type { StudioTab, StudioTabs } from './studio-tabs'
import type { TagEditor } from './tag-editor'
import { openBodies, treeTrail, type TreeNode } from './tree-view'
import './scene-recipe'
import './search-field'
import './setting-marks'
import './studio-tabs'
import './tag-editor'
import './tag-filters'
import './tag-manager'
import './tree-view'
import styles from './styles/settings-explorer.css'

export type ExplorerView = 'scene' | 'changed' | 'favorites' | 'all'
type Folder = SettingFolder<SimulationPlace>

const noun = ['setting', 'settings'] as const
const counted = (n: number) => `${n} ${noun[n === 1 ? 0 : 1]}`
const known = (key: string): key is Field => isField(key) && !legacyColorKey(key)
const sameList = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((v, i) => v === b[i])
/** A value as its slider shows it, or in full when rounding would hide the
 * difference it is there to explain. */
function words(key: Field, value: unknown, other: unknown) {
  if (typeof value !== 'number' || typeof other !== 'number') return displayValue(key, value)
  const digits = String((controls as Readonly<Record<string, readonly unknown[]>>)[key]?.[3] ?? '').split('.')[1]?.length ?? 0
  const short = Number(value.toFixed(digits))
  return displayValue(key, short === Number(other.toFixed(digits)) ? Number(value.toPrecision(7)) : short)
}
const symbol = (node: TreeNode) => {
  const { id, fields, children, unused } = node as Folder
  const [top, , deeper] = id.split(' › ')
  const key = unused ?? fields[0] ?? children[0]?.fields[0]
  return deeper === undefined && id !== top && key && (top === 'Apps' || top === 'Mixer') ? ownerIcon(key, id) : nothing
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
    managing: { state: true },
    tagging: { state: true },
    expanded: { state: true },
    current: { state: true },
    paged: { state: true },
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
  declare private managing: boolean
  declare private tagging: Field | undefined
  declare private expanded: ReadonlySet<string>
  declare private current: string
  declare private paged: boolean

  private readonly tree = new SettingTree<SimulationPlace>(simulationPieces)
  private readonly tagged = new TagController(this)
  private readonly beside = new ControlMarks(this, (field, label) => html`<setting-marks .field=${field} .label=${label}
    .tags=${this.tagged.tags.of(field)} .was=${this.changes.get(field)?.was} .path=${pathFor(field)}></setting-marks>`)
  private readonly small = matchMedia('(max-width: 600px), (max-height: 550px)')
  private readonly resize = () => (this.paged = this.small.matches)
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
    this.query = this.current = ''
    this.picked = this.expanded = new Set()
    this.filtering = this.managing = this.paused = false
    this.resize()
  }
  override connectedCallback() {
    super.connectedCallback()
    this.small.addEventListener('change', this.resize)
    this.resize()
  }
  override disconnectedCallback() {
    this.small.removeEventListener('change', this.resize)
    super.disconnectedCallback()
  }

  /** It supplies the marks, and has no pins of its own to put them beside. */
  protected override findMarks() {
    return undefined
  }

  // Live values arrive on every frame. Two views show authored values only,
  // and a tree of closed folders shows none.
  protected override shouldUpdate(changed: PropertyValues<this>) {
    if (this.hasUpdated && changed.size === 1 && changed.has('settings')) {
      const live = this.list ? this.view !== 'changed' || !!this.query : this.view === 'all' && this.bodies().length > 0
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
    this.changes = new Map(byPlace(sceneChanges(origin, base)).map((key) => [key, {
      was: words(key, origin[key], base[key]), now: words(key, base[key], origin[key]), rewired: rewired(origin, base, key),
    }]))
    this.structure = structureChanges(origin, base)
  }
  private taggedWith(match: (name: string) => boolean) {
    return this.tagged.tags.all().filter(({ name }) => match(name.toLowerCase())).flatMap(({ keys }) => keys).filter(known)
  }
  /** The settings to list, or nothing when the view has a layout of its own. */
  private fields(): readonly Field[] | undefined {
    const { view, base } = this
    const text = this.query.trim().toLowerCase()
    const only = this.picked.size ? new Set(this.taggedWith((name) => this.picked.has(name))) : undefined
    let list: readonly Field[] | undefined
    if (text) {
      const found = searchSettings(text, base)
      const byTag = this.taggedWith((name) => name.includes(text))
      // People chose these words themselves, so a whole word comes first.
      const exact = this.taggedWith((name) => name === text || name.split(/\s+/).includes(text))
      list = [...new Set([...exact, ...found, ...byTag])]
    } else if (view === 'changed') list = [...this.changes.keys()]
    else if (view === 'favorites') list = this.pins ?? []
    else if (only) list = byPlace(view === 'scene' ? sceneRecipe(base).filter(known) : [...only])
    return only ? list?.filter((key) => only.has(key)) : list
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
  private unfold({ id, open }: { id: string; open: boolean }) {
    const expanded = new Set(this.expanded)
    if (open) expanded.add(id)
    else expanded.delete(id)
    this.expanded = expanded
  }
  private bodies(): readonly Folder[] {
    const nodes = this.tree.nodes(this.base)
    if (!this.paged) return openBodies(nodes, this.expanded)
    const here = treeTrail(nodes, this.current).at(-1)
    return here?.filled ? [here] : []
  }

  /** Go to a setting in its folder and focus its control. */
  async reveal(field: Field) {
    this.show('all')
    this.picked = new Set()
    const trail = folderTrail(this.tree.nodes(this.base), field)
    const place = trail.at(-1)
    if (place) {
      this.expanded = new Set([...this.expanded, ...trail.map(({ id }) => id)])
      this.current = place.id
      await this.updateComplete
      for (const body of this.renderRoot.querySelectorAll<SettingsPanel>(`[slot="${CSS.escape(place.id)}"] > *`)) {
        if (body instanceof SettingList && !(await body.show(field))) continue
        if (await revealSetting(body, field)) return true
      }
    }
    // A folder can leave a control out until another setting asks for it.
    // Search has them all, and finding one never changes the scene.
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

  private tagStrip() {
    const { tags } = this.tagged
    const all = tags.all().map(({ name, keys }) => ({ name, key: name.toLowerCase(), count: keys.filter(known).length }))
    if (!all.length) return html`<small class="strip">Use the tag button beside any setting to add your own tags.</small>`
    return html`<tag-filters .noun=${noun} .sections=${[{ title: 'Tags', options: all }]} .selected=${this.picked}
        .counts=${new Map(all.map(({ key, count }) => [key, count]))}
        @toggle-tag=${(e: CustomEvent<string>) => this.pick(e.detail)} @clear-tags=${() => (this.picked = new Set())}>
        <button slot="actions" class="manage" aria-expanded=${this.managing}
          @click=${() => (this.managing = !this.managing)}>${this.managing ? 'Done' : 'Rename or delete'}</button>
      </tag-filters>
      ${this.managing ? html`<tag-manager class="strip" .tags=${all} .noun=${noun} .limit=${tagLength}
        @rename-tag=${({ detail }: CustomEvent<{ from: string; to: string }>) => {
          tags.rename(detail.from, detail.to)
          if (this.picked.has(detail.from.toLowerCase())) this.picked = new Set()
        }}
        @delete-tag=${(e: CustomEvent<string>) => {
          tags.delete(e.detail)
          this.picked = new Set([...this.picked].filter((tag) => tag !== e.detail.toLowerCase()))
        }}></tag-manager>` : nothing}`
  }
  private heading(list: readonly Field[]) {
    const { view, scene } = this
    if (this.query.trim())
      return html`${findsAudioInput(this.query) ? this.piece('Sound', 'input') : nothing}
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
  private piece(place: SimulationPlace, folder: string) {
    return html`<simulation-folder .place=${place} .folder=${folder} .settings=${this.settings} .base=${this.base}
      .pins=${this.pins} .floodMonitor=${this.floodMonitor} .paused=${this.paused}></simulation-folder>`
  }
  private rows(fields: readonly Field[], located: boolean, settings = this.settings) {
    return html`<setting-list .fields=${fields} .settings=${settings} .pins=${this.pins} .located=${located}
      .hold=${this.view === 'changed'} .tags=${this.tagged.tags.entries} .changes=${this.changes}></setting-list>`
  }
  private content() {
    const { list, view } = this
    if (list)
      return html`${this.heading(list)}${keyed(this.query ? 'search' : [view, ...this.picked].join(),
        this.rows(list, false, view === 'changed' && !this.query ? this.base : this.settings))}`
    if (view === 'scene') return html`<scene-recipe .scene=${this.scene} .settings=${this.base} .pins=${this.pins}></scene-recipe>`
    return html`<tree-view label="All settings" .nodes=${this.tree.nodes(this.base)} .expanded=${this.expanded}
        ?paged=${this.paged} .current=${this.current} .symbol=${symbol}
        @toggle-node=${(e: CustomEvent<{ id: string; open: boolean }>) => this.unfold(e.detail)}
        @enter-node=${(e: CustomEvent<string>) => (this.current = e.detail)}
        @choose-node=${(e: CustomEvent<string>) => {
          const folder = treeTrail(this.tree.nodes(this.base), e.detail).at(-1)
          if (folder?.unused) emit(this, 'open-mixer', folder.unused)
        }}>
      ${repeat(this.bodies(), ({ id }) => id, ({ id, pieces, fields }) => html`<div slot=${id} class="folder">
        ${pieces.map(({ place, folder }) => this.piece(place, folder))}
        ${fields.length ? this.rows(fields, true) : nothing}
      </div>`)}
    </tree-view>`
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
      ${this.filtering ? this.tagStrip() : nothing}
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
        <div class="view">${this.content()}</div>
      </studio-tabs>
      ${tagging ? html`<tag-editor .subject=${this.opener?.label || settingLabel(tagging)} .tags=${tags.of(tagging)} .limit=${tagLength}
        .known=${tags.all().map(({ name }) => name)}
        @add-tag=${(e: CustomEvent<string>) => tags.add(tagging, e.detail)}
        @remove-tag=${(e: CustomEvent<string>) => tags.remove(tagging, e.detail)}
        @close-editor=${this.closeTags}></tag-editor>` : nothing}`
  }
}
customElements.define('settings-explorer', SettingsExplorer)
