import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { cache } from 'lit/directives/cache.js'
import { keyed } from 'lit/directives/keyed.js'
import { repeat } from 'lit/directives/repeat.js'
import type { Crossfader } from '@waterfallsim/studio/scene/crossfader'
import { unassignedMacro } from '@waterfallsim/studio/scene/macros'
import { resetScene, resetSetting, structureChanges } from '@waterfallsim/studio/scene/scene-changes'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Passing } from '@waterfallsim/studio/scene/slides'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import { ControlMarks } from '@waterfallsim/studio/ui/control-marks'
import type { Crumb } from '@waterfallsim/studio/ui/crumb-trail'
import { controlField } from '@waterfallsim/studio/ui/events'
import { ExplorerFolders, inlineFolder } from '@waterfallsim/studio/ui/explorer-folders'
import { folderId, owner } from '@waterfallsim/studio/ui/folder-library'
import { nodeIcon } from '@waterfallsim/studio/ui/explorer-icon'
import { branches, ExplorerTree, fieldsIn, foldersIn, isBranch, pruned, tagId, trailTo, wholeId, type ExplorerNode, type TagBranch } from '@waterfallsim/studio/ui/explorer-nodes'
import { readPlace, writePlace } from '@waterfallsim/studio/ui/explorer-place'
import { emit, SettingsPanel, type Field } from '@waterfallsim/studio/ui/fields'
import type { FloodMonitor } from '@waterfallsim/studio/ui/flood'
import { icon } from '@waterfallsim/studio/ui/icons'
import { KeepFocus } from '@waterfallsim/studio/ui/keep-focus'
import { KeepScroll } from '@waterfallsim/studio/ui/keep-scroll'
import { namesMix } from '@waterfallsim/studio/ui/mix-controls'
import { pathFor } from '@waterfallsim/studio/ui/paths'
import { PinController } from '@waterfallsim/studio/ui/pins'
import { depths, recentSettings } from '@waterfallsim/studio/ui/recent-settings'
import { recipeKeys } from '@waterfallsim/studio/ui/recipe-keys'
import { revealSetting } from '@waterfallsim/studio/ui/reveal'
import { inactiveSetting, searchRows } from '@waterfallsim/studio/ui/setting-availability'
import { describeChanges } from '@waterfallsim/studio/ui/setting-changes'
import { SettingFeed } from '@waterfallsim/studio/ui/setting-feed'
import { findSettings, known, settingsTagged } from '@waterfallsim/studio/ui/setting-finder'
import type { SettingList } from '@waterfallsim/studio/ui/setting-list'
import type { SettingMarks } from '@waterfallsim/studio/ui/setting-marks'
import { jumpTo, settingPlace } from '@waterfallsim/studio/ui/setting-place'
import type { SettingChange } from '@waterfallsim/studio/ui/setting-row'
import { cleanTag, TagController, tagLength, type TagMap } from '@waterfallsim/studio/ui/setting-tags'
import { byPlace } from '@waterfallsim/studio/ui/setting-tree'
import type { SettingsFolders } from '@waterfallsim/studio/ui/settings-folders'
import type { TagEditor } from '@waterfallsim/studio/ui/tag-editor'
import { openBodies, type TreeAnchor, type TreeView } from '@waterfallsim/studio/ui/tree-view'
import '@waterfallsim/studio/ui/column-splitter'
import '@waterfallsim/studio/ui/crumb-trail'
import '@waterfallsim/studio/ui/scene-recipe'
import '@waterfallsim/studio/ui/scene-folders'
import '@waterfallsim/studio/ui/search-field'
import '@waterfallsim/studio/ui/setting-about'
import '@waterfallsim/studio/ui/setting-brief'
import '@waterfallsim/studio/ui/setting-folder'
import '@waterfallsim/studio/ui/setting-frame'
import '@waterfallsim/studio/ui/setting-list'
import '@waterfallsim/studio/ui/setting-marks'
import '@waterfallsim/studio/ui/setting-row'
import '@waterfallsim/studio/ui/settings-folders'
import '@waterfallsim/studio/ui/tag-editor'
import '@waterfallsim/studio/ui/tag-shelf'
import styles from './styles/settings-explorer.css'

/** The folder of the A/B mix. */
const mixFolder = 'A/B'
const noun = ['setting', 'settings'] as const
const changeList = new Intl.ListFormat('en')
const counted = (n: number) => `${n} ${noun[n === 1 ? 0 : 1]}`
const differs = (a: Settings, b: Settings) => a !== b && (Object.keys(b) as (keyof Settings)[]).some((key) => a[key] !== b[key])
const sameList = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((v, i) => v === b[i])

// Columns fit the width of the window: the tree with everything in it, then
// the settings beside it, then the details beside those.
type Shape = 'one' | 'two' | 'three'
const roomFor = { two: 480, three: 760 } as const
const narrowest = { tree: 150, settings: 230, about: 200 } as const
const usual = { tree: 0.32, about: 0.28 } as const
const splitter = 9
const empty: readonly Field[] = []

/** The setting a click or focus landed on, with the whole of its control and
 * whether it was its name. */
function settingAt(event: Event) {
  let named = false
  let found: { key: Field; named: boolean; control: HTMLElement } | undefined
  for (const at of event.composedPath()) {
    if (at === event.currentTarget) break
    if (!(at instanceof HTMLElement)) continue
    const key = controlField(at)
    if (found) {
      // A row around the control belongs to it.
      if (key === found.key) found.control = at
      continue
    }
    if (at.localName === 'label') named = true
    // The labels in the editor of a mapping are not the name of the setting.
    else if (at.matches('.amount')) named = false
    if (key && known(key)) found = { key, named, control: at }
  }
  return found
}

