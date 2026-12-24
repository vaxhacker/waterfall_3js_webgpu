import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { cache } from 'lit/directives/cache.js'
import { keyed } from 'lit/directives/keyed.js'
import { repeat } from 'lit/directives/repeat.js'
import type { Crossfader } from '../sim/crossfader'
import { unassignedMacro } from '../sim/macros'
import { resetScene, resetSetting, structureChanges } from '../sim/scene-changes'
import type { Settings } from '../sim/settings'
import type { Passing } from '../sim/slides'
import { findsAudioInput, indexNextSetting, settingLabel } from './catalog'
import { ControlMarks } from './control-marks'
import type { Crumb } from './crumb-trail'
import { controlField } from './events'
import { nodeIcon } from './explorer-icon'
import { branches, ExplorerTree, fieldsIn, foldersIn, isBranch, pruned, tagId, trailTo, type ExplorerNode, type Folder, type TagBranch } from './explorer-nodes'
import { readPlace, writePlace } from './explorer-place'
import { emit, SettingsPanel, type Field } from './fields'
import type { FloodMonitor } from './flood'
import { icon } from './icons'
import { KeepFocus } from './keep-focus'
import { KeepScroll } from './keep-scroll'
import { namesMix } from './mix-controls'
import { PinController } from './pins'
import { recipeKeys } from './recipe-keys'
import { revealSetting } from './reveal'
import type { SearchField } from './search-field'
import { settingEntry } from './setting-entry'
import { inactiveSetting, searchRows } from './setting-availability'
import { describeChanges } from './setting-changes'
import { SettingFeed } from './setting-feed'
import { findSettings, known, settingsTagged } from './setting-finder'
import type { SettingList } from './setting-list'
import type { SettingMarks } from './setting-marks'
import { jumpTo, settingPlace } from './setting-place'
import type { SettingChange } from './setting-row'
import { cleanTag, TagController, tagLength, type TagMap } from './setting-tags'
import { byPlace } from './setting-tree'
import type { SettingsFolders } from './settings-folders'
import { inSpareMoments } from './spare-moments'
import type { TagEditor } from './tag-editor'
import { keptRows, openBodies, type TreeAnchor, type TreeView } from './tree-view'
import './column-splitter'
import './crumb-trail'
import './scene-recipe'
import './scene-folders'
import './search-field'
import './setting-about'
import './setting-brief'
import './setting-list'
import './setting-marks'
import './setting-row'
import './settings-folders'
import './tag-editor'
import './tag-shelf'
import styles from './styles/settings-explorer.css'

/** The folder of the A/B mix. */
const mixFolder = 'A/B'
/** In one column these stay in sight, above and below the open one. */
const sections: ReadonlySet<string> = new Set([branches.scene, branches.favorites, 'Fluid', 'World', 'Motion', 'Render'])
const nothingOpen: ReadonlySet<string> = new Set()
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

/** The setting a click or focus landed on, with whether it was its name. */
function settingAt(event: Event) {
  let named = false
  for (const at of event.composedPath()) {
    if (at === event.currentTarget) return
    if (!(at instanceof HTMLElement)) continue
    if (at.localName === 'label') named = true
    // The labels in the editor of a mapping are not the name of the setting.
    else if (at.matches('.amount')) named = false
    const key = controlField(at)
    if (key && known(key)) return { key, named }
  }
  return
}