/** Every setting in one tree: what this scene sets, what changed, favorites
 * and tags, and then all folders, down to single settings. It arranges other
 * elements and turns their events into edits. The controls themselves come
 * from the scene folders and from setting-list.
 *
 * With room for it, the settings of the chosen folder are beside the tree, with
 * a box around the one whose details show. In one column, the control of a setting opens under its row.
 *
 * @fires tune, map-lfo, route-amount and the open events of its controls
 */
export class SettingsExplorer extends SettingsPanel {
  static override properties: PropertyDeclarations = {
    base: { attribute: false },
    origin: { attribute: false },
    passing: {},
    scene: {},
    floodMonitor: { attribute: false },
    mix: { attribute: false },
    paused: { type: Boolean },
    ready: { type: Boolean },
    query: { state: true },
    current: { state: true },
    open: { state: true },
    scoped: { state: true },
    picked: { state: true },
    tagging: { state: true },
    chosen: { state: true },
    used: { state: true },
    opened: { state: true },
    width: { state: true },
    columns: { state: true },
  }
  static override styles = [...super.styles, styles]
  /** Authored values of the side being edited. `settings` adds automation. */
  declare base: Settings
  /** The same scene as it was loaded. Changed compares against it. */
  declare origin: Settings
  /** The transition between two scenes that runs now. A blend moves every
   * setting of the scene, and none of that is an edit. */
  declare passing: Passing | undefined
  declare scene?: string
  declare floodMonitor?: FloodMonitor
  /** The open A/B mix. */
  declare mix?: Crossfader | undefined
  declare paused: boolean
  /** The scene is on screen, so a mix can start. */
  declare ready: boolean
  declare private query: string
  /** The id of the chosen row. */
  declare private current: string
  /** The ids of open rows. */
  declare private open: ReadonlySet<string>
  /** Results are only from the chosen folder. */
  declare private scoped: boolean
  /** Tags chosen as a filter in the Tags folder, in lower case. */
  declare private picked: ReadonlySet<string>
  declare private tagging: Field | undefined
  /** The setting in use. Its row has every mark, and the pane beside the
   * settings its details. */
  declare private chosen: Field | undefined
  /** The control beside the tree that was used last. */
  declare private used: HTMLElement | undefined
  /** Without room beside the settings, the details of this one are open under
   * them, on request. */
  declare private opened: Field | undefined
  declare private width: number
  /** Widths someone chose. 0 follows the window. */
  declare private columns: { readonly tree: number; readonly about: number }

  private readonly tagged = new TagController(this)
  private readonly beside = new ControlMarks(this, (field, label) => html`<setting-marks .scene=${this.base} .field=${field} .label=${label}
    .tags=${this.tagged.tags.of(field)} .was=${this.changes.get(field)?.was} ?selected=${field === this.chosen}></setting-marks>`)
  private changes: ReadonlyMap<Field, SettingChange> = new Map()
  private structure: readonly string[] = []
  /** How many of the changes are in each folder. */
  private inside: ReadonlyMap<string, number> = new Map()
  private readonly folders = new ExplorerFolders(this, () => this.current, (id, expand) => {
    this.search('')
    this.go(id)
    const trail = id.split(' › ')
    const opened = new Set(this.open)
    while (trail.length) {
      if (expand || trail.join(' › ') !== id) opened.add(trail.join(' › '))
      trail.pop()
    }
    this.open = opened
    this.remember()
  }, (id, filtered) => trailTo(filtered ? this.nodes : this.all, id).find(node => node.id === id))
  private readonly model = new ExplorerTree()
  private readonly feed = new SettingFeed()
  /** Everything, and what the tree shows of it. */
  private all: readonly ExplorerNode[] = []
  private nodes: readonly ExplorerNode[] = []
  private navigationFor: readonly ExplorerNode[] = []
  private navigationOnly: readonly ExplorerNode[] = []
  /** From the top down to the folder whose settings show. */
  private trail: readonly ExplorerNode[] = []
  private crumbs: readonly Crumb[] = []
  /** What the scene sets, as of the last pause in editing. */
  private recipe: readonly Field[] = empty
  private later: ReturnType<typeof setTimeout> | undefined
  private held: Readonly<Record<'scene' | 'changed', readonly Field[]>> = { scene: empty, changed: empty }
  /** The settings to list, or nothing when a folder shows its own controls. */
  private list: readonly Field[] | undefined
  /** Counts loaded scenes, so that each one starts with rows of its own. */
  private loads = 0
  /** The loaded scene that the rows are for. */
  private loaded: Settings | undefined
  /** The scene that the rows were last arranged for. */
  private arranged: Settings | undefined
  /** Where the tree was before a search took its rows. */
  private place: { readonly anchor: TreeAnchor | undefined; readonly current: string } | undefined
  private drawnShape: Shape | undefined
  private waiting: ReturnType<typeof setTimeout> | undefined
  /** What the marks last showed. */
  private drawnTags?: TagMap
  private drawnChanges?: ReadonlyMap<Field, SettingChange>
  private drawnChosen?: Field | undefined
  /** The marks that opened the tag editor. A macro's name comes from them. */
  private opener: SettingMarks | undefined

  constructor() {
    super()
    observeSize(this, ([entry]) => {
      // A window that is hidden has no width. Keep its layout for later.
      if (entry?.contentRect.width) this.width = entry.contentRect.width
    })
    new PinController(this)
    new KeepScroll(this)
    new KeepFocus(this, () => this.holdFocus())
    const { open, at, tree, about } = readPlace()
    this.current = at || branches.scene
    this.open = new Set(open)
    this.columns = { tree, about }
    this.width = 0
    this.query = ''
    this.picked = new Set()
    this.paused = this.ready = this.scoped = false
    // Let controls handle arrows first. No arrow in this window, including
    // the tag editor outside the tree, should change the scene.
    this.addEventListener('keydown', inputDispatcher.focused((event) => {
      if (event.key.startsWith('Arrow') && !event.altKey && !event.ctrlKey && !event.metaKey) event.stopPropagation()
    }))
  }

  /** The browser does not tell this element when focus moves from one of its
   * parts to another. Its shadow root hears that too. */
  protected override createRenderRoot() {
    const root = super.createRenderRoot()
    root.addEventListener('focusout', this.letGo)
    return root
  }

  private recent = recentSettings.read()
  private readonly refreshRecent = () => {
    const next = recentSettings.read()
    if (this.current.startsWith(branches.recent)) {
      const frozen = this.recent.keys.filter(k => next.keys.includes(k))
      next.keys = [...frozen, ...next.keys.filter(k => !frozen.includes(k))]
    }
    this.recent = next
    this.requestUpdate()
  }
  override connectedCallback() {
    recentSettings.addEventListener('change', this.refreshRecent)
    window.addEventListener('storage', this.refreshRecent)
    this.recent = recentSettings.read()
    super.connectedCallback()
    // Know the layout before drawing it for the first time.
    this.width ||= this.clientWidth
  }
  override disconnectedCallback() {
    recentSettings.removeEventListener('change', this.refreshRecent)
    window.removeEventListener('storage', this.refreshRecent)
    clearTimeout(this.later)
    clearTimeout(this.waiting)
    this.waiting = undefined
    this.recipe = empty
    super.disconnectedCallback()
  }

  /** It supplies the marks, and has no pins of its own to put them beside. */
  protected override findMarks() {
    return undefined
  }

  /** Nothing is new but values on their way: a frame of automation, or one of
   * a blend, which moves the settings of the scene as well. */
  private frameOnly(changed: PropertyValues<this>) {
    // A storage event can arrive in the same update.
    if (!changed.has('settings') || this.drawnTags !== this.tagged.tags.entries) return false
    if (changed.size === 1) return true
    // A blend keeps the effects and the macros of the scene it leaves.
    const { base, arranged } = this
    return this.passing === 'leaving' && [...changed.keys()].every((key) => key === 'settings' || key === 'base' || key === 'origin')
      && base.effectChains === arranged?.effectChains && base.macroMap === arranged.macroMap
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    if (!super.shouldUpdate(changed)) return false
    if (!this.frameOnly(changed)) return true
    // Readouts in the tree look after themselves.
    this.feed.publish({ settings: this.settings, base: this.base })
    return this.live || !!this.detailed || changed.has('base')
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
    if (changed.has('origin') || changed.has('passing')) this.countLoad(changed.has('passing') ? changed.get('passing') : this.passing)
    this.keepTree()
    this.arrange(changed)
  }
  private countLoad(before: Passing | undefined) {
    const { base, origin, passing, loaded } = this
    // The scene that a blend leads to counts once, when it is there.
    if (passing === 'leaving') return
    this.loaded = origin
    // A scene that still fades in takes edits, and has been counted.
    if (!loaded || (before === 'arriving' && (passing || !differs(loaded, base)))) return
    // A display that refuses HDR also replaces the origin. Rows stay for that.
    if (!differs({ ...loaded, hdr: origin.hdr }, origin)) return
    if (this.editing && !this.mixing) {
      // A blend brings the rows along, so the keyboard stays in the one it is
      // in. An arrow key there ends the blend, and is the first of many. A tour
      // can cut to its next scene while a pointer holds a slider here.
      if (before || this.matches(':active')) return
      this.holdFocus()
    }
    this.loads++
  }
  /** Rows held for a control go once it is let go. A pointer that is still
   * down would miss what it presses if the rows moved now. */
  private readonly letGo = () => {
    if (this.waiting || (this.held.changed.length === this.changes.size && this.held.scene.length === this.recipe.length)) return
    const release = () => {
      this.waiting = this.matches(':active') ? setTimeout(release, 50) : undefined
      if (!this.waiting) this.requestUpdate()
    }
    this.waiting = setTimeout(release)
  }
  /** Searching and another number of columns both replace the rows of the
   * tree. Come back to the same ones, or to a row chosen in the meantime. */
  private keepTree() {
    const { shape, searching, tree, current } = this
    const area = tree?.closest('.scroll')
    const reshaped = this.drawnShape && this.drawnShape !== shape
    this.drawnShape = shape
    const now = () => ({ anchor: tree && area ? tree.anchor(area) : undefined, current })
    if (searching) {
      this.place ??= now()
      return
    }
    const place = this.place ?? (reshaped ? now() : undefined)
    this.place = undefined
    if (place) void this.updateComplete.then(async () => {
      const next = this.tree
      const scrolled = next?.closest('.scroll')
      if (this.current !== place.current) await next?.showNode(this.current)
      else if (scrolled && place.anchor) await next?.restore(scrolled, place.anchor)
    })
  }
  /** Work out the branches, where we are in them, and what to list. */
  private arrange(changed: PropertyValues<this>) {
    const { base, editing } = this
    if (this.recipe === empty || changed.has('origin')) this.readRecipe()
    else if (changed.has('base')) {
      // This compares every setting. A drag does not have to wait for it.
      clearTimeout(this.later)
      this.later = setTimeout(() => { this.readRecipe(); this.requestUpdate() }, 120)
    }
    // A setting can leave a branch under the hand that drags it. Keep its
    // row until the control is let go. The mix holds none: it can hand over
    // the other scene, whose rows are its own.
    const held = editing && !this.mixing ? this.held : { scene: empty, changed: empty }
    this.held = {
      scene: byPlace(this.kept(held.scene, this.recipe)),
      changed: this.kept(held.changed, [...this.changes.keys()]),
    }
    const tags = this.ownTags()
    this.arranged = base
    const first = this.folders.start()
    if (first && !this.searching && !editing) {
      this.current = first
      const steps = first.split(' › ')
      const open = new Set(this.open)
      while (steps.length) { open.add(steps.join(' › ')); steps.pop() }
      this.open = open
    }
    this.all = this.model.nodes({ base, ...this.held, restored: new Set(this.held.changed.filter((key) => !this.changes.has(key))),
      custom: this.folders.nodes(), recent: this.recent.keys, favorites: this.favorites, tags, whole: this.shape === 'one' })
    const matches = this.results()
    this.nodes = matches ? pruned(this.all, new Set(matches), base, this.asksForMix ? mixFolder : undefined) : this.all
    if (matches) this.folders.trimSelection()
    // With a separate column for the values, list each one only there.
    if (this.shape !== 'one' && !matches && this.navigationFor !== this.all) {
      this.navigationFor = this.all
      const folders = (node: ExplorerNode): ExplorerNode => ({
        ...node, children: (node.children ?? []).filter(child => !child.field).map(folders),
      })
      this.navigationOnly = this.all.map(node => inlineFolder(node.id) ? folders(node) : node)
    }
    const trail = trailTo(this.all, this.current)
    const chosen = trail.at(-1)
    if (!chosen) this.current = branches.scene
    else if (chosen.id !== this.current) this.current = chosen.id
    this.trail = chosen ? trail.filter((node) => !node.field && !node.whole) : this.all.slice(0, 1)
    const row = editing && this.shadowRoot?.activeElement?.closest<HTMLElement>('tree-view > [slot]')
    if (row && !this.bodies.some(({ id }) => id === row.slot)) this.holdFocus()
    const crumbs = (matches ? [{ id: '', label: this.query.trim() ? 'All results' : 'Chosen tags' }, ...(this.scoped ? this.trail : [])] : this.trail)
      .map(({ id, label }) => ({ id, label }))
    if (JSON.stringify(crumbs) !== JSON.stringify(this.crumbs)) this.crumbs = crumbs
    const list = this.fields(matches)
    if (!list || !this.list || !sameList(list, this.list)) this.list = list
    this.feed.publish({ settings: this.settings, base, changes: this.changes, pins: this.pins ?? empty,
      inside: this.inside })
  }
  private readRecipe() {
    clearTimeout(this.later)
    this.recipe = recipeKeys(this.base)
  }
  private kept(before: readonly Field[], now: readonly Field[]) {
    const present = new Set(now)
    const gone = new Set(before.filter((key) => !present.has(key)))
    if (!gone.size) return now
    // Every row stays where it was, and new ones go last.
    const old = new Set(before)
    return [...before, ...now.filter((key) => !old.has(key))]
  }
  protected override updated() {
    if (this.drawnChanges === this.changes && this.drawnChosen === this.chosen && this.drawnTags === this.tagged.tags.entries) return
    this.drawnChanges = this.changes
    this.drawnChosen = this.chosen
    this.drawnTags = this.tagged.tags.entries
    this.beside.refresh()
  }