/** Every setting in one tree: what this scene sets, what changed, favorites
 * and tags, and then all folders, down to single settings. It arranges other
 * elements and turns their events into edits. The controls themselves come
 * from the scene folders and from setting-list.
 *
 * With room for it, the settings of the chosen folder are beside the tree. In
 * one column, a row opens all its controls right under it.
 *
 * @fires tune, map-lfo, route-amount and the open events of its controls
 * @fires resize-explorer true for one narrow column, false for all of it
 * @fires explain-setting what to do about a setting that is idle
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
    narrow: { type: Boolean, reflect: true },
    query: { state: true },
    current: { state: true },
    unfolded: { state: true },
    scoped: { state: true },
    picked: { state: true },
    tagging: { state: true },
    chosen: { state: true },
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
  /** Its window is one column beside the falls, not the wide one. */
  declare narrow: boolean
  declare private query: string
  /** The id of the chosen row. */
  declare private current: string
  /** The ids of open rows, beside the settings and in one column. The first
   * show what is in a folder, the others all its controls. */
  declare private unfolded: { readonly tree: ReadonlySet<string>; readonly single?: ReadonlySet<string> | undefined }
  /** Results are only from the chosen folder. */
  declare private scoped: boolean
  /** Tags chosen as a filter in the Tags folder, in lower case. */
  declare private picked: ReadonlySet<string>
  declare private tagging: Field | undefined
  /** The setting in use. Its row has every mark, and the pane beside the
   * settings its details. */
  declare private chosen: Field | undefined
  /** Without room beside the settings, the details of this one are open under
   * them, on request. */
  declare private opened: Field | undefined
  declare private width: number
  /** Widths someone chose. 0 follows the window. */
  declare private columns: { readonly tree: number; readonly about: number }
  private readonly size = new ResizeObserver(([entry]) => {
    // A window that is hidden has no width. Keep its layout for later.
    if (entry?.contentRect.width) this.width = entry.contentRect.width
  })

  private readonly tagged = new TagController(this)
  private readonly beside = new ControlMarks(this, (field, label) => html`<setting-marks .scene=${this.base} .field=${field} .label=${label}
    .tags=${this.tagged.tags.of(field)} .was=${this.changes.get(field)?.was} ?selected=${field === this.chosen}></setting-marks>`)
  private changes: ReadonlyMap<Field, SettingChange> = new Map()
  private structure: readonly string[] = []
  /** How many of the changes are in each folder. */
  private inside: ReadonlyMap<string, number> = new Map()
  private readonly model = new ExplorerTree()
  private readonly feed = new SettingFeed()
  /** Everything, and what the tree shows of it. */
  private all: readonly ExplorerNode[] = []
  private nodes: readonly ExplorerNode[] = []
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
  private place: { readonly anchor: TreeAnchor | undefined; readonly current: string; readonly top: number } | undefined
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
    new PinController(this)
    new KeepScroll(this)
    new KeepFocus(this, () => this.holdFocus())
    const { open, single, at, tree, about } = readPlace()
    this.current = at || branches.scene
    this.unfolded = { tree: new Set(open), single: single && new Set(single) }
    this.columns = { tree, about }
    this.width = 0
    this.query = ''
    this.picked = new Set()
    this.paused = this.ready = this.narrow = this.scoped = false
    // Let controls handle arrows first. No arrow in this window, including
    // the tag editor outside the tree, should change the scene.
    this.addEventListener('keydown', (event) => {
      if (event.key.startsWith('Arrow') && !event.altKey && !event.ctrlKey && !event.metaKey) event.stopPropagation()
    })
  }

  /** The browser does not tell this element when focus moves from one of its
   * parts to another. Its shadow root hears that too. */
  protected override createRenderRoot() {
    const root = super.createRenderRoot()
    root.addEventListener('focusout', this.letGo)
    return root
  }

  override connectedCallback() {
    super.connectedCallback()
    // Know the layout before drawing it for the first time.
    this.width ||= this.clientWidth
    this.size.observe(this)
  }
  override disconnectedCallback() {
    clearTimeout(this.later)
    clearTimeout(this.waiting)
    this.waiting = undefined
    this.recipe = empty
    this.size.disconnect()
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
    this.arrange(changed, this.keepTree())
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
   * tree. Come back to the same ones, or to a row chosen in the meantime.
   * Returns whether the columns are new. */
  private keepTree() {
    const { shape, searching, tree, current } = this
    if (!this.width) return false
    const area = tree?.closest('.scroll')
    const reshaped = !!this.drawnShape && this.drawnShape !== shape
    this.drawnShape = shape
    const now = () => ({ anchor: tree && area ? tree.anchor(area) : undefined, current, top: area?.scrollTop ?? 0 })
    if (searching) {
      this.place ??= now()
      return reshaped
    }
    const place = this.place ?? (reshaped ? now() : undefined)
    this.place = undefined
    if (place) void this.updateComplete.then(async () => {
      const next = this.tree
      const scrolled = next?.closest('.scroll')
      if (!next || !scrolled) return
      if (this.current !== place.current) await next.showNode(this.current)
      // One column puts the same rows aside while a search has their place.
      else if (shape === 'one' && !reshaped) scrolled.scrollTop = place.top
      else if (!place.anchor || !(await next.restore(scrolled, place.anchor))) await next.showNode(this.current, shape === 'one' ? 'start' : 'nearest')
    })
    return reshaped
  }
  /** Work out the branches, where we are in them, and what to list. */
  private arrange(changed: PropertyValues<this>, reshaped: boolean) {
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
    this.all = this.model.nodes({ base, ...this.held, restored: new Set(this.held.changed.filter((key) => !this.changes.has(key))),
      favorites: this.favorites, tags, single: this.shape === 'one' })
    const matches = this.results()
    this.nodes = matches ? pruned(this.all, new Set(matches), base, this.asksForMix ? mixFolder : undefined) : this.all
    const trail = trailTo(this.all, this.current)
    const chosen = trail.at(-1)
    if (!chosen) this.current = branches.scene
    else if (chosen.id !== this.current) this.current = chosen.id
    this.trail = chosen ? trail.filter((node) => !node.field) : this.all.slice(0, 1)
    // The other form has rows of its own. Show the same place in them.
    if (this.width && (reshaped || (this.shape === 'one' && !this.unfolded.single)))
      this.unfold(this.current, this.shape === 'one' || this.current !== branches.scene)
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

  /** The setting whose details show, unless a macro has lost its targets. */
  private get detailed() {
    const field = this.shape === 'three' ? this.chosen : this.opened
    return field && !unassignedMacro(this.base, field) ? field : undefined
  }
  private get shape(): Shape {
    return this.width >= roomFor.three ? 'three' : this.width >= roomFor.two ? 'two' : 'one'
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
    return !!this.shadowRoot?.activeElement?.matches('setting-list, setting-row, setting-folder, settings-folders, scene-recipe')
  }
  /** The keyboard is on the A/B mix. Crossing its middle hands over the other
   * scene, but its controls stay. */
  private get mixing() {
    let at = this.shadowRoot?.activeElement
    while (at && at.localName !== 'mix-controls') at = at.shadowRoot?.activeElement
    return !!at
  }
  private get open() {
    return (this.shape === 'one' ? this.unfolded.single : this.unfolded.tree) ?? nothingOpen
  }
  private set open(ids: ReadonlySet<string>) {
    this.unfolded = { ...this.unfolded, [this.shape === 'one' ? 'single' : 'tree']: ids }
  }
  /** Open the way to a row, and the row `itself`. One column has one of its
   * top rows open at a time, which leaves the others in reach. */
  private unfold(id: string, itself: boolean) {
    const way = trailTo(this.all, id).map((node) => node.id)
    const next = new Set([...this.open, ...(itself ? way : way.slice(0, -1))])
    if (this.shape === 'one') for (const { id: top } of this.all) if (top !== way[0]) next.delete(top)
    this.open = next
  }
  /** The open rows of the tree that hold controls. */
  private get bodies(): readonly ExplorerNode[] {
    return this.shape === 'one' && !this.searching ? openBodies(this.nodes, this.open) : []
  }
  /** Something here follows live values. */
  private get live() {
    if (this.shape === 'one' && !this.searching) return this.bodies.some(({ id }) => id !== branches.scene && id !== branches.changed)
    return this.list ? this.searching || !this.current.startsWith(branches.changed) : this.trail.at(-1)?.id !== branches.scene
  }
  // The pane beside the list follows the control in use. It has a size of
  // its own, so nothing moves. Under the list only a pressed name opens it.
  // Focus that stays inside one list is not heard out here. The key that
  // moved it is, and so is a drag.
  private readonly follow = (event: Event) => {
    const found = settingAt(event)
    if (!found) return
    this.chosen = found.key
    if (this.shape === 'three' || (found.named && event.type === 'click')) this.opened = found.key
  }
  private async choose(field: Field) {
    this.chosen = this.opened = field
    await this.visitSetting(field)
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
    this.query = text
    this.picked = new Set()
    this.scoped = false
    this.toTop()
  }
  private remember() {
    const { tree, single } = this.unfolded
    writePlace({ open: [...tree], single: single && [...single], at: this.current, ...this.columns })
  }
  /** Go to a row, with the way to it open. In one column it opens, too. */
  private go(id: string) {
    this.current = id
    this.unfold(id, this.shape === 'one')
    this.remember()
  }
  /** Bring a row that has just opened to the top of its column. */
  private async toStart(id: string, focus = false) {
    await this.updateComplete
    // Its controls make the room to scroll.
    await new Promise(requestAnimationFrame)
    await (focus ? this.tree?.focusNode(id, 'start') : this.tree?.showNode(id, 'start'))
  }
  private readonly openRow = ({ detail: { id, open } }: CustomEvent<{ id: string; open: boolean }>) => {
    if (open) this.unfold(id, true)
    else this.open = new Set([...this.open].filter((other) => other !== id))
    // In one column an open row is the place you are in.
    if (this.shape === 'one') {
      this.current = id
      if (open) void this.toStart(id)
    }
    this.remember()
  }
  private readonly chooseRow = async ({ detail: id }: CustomEvent<string>) => {
    const node = trailTo(this.nodes, id).at(-1)
    if (node?.id !== id) return
    if (node.unused) return void jumpTo(this, node.unused)
    this.go(id)
    this.scoped = !node.field
    await this.updateComplete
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
    if (this.shape === 'one' && !this.searching) await this.toStart(id, true)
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
  /** Go to the folder of a tag. */
  private showTag({ detail, target }: CustomEvent<string>) {
    this.search('')
    void this.visit({ detail: tagId(detail), target })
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
  /** Go to a setting in its folder and focus its control. While another choice
   * keeps it idle, go to that one, and return what to do with it. */
  async reveal(setting: Field): Promise<string | boolean> {
    const { focus: field, hint } = settingEntry(setting, this.base)
    this.search('')
    if (!this.width) {
      // Its width picks the layout. A control found before that would go again.
      await this.updateComplete
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
    }
    const one = this.shape === 'one'
    const home = this.model.home(this.base, field, one)
    if (!home) return false
    const id = one || home.unused ? home.id : `${home.id}#${field}`
    this.go(id)
    await this.updateComplete
    await this.tree?.showNode(id)
    if (await (one ? this.renderRoot.querySelector<SettingsFolders>(`[slot="${CSS.escape(id)}"] settings-folders`)?.reveal(field) : this.showControl(field)))
      return hint ?? true
    await this.tree?.focusNode(id)
    return false
  }

  /** The path above a control and the details lead to other folders here. */
  private async visitSetting(field: Field) {
    const hint = await this.reveal(field)
    if (typeof hint === 'string') emit(this, 'explain-setting', hint)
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
    this.renderRoot.querySelector<SearchField>('search-field')?.focus(options)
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
        const { tree, single } = this.unfolded
        this.current = moved(this.current)
        this.unfolded = { tree: new Set([...tree].map(moved)), single: single && new Set([...single].map(moved)) }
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
    this.holdFocus()
    this.go(mixFolder)
    if (this.shape === 'one') return this.toStart(mixFolder, true)
    await this.updateComplete
    this.toTop()
    await this.tree?.showNode(mixFolder)
  }
  /** The way to the mix from a search for it. In its own folder it shows. */
  private foundMix() {
    const at = this.scoped ? this.trail.at(-1)?.id : undefined
    if (!this.asksForMix || (at && at !== mixFolder)) return
    if (at) return html`<scene-folder place="Mix" .settings=${this.settings} .mix=${this.mix} .ready=${this.ready}></scene-folder>`
    return html`<button class="replay" aria-description="Go to the A/B folder." @click=${this.showMix}>A/B mix controls</button>`
  }
  /** What belongs above a list of settings: how many there are, and tools for
   * the branch it is from. */
  private heading(list: readonly Field[], at: string | undefined) {
    const { scene } = this
    const say = (text: unknown) => html`<small role="status">${text}</small>`
    const mix = this.foundMix()
    if (this.query.trim())
      return html`${mix ?? nothing}${findsAudioInput(this.query) ? html`<scene-folder place="Sound" folder="input"
          .settings=${this.settings} .base=${this.base} .pins=${this.pins} .paused=${this.paused}></scene-folder>` : nothing}
        ${say(list.length ? counted(list.length) : mix ? 'No scene settings found.' : 'No settings found. Try “flow” or “light”.')}`
    if (this.picked.size || at === branches.tags)
      return html`${this.shelf()}${this.picked.size ? say(`${counted(list.length)} with the chosen tags`) : nothing}`
    if (at === branches.favorites && !list.length) return say('Pin a setting anywhere to keep it here.')
    // In one column the row above says it.
    if (at !== branches.changed) return this.shape === 'one' ? nothing : say(counted(list.length))
    const loaded = scene ? `${scene} loaded` : 'the scene loaded'
    if (!list.length && !this.structure.length) return say(`Nothing has changed since ${loaded}.`)
    const parts = list.length ? [counted(list.length), ...this.structure] : this.structure
    const summary = changeList.format(parts)
    return html`<div class="changed">
      ${say(`${summary.charAt(0).toUpperCase() + summary.slice(1)} changed since ${loaded}.`)}
      <button class="all" @click=${() => { this.holdFocus(); emit(this, 'tune', resetScene(this.origin, this.base)) }}>Reset all</button>
    </div>`
  }
  private listing(list: readonly Field[], at: string | undefined) {
    const { query, tagged, searching } = this
    const changed = !searching && !!at?.startsWith(branches.changed)
    // A key gives each list its own rows and its own length.
    return html`${this.heading(list, at)}${keyed(query.trim() ? 'search' : [searching || at, this.loads, ...this.picked].join(), html`<setting-list
      .fields=${list} .base=${this.base} .settings=${changed ? this.base : this.settings} .pins=${this.pins} .hold=${changed}
      .tags=${tagged.tags.entries} .changes=${this.changes} .selected=${this.chosen}></setting-list>`)}`
  }
  private folder(folder: Folder, single = false) {
    return html`<settings-folders .single=${single} .folder=${folder} .settings=${this.settings} .base=${this.base} .pins=${this.pins} .tags=${this.tagged.tags.entries}
      .changes=${this.changes} .floodMonitor=${this.floodMonitor} .mix=${this.mix} .ready=${this.ready} .paused=${this.paused} .selected=${this.chosen}
      @choose-folder=${this.visit}></settings-folders>`
  }
  private sceneList() {
    return html`<scene-recipe .scene=${this.scene} .settings=${this.base} .pins=${this.pins}></scene-recipe>`
  }
  private content() {
    const place = this.trail.at(-1)
    if (this.list) return this.listing(this.list, place?.id)
    return !place?.folder || place.id === branches.scene ? this.sceneList() : this.folder(place.folder)
  }
  /** What the open row of a single column holds. */
  private body({ id, folder, every }: ExplorerNode) {
    return html`<div slot=${id}>${folder ? this.folder(folder, true) : id === branches.scene ? this.sceneList()
      : every ? this.listing(every, id) : this.heading(empty, id)}</div>`
  }
  private readonly detail = (node: ExplorerNode, open: boolean) => {
    const { id, field, folder, unused } = node
    if (field) return html`<setting-brief .feed=${this.feed} .field=${field} .valueless=${open}></setting-brief>`
    // While searching, the only number is that of the matches.
    return folder && !unused && !isBranch(id) && !this.searching ? html`<folder-brief .feed=${this.feed} .folder=${folder.id}></folder-brief>` : undefined
  }
  // For the selected row.
  private readonly jump = ({ field, label }: ExplorerNode) =>
    field && settingPlace(field, this.base).window !== 'explorer' && html`<setting-jump look="compact" .scene=${this.base} unreached .field=${field} .label=${label}></setting-jump>`
  private readonly jumpRow = ({ detail: id }: CustomEvent<string>) => {
    const node = trailTo(this.nodes, id).at(-1)
    const field = node?.field ?? node?.unused
    if (node?.id === id && field) jumpTo(this, field)
  }
  /** The two buttons for all folders. One column has no room for them. */
  private spreader() {
    const place = this.trail.at(-1)
    return html`<div class="spread">
      <button aria-label=${`Expand all below ${place?.label}`} data-tip=${`Open every folder below ${place?.label}.`}
        ?disabled=${!place?.children?.length} @click=${() => this.spread(true)}>Expand all below</button>
      <button data-tip="Close every folder in the tree." ?disabled=${!this.open.size} @click=${() => this.spread(false)}>Collapse all</button>
    </div>`
  }
  private navigation() {
    const { nodes, open } = this
    const one = this.shape === 'one'
    const stays = one ? sections : nothingOpen
    const { above, below } = keptRows(nodes, open, stays)
    return html`<div class="side">
      ${one ? nothing : this.spreader()}
      <div class="scroll" style=${`--above:${above};--below:${below}`} @focusin=${this.follow} @keyup=${this.follow} @input=${this.follow} @click=${this.follow}>
        ${nodes.length ? html`<tree-view label="Settings" ?picks=${!one} .nodes=${nodes} .expanded=${open} .stays=${stays} .selected=${this.searching && !this.scoped ? '' : this.current}
          .symbol=${nodeIcon} .detail=${this.detail} .action=${this.jump} @act-node=${this.jumpRow} @toggle-node=${this.openRow} @choose-node=${this.chooseRow}>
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
    const tree = fit(columns.tree || width * (three ? usual.tree : 0.4), narrowest.tree, mostTree)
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
    const trail = () => html`<crumb-trail label="Folder path" .crumbs=${crumbs} @choose-crumb=${this.visit}></crumb-trail>`
    const settings = () => html`<section class="settings" role="region" tabindex="0" aria-label=${crumbs.at(-1)?.label ?? 'Settings'}
      @focusin=${this.follow} @keyup=${this.follow} @input=${this.follow} @click=${this.follow}><div class="view">${cache(this.content())}</div></section>`
    if (shape === 'one') return html`${cache(treeless ? settings() : this.navigation())}${this.details()}`
    const { tree, mostTree, about, mostAbout } = this.sizes
    const three = shape === 'three'
    return html`${this.navigation()}
      ${this.splitter('tree', 'Width of the tree', tree, mostTree)}
      <div class="middle">${trail()}${settings()}${three ? nothing : this.details()}</div>
      ${three ? html`${this.splitter('about', 'Width of the details', about, mostAbout)}${this.details()}` : nothing}`
  }
  private get grid() {
    const { tree, about } = this.sizes
    if (this.shape === 'one') return nothing
    return `grid-template-columns:${tree}px ${splitter}px minmax(0,1fr)${this.shape === 'three' ? ` ${splitter}px ${about}px` : ''}`
  }
  protected override render() {
    const { tagging, narrow } = this
    const { tags } = this.tagged
    return html`<div class="tools"><search-field label="Search settings" .value=${this.query}
          hint="Search by name, place, option or your own tags. Escape clears."
          @focusin=${() => inSpareMoments(indexNextSetting)}
          @search-change=${(e: CustomEvent<string>) => this.search(e.detail)}></search-field>
        <button class="square" aria-label=${narrow ? 'Make Explorer wide' : 'Make Explorer narrow'}
          data-tip=${narrow ? 'Settings and details beside the tree.' : 'One column at the right, beside the falls.'}
          @click=${() => emit(this, 'resize-explorer', !narrow)}>${icon(narrow ? 'expand' : 'collapse', 16)}</button></div>
      <div class="panes" data-shape=${this.shape} style=${this.grid}
        data-described=${this.shape === 'three' ? '' : this.detailed ?? nothing}
        @open-section=${(e: CustomEvent<Field>) => { e.stopPropagation(); void this.visitSetting(e.detail) }}
        @reset-setting=${this.resetOne}
        @pin-setting=${this.unpinned}
        @edit-tags=${this.editTags}
        @choose-setting=${(e: CustomEvent<Field>) => void this.choose(e.detail)}
        @pick-tag=${this.showTag}>
        ${this.width ? this.panes() : nothing}</div>
      ${tagging ? keyed(tagging, html`<tag-editor .subject=${this.opener?.label || settingLabel(tagging)} .tags=${tags.of(tagging)} .limit=${tagLength}
        .known=${tags.all().map(({ name }) => name)}
        @add-tag=${(e: CustomEvent<string>) => tags.add(tagging, e.detail)}
        @remove-tag=${(e: CustomEvent<string>) => tags.remove(tagging, e.detail)}
        @close-editor=${this.closeTags}></tag-editor>`) : nothing}`
  }
}
customElements.define('settings-explorer', SettingsExplorer)