  private get inlineList() { return !this.searching && inlineFolder(this.current) }
  /** The setting whose details show, unless a macro has lost its targets. */
  private get detailed() {
    if (this.inlineList) return undefined
    const field = this.shape === 'three' ? this.chosen : this.opened
    return field && !unassignedMacro(this.base, field) ? field : undefined
  }
  private get shape(): Shape {
    return this.width >= roomFor.three && !this.inlineList ? 'three' : this.width >= roomFor.two ? 'two' : 'one'
  }
  private get searching() {
    return !!this.query.trim() || this.picked.size > 0
  }
  /** One column has no room beside the tree, so results take its place. */
  private get treeless() {
    return this.shape === 'one' && this.searching
  }
  /** A control has the keyboard, not a row, a heading or a button here. */
  private get editing() {
    const active = this.shadowRoot?.activeElement
    return !!active?.matches('setting-list, setting-row, setting-folder, settings-folders, scene-recipe') ||
      !!active?.shadowRoot?.activeElement?.matches('setting-row[inline]')
  }
  /** The keyboard is on the A/B mix. Crossing its middle hands over the other
   * scene, but its controls stay. */
  private get mixing() {
    let at = this.shadowRoot?.activeElement
    while (at && at.localName !== 'mix-controls') at = at.shadowRoot?.activeElement
    return !!at
  }
  /** The open rows of the tree that hold controls. */
  private get bodies(): readonly ExplorerNode[] {
    return this.shape === 'one' && !this.searching ? openBodies(this.nodes, this.open) : []
  }
  /** Something here follows live values. */
  private get live() {
    if (this.shape === 'one' && !this.searching) return this.bodies.length > 0
    if (this.inlineList) return false // The fields subscribe to the feed.
    return this.list ? this.searching || !this.current.startsWith(branches.changed) : this.trail.at(-1)?.id !== branches.scene
  }
  // The pane beside the list follows the control in use. It has a size of
  // its own, so nothing moves. Under the list only a pressed name opens it.
  // Focus that stays inside one list is not heard out here. The key that
  // moved it is, and so is a drag.
  private readonly follow = (event: Event) => {
    if (this.inlineList) return
    const found = settingAt(event)
    if (!found) return
    this.chosen = found.key
    if ((event.currentTarget as Element).matches('.settings')) this.used = found.control
    if (this.shape === 'three' || (found.named && event.type === 'click')) this.opened = found.key
  }
  private async choose(field: Field) {
    this.chosen = this.opened = field
    await this.reveal(field)
    this.chosen = this.opened = field
  }
  private details() {
    const { detailed: field } = this
    const wide = this.shape === 'three'
    if (!field && !wide) return nothing
    return html`<aside aria-label="About this setting" tabindex="-1">
      ${wide ? nothing : html`<button class="shut" aria-label="Close details" @click=${() => { this.opened = undefined; this.holdFocus() }}>${icon('close', 14)}</button>`}
      ${field ? keyed(field, html`<setting-about .field=${field} .settings=${this.settings} .base=${this.base} .origin=${this.origin}
        .pins=${this.pins} .tags=${this.tagged.tags.of(field)} .change=${this.changes.get(field)}></setting-about>`)
        : html`<small>Choose a setting to see what it does and what moves it.</small>`}
    </aside>`
  }

  private compare() {
    const { origin, base } = this
    this.changes = describeChanges(origin, base)
    this.structure = structureChanges(origin, base)
    this.inside = this.model.inside(base, this.changes.keys())
  }
  private get favorites() {
    return this.pins?.filter((key) => !unassignedMacro(this.base, key)) ?? []
  }
  private tagList: { from?: TagMap; base?: Settings; tags: readonly TagBranch[] } = { tags: [] }
  /** People's tags with the settings that have a control in this scene. */
  private ownTags() {
    const { base } = this
    const from = this.tagged.tags.entries
    if (this.tagList.from !== from || this.tagList.base !== base)
      this.tagList = { from, base, tags: this.tagged.tags.all().map(({ name, keys }) =>
        ({ name, keys: keys.filter(known).filter((key) => !unassignedMacro(base, key)) })) }
    return this.tagList.tags
  }
  /** What the search or the chosen tags find anywhere, best first. */
  private results(): readonly Field[] | undefined {
    if (!this.searching) return
    const { query, base, picked } = this
    const { tags } = this.tagged
    if (query.trim()) return searchRows(base, findSettings(query, base, tags))
    return byPlace([...new Set(settingsTagged(tags, (name) => picked.has(name)))]).filter((key) => !unassignedMacro(base, key))
  }
  /** The search is for the A/B mix, which has no tags. */
  private get asksForMix() {
    return !this.picked.size && namesMix(this.query)
  }
  private fields(matches: readonly Field[] | undefined): readonly Field[] | undefined {
    const place = this.trail.at(-1)
    if (matches) {
      if (!this.scoped || !place) return matches
      const here = trailTo(this.nodes, place.id).at(-1)
      const inside = new Set(here?.id === place.id ? fieldsIn(here) : [])
      // One result can stand for an insert that is not in use.
      return matches.filter((key) => inside.has(key) || (place.unused && inactiveSetting(this.base, key)))
    }
    if (!place || place.id === branches.scene || !isBranch(place.id)) return
    if (owner(place.id)) return (place.children ?? []).flatMap(row => row.field ? [row.field] : [])
    return fieldsIn(place)
  }

  /** Rows are about to go. Without this the keyboard falls to the page,
   * where the next arrow key loads another scene. */
  private holdFocus() {
    const tree = this.shape === 'one' ? this.tree : undefined
    ;(tree ?? this.renderRoot.querySelector<HTMLElement>('.settings') ?? this).focus({ preventScroll: true })
  }
  private get tree() {
    return this.renderRoot.querySelector<TreeView>('tree-view') ?? undefined
  }
  private toTop() {
    this.renderRoot.querySelector('.settings')?.scrollTo(0, 0)
  }
  private search(text: string) {
    // A previous setting's details can cover the first result below the search.
    // The separate third column still follows the selected control.
    if (text.trim()) this.opened = undefined
    this.query = text
    this.picked = new Set()
    this.scoped = false
    this.toTop()
  }
  private remember() {
    writePlace({ open: [...this.open], at: this.current, ...this.columns })
  }
  /** Go to a row, with the way to it open. */
  private go(id: string) {
    if (this.current.startsWith(branches.recent) && !id.startsWith(branches.recent)) this.recent = recentSettings.read()
    this.current = id
    this.open = new Set([...this.open, ...trailTo(this.all, id).slice(0, -1).map((node) => node.id)])
    this.remember()
  }
  private readonly openRow = ({ detail: { id, open } }: CustomEvent<{ id: string; open: boolean }>) => {
    const next = new Set(this.open)
    if (open) next.add(id)
    else next.delete(id)
    this.open = next
    // In one column an open row is the place you are in.
    if (this.shape === 'one') {
      this.current = id
      if (open && inlineFolder(id)) void this.updateComplete.then(() => this.tree?.showNode(id, 'start'))
    }
    const field = trailTo(this.nodes, id).at(-1)?.field
    if (open && field) this.chosen = field
    this.remember()
  }
  private readonly chooseRow = async ({ detail: id }: CustomEvent<string>) => {
    const node = trailTo(this.nodes, id).at(-1)
    if (node?.id !== id) return
    if (node.unused) return void jumpTo(this, node.unused)
    this.go(id)
    this.scoped = !node.field
    await this.updateComplete
    if (node.field && this.inlineList) return
    if (node.field) {
      this.chosen = node.field
      if (this.opened) this.opened = node.field
      await this.showControl(node.field)
    } else this.toTop()
  }
  private readonly visit = async ({ detail: id, target }: Pick<CustomEvent<string>, 'detail' | 'target'>) => {
    // A heading goes away with its folder. The path stays.
    if ((target as Element).localName !== 'crumb-trail') this.holdFocus()
    if (id) this.go(id)
    else this.scoped = false
    await this.updateComplete
    if (this.shape === 'one' && !this.searching) await this.tree?.focusNode(id, 'start')
    else {
      this.toTop()
      if (id) await this.tree?.showNode(id)
    }
  }
  /** Open or close every folder below the chosen one, or in the whole tree. */
  private spread(open: boolean) {
    const place = this.trail.at(-1)
    const here = place && trailTo(this.nodes, place.id).at(-1)
    if (open && here) this.open = new Set([...this.open, ...trailTo(this.all, here.id).map(({ id }) => id), ...foldersIn(here)])
    else if (!open) {
      // The button has nothing left to close.
      this.tree?.focus({ preventScroll: true })
      this.open = new Set()
    }
    this.remember()
  }
  private resetOne({ detail }: CustomEvent<Field>) {
    // A reset removes its row from Changed. Give the keyboard a stable
    // destination and let the list release rows held during a drag.
    if (this.current.startsWith(branches.changed) && !this.searching) this.holdFocus()
    this.tune(resetSetting(this.origin, this.base, detail))
  }
  /** An unpinned setting leaves Favorites, and its row goes. */
  private readonly unpinned = () => {
    if (this.current.startsWith(branches.favorites) && !this.searching) this.holdFocus()
  }
  /** Go to the folder of a tag. In one column it opens there. */
  private showTag({ detail, target }: CustomEvent<string>) {
    const id = tagId(detail)
    this.search('')
    if (this.shape === 'one') this.open = new Set([...this.open, id])
    void this.visit({ detail: id, target })
  }
  private pick(tag: string) {
    const picked = new Set(this.picked)
    const name = tag.toLowerCase()
    if (!picked.delete(name)) picked.add(name)
    this.picked = picked
    this.scoped = false
    this.toTop()
  }

  /** Put the keyboard on a control in the settings that show now. */
  private async showControl(field: Field) {
    const list = this.renderRoot.querySelector<SettingList>('.settings setting-list')
    if (list) return (await list.show(field)) && revealSetting(list, field)
    return this.renderRoot.querySelector<SettingsFolders>('.settings settings-folders')?.reveal(field) ?? false
  }
  /** Restore a panel's place, even if Explorer was closed in another branch. */
  async showFolder(path: string) {
    this.search('')
    await this.updateComplete
    this.go(path)
    this.open = new Set([...this.open, ...trailTo(this.all, path).map(node => node.id)])
    this.remember()
    await this.updateComplete
    await this.tree?.focusNode(path, this.shape === 'one' ? 'start' : 'nearest')
  }
  /** Go to a setting in its folder and focus its control. */
  async reveal(field: Field) {
    this.search('')
    if (!this.width) {
      // Its width picks the layout. A control found before that would go again.
      await this.updateComplete
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
    }
    const home = this.model.home(this.base, field)
    if (!home) return false
    const id = home.unused ? home.id : `${home.id}#${field}`
    this.go(id)
    if (this.shape === 'one' && !home.unused) this.open = new Set([...this.open, id])
    this.remember()
    await this.updateComplete
    await this.tree?.showNode(id)
    if (this.shape === 'one') {
      const row = this.renderRoot.querySelector<SettingsPanel>(`[slot="${CSS.escape(id)}"] setting-row`)
      if (row && (await revealSetting(row, field))) return true
    } else if (await this.showControl(field)) return true
    await this.tree?.focusNode(id)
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
    // Its button is hidden once another setting is in use.
    if (this.shadowRoot?.activeElement?.localName === 'tag-editor') this.holdFocus()
  }
  override focus(options?: FocusOptions) {
    this.renderRoot.querySelector<HTMLElement>('search-field, parameter-picker')?.focus(options)
  }

  private shelf() {
    const { tags } = this.tagged
    return html`<tag-shelf .tags=${this.ownTags().map(({ name, keys }) => ({ name, count: keys.length }))}
      .picked=${this.picked} .noun=${noun} .limit=${tagLength}
      hint="Select a setting and use the tag button beside it to add your own tags."
      @pick-tag=${(e: CustomEvent<string>) => { e.stopPropagation(); this.pick(e.detail) }}
      @clear-tags=${() => { this.holdFocus(); this.picked = new Set() }}
      @rename-tag=${({ detail: { from, to } }: CustomEvent<{ from: string; to: string }>) => {
        const name = cleanTag(to)
        if (!name) return
        tags.rename(from, name)
        const [was, now] = [tagId(from), tagId(name)]
        const moved = (id: string) => id === was || id.startsWith(`${was}#`) ? now + id.slice(was.length) : id
        this.current = moved(this.current)
        this.open = new Set([...this.open].map(moved))
        this.remember()
        this.picked = new Set([...this.picked].map((tag) => (tag === from.toLowerCase() ? name.toLowerCase() : tag)))
      }}
      @delete-tag=${(e: CustomEvent<string>) => {
        tags.delete(e.detail)
        // The list closes with its last tag.
        if (!tags.all().length) this.holdFocus()
      }}></tag-shelf>`
  }
  /** Go to the folder of the A/B mix, with its controls on show. */
  private async showMix() {
    this.search('')
    const id = this.shape === 'one' ? wholeId(mixFolder) : mixFolder
    this.holdFocus()
    this.go(id)
    if (this.shape === 'one') this.open = new Set([...this.open, id])
    this.remember()
    await this.updateComplete
    if (this.shape === 'one') {
      // Wait for the controls to make room to scroll. Leave the keyboard
      // where the user put it if they moved on before the next frame.
      await new Promise(requestAnimationFrame)
      const tree = this.tree
      if (tree && (document.activeElement === document.body || this.shadowRoot?.activeElement === tree))
        await tree.focusNode(id, 'start')
    } else {
      this.toTop()
      await this.tree?.showNode(id)
    }
  }
  /** The way to the mix from a search for it. In its own folder it shows. */
  private foundMix() {
    const at = this.scoped ? this.trail.at(-1)?.id : undefined
    if (!this.asksForMix || (at && at !== mixFolder)) return
    if (at) return html`<scene-folder place="Mix" .settings=${this.settings} .mix=${this.mix} .ready=${this.ready}></scene-folder>`
    return html`<button class="replay" aria-description="Go to the A/B folder." @click=${this.showMix}>A/B mix controls</button>`
  }
  private heading(list: readonly Field[]) {
    const { scene } = this
    const say = (text: unknown) => html`<small role="status">${text}</small>`
    const mix = this.foundMix()
    if (this.query.trim())
      return html`${mix ?? nothing}${say(list.length ? counted(list.length) : mix ? 'No scene settings found.' : 'No settings found. Try “flow” or “light”.')}`
    const at = this.trail.at(-1)?.id
    if (this.picked.size || at === branches.tags)
      return html`${this.shelf()}${this.picked.size ? say(`${counted(list.length)} with the chosen tags`) : nothing}`
    if (at && owner(at)) return html`${this.folders.header(at)}
      ${!list.length && this.shape !== 'one' ? say(folderId(at) ? 'Add settings or drag them here.' : 'Create a folder or choose one in the tree.') : nothing}`
    const panel = () => list.length && at ? html`<button class="all" aria-label="Open as compact panel" @click=${() => this.folders.openPanel(at)}>Panel</button>` : nothing
    if (at === branches.recent) return html`<div class="changed">${panel()}
      ${say(list.length ? 'Edited on this device' : 'Adjust a control to see it here.')}
      <select aria-label="Recent settings limit" @change=${(e: Event) => recentSettings.trim(Number((e.target as HTMLSelectElement).value))}>
        ${depths.map(n => html`<option ?selected=${this.recent.depth === n}>${n}</option>`)}</select>
      <button class="all" ?disabled=${!list.length} @click=${() => recentSettings.remove()}>Clear</button></div>`
    if (at === branches.favorites && list.length) return html`<div class="changed">${say('Pinned settings')}${panel()}</div>`
    if (at === branches.favorites) return say('Pin a setting anywhere to keep it here.')
    if (at?.startsWith(branches.tags) && list.length) return html`<div class="changed">${say(counted(list.length))}${panel()}</div>`
    if (at !== branches.changed) return say(counted(list.length))
    const loaded = scene ? `${scene} loaded` : 'the scene loaded'
    if (!list.length && !this.structure.length) return say(`Nothing has changed since ${loaded}.`)
    const parts = list.length ? [counted(list.length), ...this.structure] : this.structure
    const summary = changeList.format(parts)
    return html`<div class="changed">
      ${say(`${summary.charAt(0).toUpperCase() + summary.slice(1)} changed since ${loaded}.`)}
      <button class="all" @click=${() => { this.holdFocus(); emit(this, 'tune', resetScene(this.origin, this.base)) }}>Reset all</button>
    </div>`
  }
  private listing(list: readonly Field[]) {
    const { current, query, tagged, searching } = this
    if (this.inlineList) {
      const folder = this.trail.at(-1)
      return html`${this.heading(list)}${list.length && folder ? html`<tree-view fields picks .label=${folder.label}
        .nodes=${folder.children?.filter(row => row.field)} .selected=${current} .detail=${this.detail}
        .decorate=${this.folders.decorate} @choose-node=${this.chooseRow}></tree-view>` : nothing}`
    }
    const changed = !searching && current.startsWith(branches.changed)
    // A key gives each list its own rows and its own length.
    return html`${this.heading(list)}${keyed(query.trim() ? 'search' : [searching || this.trail.at(-1)?.id, this.loads, ...this.picked].join(), html`<setting-list
      .fields=${list} .base=${this.base} .settings=${changed ? this.base : this.settings} .pins=${this.pins} .hold=${changed}
      .tags=${tagged.tags.entries} .changes=${this.changes} .selected=${this.chosen}></setting-list>`)}`
  }
  private content() {
    const { list, base, pins } = this
    if (list) return this.listing(list)
    const place = this.trail.at(-1)
    if (!place?.folder || place.id === branches.scene) return html`<scene-recipe .scene=${this.scene} .settings=${base} .pins=${pins}></scene-recipe>`
    return html`<settings-folders .folder=${place.folder} .settings=${this.settings} .base=${base} .pins=${pins} .tags=${this.tagged.tags.entries}
      .changes=${this.changes} .floodMonitor=${this.floodMonitor} .mix=${this.mix} .ready=${this.ready} .paused=${this.paused} .selected=${this.chosen}
      @choose-folder=${this.visit}></settings-folders>`
  }
  /** What the open row of a single column holds. */
  private body({ id, field, whole }: ExplorerNode) {
    const { settings, base, pins, changes } = this
    if (whole) return html`<div slot=${id}><setting-folder .folder=${whole} .settings=${settings} .base=${base} .pins=${pins}
      .tags=${this.tagged.tags.entries} .changes=${changes} .floodMonitor=${this.floodMonitor} .mix=${this.mix} .ready=${this.ready} .paused=${this.paused} .selected=${this.chosen}></setting-folder></div>`
    if (!field) return nothing
    const inactive = inactiveSetting(base, field)
    return html`<div slot=${id}>
      <setting-row unnamed .located=${inactive !== 'insert'} .field=${field} .path=${pathFor(field)} .inactive=${inactive}
        .settings=${settings} .pins=${pins} .tags=${this.tagged.tags.of(field)} .change=${changes.get(field)}
        .selected=${field === this.chosen}></setting-row>
      <button class="more" aria-label=${`Details of ${settingLabel(field)}`} @click=${() => { this.chosen = this.opened = field }}>Details</button>
    </div>`
  }
  private readonly detail = (node: ExplorerNode, open: boolean) => {
    const { id, field, folder, unused } = node
    if (field && !this.searching && inlineFolder(id)) return html`<setting-row inline compactSliders .field=${field}
      .alias=${node.label} .feed=${this.feed}
      @click=${(event: Event) => event.stopPropagation()}></setting-row>`
    if (field) return html`<setting-brief .feed=${this.feed} .field=${field} .valueless=${open}></setting-brief>`
    // While searching, the only number is that of the matches.
    return folder && !unused && !isBranch(id) && !this.searching ? html`<folder-brief .feed=${this.feed} .folder=${folder.id}></folder-brief>` : undefined
  }
  // For the selected row. In one column the control open under it has its own.
  private readonly jump = ({ id, field, label }: ExplorerNode) =>
    !inlineFolder(id) && field && settingPlace(field, this.base).window !== 'explorer' && html`<setting-jump look="compact" .scene=${this.base} unreached .field=${field} .label=${label}></setting-jump>`
  private navigation() {
    const place = this.trail.at(-1)
    const one = this.shape === 'one'
    const nodes = one || this.searching ? this.nodes : this.navigationOnly
    const selected = this.inlineList && !one ? place?.id : this.current
    return html`<div class="side">
      <div class="spread">
        <button aria-label=${`Expand all below ${place?.label}`} data-tip=${`Open every folder below ${place?.label}.`}
          ?disabled=${!place?.children?.length} @click=${() => this.spread(true)}>Expand all below</button>
        <button data-tip="Close every folder in the tree." ?disabled=${!this.open.size} @click=${() => this.spread(false)}>Collapse all</button>
      </div>
      ${one && place && owner(place.id) ? this.folders.header(place.id)
        : one && place && isBranch(place.id) && !place.count ? html`<div class="note">${this.heading(empty)}</div>`
        : one && (place?.id === branches.changed || place?.id === branches.favorites || place?.id?.startsWith(branches.tags) || place?.id === branches.recent) ? html`<div class="note">${this.heading(fieldsIn(place))}</div>` : nothing}
      <div class="scroll" @focusin=${this.follow} @keyup=${inputDispatcher.focused(this.follow)} @input=${this.follow} @click=${this.follow}>
        ${nodes.length ? html`<tree-view label="Settings" ?picks=${!one} .nodes=${nodes} .expanded=${this.open} .selected=${this.searching && !this.scoped ? '' : selected}
          .decorate=${this.folders.decorate} .symbol=${nodeIcon} .detail=${this.detail} .action=${this.jump} @toggle-node=${this.openRow} @choose-node=${this.chooseRow}>
          ${repeat(this.bodies, ({ id }) => id, (node) => this.body(node))}
        </tree-view>` : html`<small>Nothing to show in the folders.</small>`}
      </div>
    </div>`
  }
  /** The widths in use, and how far each column can go. */
  private get sizes() {
    const { width, columns, shape } = this
    const three = shape === 'three'
    const free = width - splitter * (three ? 2 : 1) - narrowest.settings
    const fit = (value: number, least: number, most: number) => Math.round(Math.max(least, Math.min(most, value)))
    const mostTree = free - (three ? narrowest.about : 0)
    const tree = fit(columns.tree || width * (three || this.inlineList ? usual.tree : 0.4), narrowest.tree, mostTree)
    const mostAbout = free - tree
    return { tree, mostTree, mostAbout, about: fit(columns.about || width * usual.about, narrowest.about, mostAbout) }
  }
  private splitter(column: 'tree' | 'about', label: string, value: number, most: number) {
    const set = (width: number) => (this.columns = { ...this.columns, [column]: width })
    return html`<column-splitter ?trailing=${column === 'about'} .label=${label} .value=${value} .min=${narrowest[column]} .max=${most}
      @resize-column=${(e: CustomEvent<number>) => set(e.detail)} @resize-end=${() => this.remember()}
      @resize-reset=${() => { set(0); this.remember() }}></column-splitter>`
  }
  private panes() {
    const { shape, treeless, crumbs } = this
    const trail = html`<crumb-trail label="Folder path" .crumbs=${crumbs} @choose-crumb=${this.visit}></crumb-trail>`
    const settings = () => html`<section class="settings" role="region" tabindex="0" aria-label=${crumbs.at(-1)?.label ?? 'Settings'}
      @focusin=${this.follow} @keyup=${inputDispatcher.focused(this.follow)} @input=${this.follow} @click=${this.follow}><div class="view">${cache(this.content())}
        <setting-frame .field=${this.detailed} .used=${this.used} .view=${this.list ?? this.trail.at(-1)?.id}></setting-frame></div></section>`
    if (shape === 'one') {
      const collapsed = !treeless && !this.searching && this.current === branches.scene && !this.open.has(branches.scene)
      return html`${collapsed ? html`<div class="note">Expand This scene to explore its settings.</div>` : trail}${treeless ? settings() : this.navigation()}${this.details()}`
    }
    const { tree, mostTree, about, mostAbout } = this.sizes
    const three = shape === 'three'
    return html`${this.navigation()}
      ${this.splitter('tree', 'Width of the tree', tree, mostTree)}
      <div class="middle">${trail}${settings()}${three ? nothing : this.details()}</div>
      ${three ? html`${this.splitter('about', 'Width of the details', about, mostAbout)}${this.details()}` : nothing}`
  }
  private get grid() {
    const { tree, about } = this.sizes
    if (this.shape === 'one') return nothing
    return `grid-template-columns:${tree}px ${splitter}px minmax(0,1fr)${this.shape === 'three' ? ` ${splitter}px ${about}px` : ''}`
  }
  protected override render() {
    const { tagging } = this
    const { tags } = this.tagged
    return html`${this.folders.picking ? nothing : html`<search-field label="Search settings" .value=${this.query}
        hint="Search by name, place, option or your own tags. Escape clears."
        @search-change=${(e: CustomEvent<string>) => this.search(e.detail)}></search-field>`}
      <div class="panes" data-shape=${this.shape} style=${this.grid}
        data-described=${this.shape === 'three' ? '' : this.detailed ?? nothing}
        @open-section=${(e: CustomEvent<Field>) => { e.stopPropagation(); void this.reveal(e.detail) }}
        @reset-setting=${this.resetOne}
        @pin-setting=${this.unpinned}
        @edit-tags=${this.editTags}
        @choose-setting=${(e: CustomEvent<Field>) => void this.choose(e.detail)}
        @pick-tag=${this.showTag}>
        ${this.width ? this.panes() : nothing}</div>
      ${this.folders.overlays()}
      ${tagging ? keyed(tagging, html`<tag-editor .subject=${this.opener?.label || settingLabel(tagging)} .tags=${tags.of(tagging)} .limit=${tagLength}
        .known=${tags.all().map(({ name }) => name)}
        @add-tag=${(e: CustomEvent<string>) => tags.add(tagging, e.detail)}
        @remove-tag=${(e: CustomEvent<string>) => tags.remove(tagging, e.detail)}
        @close-editor=${this.closeTags}></tag-editor>`) : nothing}`
  }
}
customElements.define('settings-explorer', SettingsExplorer)
