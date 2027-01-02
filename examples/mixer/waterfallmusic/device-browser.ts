import {
  html,
  LitElement,
  nothing,
  type PropertyDeclarations,
  type PropertyValues,
  type TemplateResult,
} from 'lit'
import { focusedKey } from '@waterfallsim/sdk/input'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import type { SearchField } from '@waterfallsim/studio/ui/search-field'
import type { TreeNode, TreeView } from '@waterfallsim/studio/ui/tree-view'
import '@waterfallsim/studio/ui/search-field'
import '@waterfallsim/studio/ui/tag-chips'
import '@waterfallsim/studio/ui/tree-view'
import '@waterfallmusic/sdk/device-card'
import { factIcon } from '@waterfallmusic/sdk/device-fact-icons'
import { factsOf, type FactSource } from '@waterfallmusic/sdk/device-facts'
import type { DeviceFit, DeviceFitting } from '@waterfallmusic/sdk/device-fit'
import {
  DeviceShelf,
  findDevices,
  folderPlace,
  indexDevices,
  isVintageEQ,
  kindNames,
  presetFinder,
  tagList,
  tagName,
  type PresetFinder,
  type DeviceLook,
  type FoundDevices,
  type IndexedDevice,
} from '@waterfallmusic/sdk/device-finder'
import type { CatalogEntry, DeviceKind, Program } from '@waterfallmusic/sdk/track-devices'
import styles from './device-browser.css'

/** The user's choice, as the detail of `add-device`. */
export interface DeviceChoice {
  readonly key: string
  /** Load this preset too. */
  readonly program?: string
}
/** Draws the face of a device, with one of its presets if it can. */
export type DevicePreview = (key: string, program?: string) => TemplateResult | typeof nothing
export type DevicePrograms = (key: string) => readonly Program[]

const sameItems = (a: Iterable<unknown> = [], b: Iterable<unknown> = []) => {
  const [left, right] = [[...a], [...b]]
  return left.length === right.length && left.every((item, i) => item === right[i])
}
const changed = (next?: Iterable<unknown>, last?: Iterable<unknown>) => !sameItems(next, last)
const appeared = (next: unknown, last: unknown) => !next !== !last
// A mixer draws itself many times a second while a song plays, with new
// arrays and callbacks each time. Only a real difference redraws the picker.
const inputs: PropertyDeclarations = {
  entries: { attribute: false, hasChanged: changed },
  kinds: { attribute: false, hasChanged: changed },
  target: {},
  preview: { attribute: false, hasChanged: appeared },
  programs: { attribute: false, hasChanged: appeared },
  names: { attribute: false, hasChanged: appeared },
  present: { attribute: false, hasChanged: changed },
  elsewhere: {
    attribute: false,
    hasChanged: (a?: Map<string, string>, b?: Map<string, string>) =>
      changed(a?.keys(), b?.keys()) || changed(a?.values(), b?.values()),
  },
  fit: { attribute: false },
  facts: { attribute: false, hasChanged: appeared },
  groupEQ: { type: Boolean },
}

const shelf = new DeviceShelf()
/** Long enough to pass over a row with the arrow keys and not draw it. */
const settle = 90
const kindIds = Object.keys(kindNames) as DeviceKind[]
/** A device under Favorites is in its own folder as well. */
const keyOf = (id: string) => id.slice(id.indexOf('|') + 1)
const everything: DeviceLook = { query: '', tags: new Set(), place: 'all' }
const modelName = (entry: CatalogEntry) => entry.title.replace(/^EQ\+ · /, '')

/** Finds a device for a track. It puts the parts together: a search field, tags,
 * a tree and the card of one device. It knows nothing about the song: the
 * owner supplies the catalog and does the adding.
 *
 * @fires add-device {@link DeviceChoice}
 * @fires dismiss It does not bubble, so a window around it stays open.
 */
export class MusicDeviceBrowser extends LitElement {
  static override properties = {
    ...inputs,
    at: { attribute: false },
    look: { state: true },
    presets: { state: true },
    active: { state: true },
    program: { state: true },
    selectedModel: { state: true },
    step: { state: true },
    expanded: { state: true },
    shown: { state: true },
    said: { state: true },
  }
  static override styles = [...foundation, styles]
  /** Every device, from `catalog()`. */
  declare entries: readonly CatalogEntry[]
  /** The kinds that fit here, such as effects on an audio strip. All when absent. */
  declare kinds?: readonly DeviceKind[]
  /** The name of the track that gets the device. */
  declare target: string
  /** A silent picture of a device. It is asked for the selected one only. */
  declare preview?: DevicePreview
  declare programs?: DevicePrograms
  /** The same presets in any order, when there is a quicker way to list them.
   * The search reads those of every device. */
  declare names?: DevicePrograms
  /** Keys that are on this track already and cannot be added again. */
  declare present: ReadonlySet<string>
  /** Where a device with one copy for the whole song is now, by key. */
  declare elsewhere?: ReadonlyMap<string, string>
  /** What would not work on this track now, from `trackFit()`. Without it only
   * `present` greys a device out. */
  declare fit?: DeviceFitting
  /** What devices need and give. The measured table when absent. */
  declare facts?: FactSource
  /** Group EQ+ circuits when the host supplies model-specific banks. */
  declare groupEQ?: boolean
  /** Start at a device by its key, at a folder such as `midi/Melodies`, or at a
   * whole kind such as `midi`. */
  declare at?: string | undefined
  declare private look: DeviceLook
  /** The selected row: a device key, after `favorites|` there. */
  declare private active: string
  declare private program: string | undefined
  /** A narrow picker shows the tree or one device. A wide one shows both. */
  declare private step: 'tree' | 'device'
  /** Open branches while nothing is asked. A search opens what it finds. */
  declare private expanded: ReadonlySet<string>
  declare private shown:
    | { key: string; draw?: () => TemplateResult; programs: readonly Program[] }
    | undefined
  /** Read out when the arrows move through the tree from the search box. */
  declare private said: string
  private devices: readonly IndexedDevice[] = []
  private equalizers: readonly CatalogEntry[] = []
  declare private selectedModel: string | undefined
  private found: FoundDevices = {
    rows: [],
    tags: new Map(),
    near: false,
    presets: new Map(),
  }
  declare private presets: PresetFinder | undefined
  private manualProgram = false
  private nodes: readonly TreeNode[] = []
  private order: readonly string[] = []
  private favorites = shelf.favorites
  private openResults: ReadonlySet<string> | undefined
  private tags = tagList([])
  private closed = new Set<string>()
  private aim = ''
  /** The row that the search chose. A better answer replaces it until somebody chooses. */
  private led = ''
  private drawing = 0
  private reading = 0

  constructor() {
    super()
    this.entries = []
    this.target = this.active = this.said = ''
    this.present = new Set()
    this.look = everything
    this.step = 'tree'
    this.expanded = new Set(kindIds)
    // Keys pressed here belong to the picker. The song has shortcuts of its
    // own, and none may play, stop or change it from a letter typed in here.
    this.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) {
        event.preventDefault()
        this.dismiss()
      }
      event.stopPropagation()
    })
  }
  override connectedCallback() {
    super.connectedCallback()
    shelf.read()
    if (this.hasUpdated && !this.presets) this.readBanks()
    this.requestUpdate()
  }
  override disconnectedCallback() {
    window.clearTimeout(this.drawing)
    window.clearTimeout(this.reading)
    this.aim = ''
    super.disconnectedCallback()
  }

  private get search() {
    return this.renderRoot.querySelector<SearchField>('search-field')
  }
  private get tree() {
    return this.renderRoot.querySelector<TreeView>('tree-view')
  }
  /** Ready to type. A touch screen would cover the devices with its keyboard. */
  override focus(options?: FocusOptions) {
    const typing = !window.matchMedia('(pointer: coarse)').matches
    if (typing) this.search?.focus(options)
    else this.renderRoot.querySelector<HTMLElement>('.case')?.focus(options)
  }
  private dismiss() {
    this.dispatchEvent(new Event('dismiss'))
  }

  /** Something is asked, so the tree holds the answers and nothing else. */
  private get asking() {
    return !!this.look.query.trim() || this.look.tags.size > 0
  }
  private get open(): ReadonlySet<string> {
    if (!this.asking) return this.expanded
    this.openResults ??= new Set(this.nodes.map(({ id }) => id).filter(id => !this.closed.has(id)))
    return this.openResults
  }
  protected override willUpdate(changes: PropertyValues) {
    const catalogChanged = changes.has('entries') || changes.has('kinds') || changes.has('groupEQ')
    if (catalogChanged) {
      const { kinds } = this
      const entries = kinds ? this.entries.filter(({ kind }) => kinds.includes(kind)) : this.entries
      this.devices = indexDevices(entries)
      this.equalizers = this.groupEQ ? entries.filter(entry => isVintageEQ(entry.key)) : []
      this.presets = undefined
      this.readBanks()
      this.tags = tagList(entries)
    }
    const aimed = changes.has('at') ? this.at : undefined
    if (aimed) this.look = everything
    const asked = changes.has('look')
    if (asked) {
      this.closed.clear()
      this.manualProgram = false
      this.selectedModel = undefined
    } else if (changes.has('active') && this.active !== this.led && isVintageEQ(keyOf(this.active))) {
      this.selectedModel = keyOf(this.active)
    }
    const previous = this.found.presets
    // Arrow keys, previews and track edits can change the rows' appearance
    // without changing which devices and presets match the search.
    const starred = this.favorites !== shelf.favorites
    this.favorites = shelf.favorites
    const search =
      asked || !!aimed || catalogChanged || changes.has('selectedModel') || changes.has('presets') || (starred && this.look.place === 'favorites')
    if (search) {
      const found = findDevices(this.devices, this.look, shelf, this.presets, !!this.equalizers.length)
      this.found = this.groupEqualizers(found, aimed)
    }
    const hadProgram = this.manualProgram || this.program !== undefined
    let unfold = false
    const { rows } = this.found
    // Start from the best answer, or from the first device that can be added.
    // Otherwise stay on the row.
    const inside = aimed ? rows.filter(row => [row.key, row.kind, folderPlace(row)].includes(aimed)) : []
    const start = inside.find(row => !this.blocked(row.key)) ?? inside[0]
    if (start) {
      this.active = start.key
      unfold = true
      this.step = start.key === aimed ? 'device' : 'tree'
    } else if (asked || !this.listed(search || starred) || this.outdone(rows[0]?.key)) {
      const free = this.look.query.trim() ? undefined : rows.find(row => !this.blocked(row.key))
      this.active = this.led = (free ?? rows[0])?.key ?? ''
      unfold = !!this.active
    }
    // Other words can lead to the same device by another preset, or by its name.
    const key = keyOf(this.active)
    // A bank can arrive after the help text already matched this device.
    const match = this.found.presets.get(key)?.id
    const other =
      !this.manualProgram &&
      match !== this.program &&
      (asked || (!this.program && match && !previous.has(key)))
    if (this.isConnected && (this.active !== this.aim || other)) this.settleOn(this.active)

    // Build the rows after choosing the program. Its requirements can
    // change the selected row or revert the one we just left.
    const track =
      changes.has('fit') || changes.has('present') || changes.has('elsewhere') || changes.has('facts')
    const choice = changes.has('program') || (hadProgram && (changes.has('active') || changes.has('shown')))
    if (search || starred || track || choice) this.nodes = this.branches()
    if (search || starred) {
      this.order = this.walk()
      this.openResults = undefined
    }
    if (unfold) this.unfold(this.active)
  }
  private listed(changed: boolean) {
    if (!changed) return this.order.includes(this.active)
    if (!this.active.startsWith('favorites|')) return this.found.rows.some(row => row.key === this.active)
    const key = keyOf(this.active)
    return !this.asking && this.favorites.has(key) && this.devices.some(({ entry }) => entry.key === key)
  }
  /** Keep the eight-band Equalizer independent. The EQ+ row carries the
   * selected circuit's key for preview, favorites, fit and installation. */
  private groupEqualizers(found: FoundDevices, aimed?: string): FoundDevices {
    if (!this.equalizers.length) return found
    const first = found.rows.find(entry => isVintageEQ(entry.key))
    if (!first) return found
    if (aimed && isVintageEQ(aimed)) this.selectedModel = aimed
    const chosen = this.equalizers.find(entry => entry.key === this.selectedModel)
    // Search treats punctuation as whitespace. An explicit plus selects EQ+.
    const query = this.look.query.trim().toLowerCase()
    const vintage = first.key === 'strip:EQ+' && !found.presets.has(first.key)
      ? this.equalizers.find(entry => entry.key === 'strip:EQ+:program')
      : undefined
    const model = chosen ?? vintage ?? first
    if (query === 'eq+') return { ...found, rows: [model] }
    if (query === 'eq' || query === 'equalizer' || query === 'equaliser') {
      const plain = found.rows.find(entry => entry.key === 'strip:EQ')
      if (plain) return { ...found, rows: [plain, model] }
    }
    const rows = found.rows.filter(entry => !isVintageEQ(entry.key) || entry === first)
    rows[rows.indexOf(first)] = model
    return { ...found, rows }
  }
  /** Names of presets arrive late and can put another device first. */
  private outdone(best: string | undefined) {
    return !!this.look.query.trim() && this.active === this.led && this.active !== best
  }
  /** Presets can be searched too. Some banks take a moment, so read them a few
   * at a time and leave the window free to answer in between. */
  private readBanks() {
    window.clearTimeout(this.reading)
    if (!this.isConnected) return
    const keys = this.devices.map(({ entry }) => entry.key)
    const banks = new Map<string, readonly Program[]>()
    const some = () => {
      const programs = this.names ?? this.programs
      if (!programs) return
      const until = performance.now() + 8
      while (banks.size < keys.length && performance.now() < until) {
        const key = keys[banks.size]!
        banks.set(key, programs(key))
      }
      if (banks.size < keys.length) {
        this.reading = window.setTimeout(some, 16)
        return
      }
      this.presets = presetFinder(banks, this.devices, !!this.equalizers.length)
    }
    // The first picture comes before that.
    this.reading = window.setTimeout(some, 2 * settle)
  }
  private settleOn(id: string) {
    this.aim = id
    this.manualProgram = false
    const key = keyOf(id)
    this.program = this.found.presets.get(key)?.id
    // The row and its text answer at once. The picture waits for a pause.
    window.clearTimeout(this.drawing)
    this.drawing = window.setTimeout(() => this.draw(key), settle)
  }
  private draw(key: string) {
    if (!key || !this.isConnected) {
      this.shown = undefined
      return
    }
    const face = this.preview?.(key, this.program)
    this.shown = {
      key,
      programs: this.programs?.(key) ?? [],
      ...(face && face !== nothing ? { draw: () => face } : {}),
    }
  }
  private chooseModel(key: string) {
    if (!this.equalizers.some(entry => entry.key === key)) return
    this.selectedModel = key
    this.led = ''
    this.active = this.aim = key
    this.manualProgram = true
    this.program = undefined
    window.clearTimeout(this.drawing)
    this.draw(key)
  }
  /** A second press goes back to the plain device. */
  private choose(program: string) {
    this.led = ''
    this.manualProgram = true
    this.program = program === this.program ? undefined : program
    this.draw(keyOf(this.active))
  }
  protected override updated(changes: PropertyValues) {
    if (changes.has('active') && this.active) void this.tree?.showNode(this.active)
    if (changes.has('step') && changes.get('step')) this.follow()
    if (changes.has('active'))
      this.renderRoot.querySelector('.details')?.scrollTo?.({ top: 0, behavior: 'instant' })
  }
  /** Bring the chosen row into view. A picker that is still closed has no size. */
  reveal() {
    if (this.active) void this.tree?.showNode(this.active)
  }
  /** A narrow picker hides the step before. Take the focus along. */
  private follow() {
    const { activeElement } = this.shadowRoot!
    if (!activeElement || activeElement.getClientRects().length) return
    if (this.step === 'tree') this.tree?.focus()
    else this.renderRoot.querySelector<HTMLElement>('.back')?.focus()
  }

  private ask(look: Partial<DeviceLook>) {
    this.look = { ...this.look, ...look }
    this.step = 'tree'
  }
  private pick(id: string) {
    this.led = ''
    this.active = id
    this.step = 'device'
  }
  /** The preset that a device would be added with. */
  private programOf(key: string): Program | undefined {
    const { shown } = this
    const chosen = key === keyOf(this.active) && shown?.key === key
    return chosen ? shown.programs.find(({ id }) => id === this.program) : this.found.presets.get(key)
  }
  private factsHere(key: string) {
    return (this.facts ?? factsOf)(key, this.programOf(key))
  }
  private reach(key: string): DeviceFit | undefined {
    if (this.present.has(key)) return { state: 'blocked', reason: 'On this track' }
    return this.fit?.(key, this.programOf(key))
  }
  private blocked(key: string) {
    return this.reach(key)?.state === 'blocked'
  }
  private add(id = this.active) {
    const key = keyOf(id)
    if (!key || this.blocked(key)) return
    let program = id === this.active ? this.program : undefined
    // A room name can match the device before the preset index is ready.
    // On an immediate Enter, resolve only this bank with the same ranking.
    const names = this.names ?? this.programs
    if (!this.presets && !this.manualProgram && !program && names && this.look.query.trim()) {
      const row = this.devices.filter(device => device.entry.key === key)
      const presets = presetFinder(new Map([[key, names(key)]]), row, !!this.equalizers.length)
      program = findDevices(row, this.look, shelf, presets).presets.get(key)?.id
    }
    emit<DeviceChoice>(this, 'add-device', { key, ...(program ? { program } : {}) })
  }

  // ── The tree ──────────────────────────────────────────────────────────

  private branches(): readonly TreeNode[] {
    const { rows } = this.found
    const leaf = (entry: CatalogEntry, before = ''): TreeNode => {
      const { state, reason } = this.reach(entry.key) ?? {}
      return {
        id: before + entry.key,
        label: !before && this.equalizers.length && isVintageEQ(entry.key) ? 'EQ+' : entry.title,
        dim: state === 'blocked' ? 'off' : state === 'idle' ? 'soft' : undefined,
        tip: reason,
      }
    }
    const branch = (
      id: string,
      label: string,
      children: TreeNode[],
      count = children.length,
      note?: string,
    ) => ({ id, label, children, count, note }) satisfies TreeNode
    const kinds = kindIds.filter(kind => this.devices.some(({ entry }) => entry.kind === kind))
    const folders = (among: readonly CatalogEntry[], note = false) => {
      const places = new Map<string, CatalogEntry[]>()
      for (const entry of among) {
        const id = folderPlace(entry)
        const group = places.get(id)
        if (group) group.push(entry)
        else places.set(id, [entry])
      }
      return [...places].map(([id, inside]) => {
        const { folder, kind } = inside[0]!
        const kindName = note && kindNames[kind] !== folder ? kindNames[kind] : undefined
        return branch(
          id,
          folder,
          inside.map(entry => leaf(entry)),
          inside.length,
          kindName,
        )
      })
    }
    // The folder of the best answer comes first.
    if (this.asking) return folders(rows, kinds.length > 1)
    const starred = [...shelf.favorites].flatMap(
      key => this.devices.find(({ entry }) => entry.key === key)?.entry ?? [],
    )
    const kept = starred.length
      ? [
          branch(
            'favorites',
            'Favorites',
            starred.map(entry => leaf(entry, 'favorites|')),
          ),
        ]
      : []
    if (kinds.length === 1) return [...kept, ...folders(rows)]
    return [
      ...kept,
      ...kinds.map(kind => {
        const inside = rows.filter(entry => entry.kind === kind)
        const children = folders(inside)
        // One folder would only repeat its kind.
        return branch(
          kind,
          kindNames[kind],
          children.length > 1 ? children : [...(children[0]?.children ?? [])],
          inside.length,
        )
      }),
    ]
  }
  /** The devices in open branches from top to bottom, for the arrow keys. */
  private walk(nodes = this.nodes): string[] {
    return nodes.flatMap(({ id, children }) => (children ? this.walk(children) : [id]))
  }
  private trail(id: string, nodes = this.nodes): readonly string[] {
    for (const node of nodes) {
      if (node.children?.some(child => child.id === id)) return [node.id]
      const rest = node.children ? this.trail(id, node.children) : []
      if (rest.length) return [node.id, ...rest]
    }
    return []
  }
  private unfold(id: string) {
    const above = this.trail(id)
    if (this.asking) {
      for (const branch of above) if (this.closed.delete(branch)) this.openResults = undefined
    } else if (above.some(branch => !this.expanded.has(branch)))
      this.expanded = new Set([...this.expanded, ...above])
  }
  private turn(id: string, open: boolean) {
    if (this.asking) {
      if (open) this.closed.delete(id)
      else this.closed.add(id)
      this.openResults = undefined
      this.requestUpdate()
      return
    }
    const next = new Set(this.expanded)
    if (open) next.add(id)
    else next.delete(id)
    this.expanded = next
  }
  private branch(id: string, nodes = this.nodes): TreeNode | undefined {
    for (const node of nodes) {
      const found = node.id === id ? node : node.children && this.branch(id, node.children)
      if (found) return found
    }
    return undefined
  }
  private readonly rowIcon = ({ id, children, dim }: TreeNode) => {
    if (id === 'favorites') return icon('star', 14)
    if (children) return nothing
    if (dim === 'off') return factIcon('blocked', 15)
    const fact = this.factsHere(keyOf(id))?.[0]
    return fact ? factIcon(fact, 15) : html`<svg width="15" height="15" aria-hidden="true"></svg>`
  }
  /** Read after the name, along with the reason why a row is grey. */
  private readonly rowEnd = ({ id, children, dim }: TreeNode) => {
    if (children) return undefined
    const key = keyOf(id)
    const preset = key === keyOf(this.active) && this.manualProgram
      ? this.programOf(key)
      : this.found.presets.get(key)
    if (preset) return html`<small class="preset">${preset.name}</small>`
    if (this.equalizers.length && isVintageEQ(key) && !id.startsWith('favorites|')) {
      const model = this.equalizers.find(entry => entry.key === key)
      if (model) return html`<small>${modelName(model)}</small>`
    }
    const from = this.elsewhere?.get(key)
    if (from && !this.present.has(key)) return html`<small>${from}</small>`
    const facts = this.factsHere(key)
    return facts && !dim
      ? html`<music-device-facts silent .facts=${facts.slice(0, 1)}></music-device-facts>`
      : undefined
  }

  /** Move through the devices from the search box. */
  private readonly browse = focusedKey((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const rows = this.order
    const by = { ArrowDown: 1, ArrowUp: -1, PageDown: 10, PageUp: -10 }[event.key]
    if (by) {
      const id = rows[Math.max(0, Math.min(rows.length - 1, rows.indexOf(this.active) + by))]
      if (id) {
        this.led = ''
        this.active = id
        this.unfold(id)
        const node = this.branch(id)
        const { reason } = this.reach(keyOf(id)) ?? {}
        this.said = [node?.label, reason].filter(Boolean).join(', ')
      }
    } else if (event.key === 'Enter') {
      // The press that opened the picker can still be held down.
      if (!event.repeat) this.add()
    } else return
    event.preventDefault()
  })
  /** The row under the pointer or the focus. */
  private rowOf(event: Event) {
    const row = event
      .composedPath()
      .find((el): el is HTMLElement => el instanceof HTMLElement && el.getAttribute('role') === 'treeitem')
    const id = row?.dataset.id
    return id && !this.branch(id)?.children ? id : undefined
  }
  /** The tree moves its own focus. Enter adds, as it does in the search box. */
  private readonly inTree = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const id = this.rowOf(event)
    if (event.key === 'Enter' && id) {
      event.preventDefault()
      event.stopPropagation()
      if (!event.repeat && id === this.active) this.add()
      else if (!event.repeat) this.active = id
    } else if (event.key.length === 1 && /[\p{L}\p{N}]/u.test(event.key)) {
      // The letter itself lands in the search box.
      event.stopPropagation()
      this.search?.focus()
    }
  }
  // ── The parts ─────────────────────────────────────────────────────────

  private library() {
    if (this.nodes.length)
      return html`<tree-view id="devices" picks label="Devices" .nodes=${this.nodes} .expanded=${this.open} .selected=${this.active}
        .symbol=${this.rowIcon} .detail=${this.rowEnd}
        @keydown=${{ handleEvent: this.inTree, capture: true }}
        @focus-node=${(event: CustomEvent<string>) => {
          event.stopPropagation()
          this.led = ''
          if (!this.branch(event.detail)?.children) this.active = event.detail
        }}
        @dblclick=${(event: Event) => {
          const id = this.rowOf(event)
          if (id) this.add(id)
        }}
        @toggle-node=${(event: CustomEvent<{ id: string; open: boolean }>) => {
          event.stopPropagation()
          this.turn(event.detail.id, event.detail.open)
        }}
        @choose-node=${(event: CustomEvent<string>) => {
          event.stopPropagation()
          const id = event.detail
          if (this.branch(id)?.children) this.turn(id, !this.open.has(id))
          else this.pick(id)
        }}></tree-view>`
    // The count below says that there are none.
    return html`<div class="none">${icon('search', 28)}</div>`
  }

  private card(entry: CatalogEntry) {
    const { key } = entry
    const shown = this.shown?.key === key ? this.shown : undefined
    const model = this.equalizers.length && isVintageEQ(key)
    const example = model && key.startsWith('strip:EQ+:')
      ? shown?.programs.find(row => row.bank === 'Factory' && row.name === modelName(entry))
      : undefined
    const programs = example ? shown?.programs.filter(row => row !== example) : shown?.programs
    return html`<music-device-card class="details" role="region" aria-label="Selected device" .entry=${entry} .facts=${this.facts}
      .programs=${programs} .program=${this.program} .face=${shown?.draw} .loading=${!shown} .query=${this.look.query}
      .starred=${shelf.favorites.has(key)}
      @star-device=${(event: CustomEvent<boolean>) => {
        event.stopPropagation()
        shelf.star(key, event.detail)
        this.requestUpdate()
      }}
      @choose-program=${(event: CustomEvent<string>) => {
        event.stopPropagation()
        this.choose(event.detail)
      }}>${model ? html`<div class="eq-options">
        <label>Circuit
          <select .value=${key} @change=${(event: Event) => this.chooseModel((event.target as HTMLSelectElement).value)}>
            ${this.equalizers.filter(item => item.key !== 'strip:EQ+' || item.key === key).map(item => html`
              <option value=${item.key} .selected=${item.key === key} ?disabled=${this.blocked(item.key)}>
                ${item.key === 'strip:EQ+' ? 'Saved settings' : modelName(item)}
              </option>`)}
          </select>
        </label>
        ${example ? html`<button type="button" aria-pressed=${this.program === example.id}
          @click=${() => this.choose(example.id)}>${this.program === example.id ? 'Use model defaults' : 'Load example'}</button>` : nothing}
      </div>` : nothing}</music-device-card>`
  }

  protected override render() {
    const { rows } = this.found
    const { query, tags } = this.look
    const key = keyOf(this.active)
    const entry = rows.find(row => row.key === key)
    const count = rows.length === 1 ? '1 device' : rows.length + ' devices'
    const fit = entry && this.reach(entry.key)
    const blocked = fit?.state === 'blocked'
    const moves = entry?.scope === 'song' && this.elsewhere?.has(entry.key)
    const programs = entry && this.shown?.key === entry.key ? this.shown.programs : []
    const preset = programs.find(({ id }) => id === this.program)
    return html`<section class="case" tabindex="-1" data-no-tips data-step=${this.step}>
      <header class="title"><h2>Add a device</h2><span>${this.target}</span>
        <button type="button" class="close" aria-label="Close" @click=${this.dismiss}>${icon('close', 16)}</button></header>
      <div class="search"><search-field label="Search devices" placeholder=${this.programs ? 'Device, preset or tag' : 'Device or tag'}
          popup="tree" bare ?expanded=${rows.length > 0} .value=${query} @keydown=${this.browse}
          @search-change=${(event: CustomEvent<string>) => {
            event.stopPropagation()
            this.ask({ query: event.detail })
          }}></search-field>
        <button type="button" class="clear" ?disabled=${!this.asking} @click=${() => {
          this.look = everything
          this.step = 'tree'
          this.focus()
        }}>Clear</button></div>
      <tag-chips label="Tags" .tags=${this.tags.tags} .few=${this.tags.few} .chosen=${tags} .counts=${this.found.tags} .named=${tagName}
        @pick-tag=${(event: CustomEvent<string>) => {
          event.stopPropagation()
          const next = new Set(tags)
          if (!next.delete(event.detail)) next.add(event.detail)
          this.ask({ tags: next })
        }}></tag-chips>
      <div class="columns">
        <div class="library">${this.library()}</div>
        ${entry ? this.card(entry) : html`<div class="details"></div>`}
      </div>
      <footer>
        <button type="button" class="back" @click=${() => {
          this.step = 'tree'
        }}>${icon('left', 14)}Devices</button>
        <span role="status" class="count">${count}</span>
        <span class="said" aria-live="polite">${this.said}</span>
        <button type="button" class="add" ?disabled=${!entry || blocked} title=${blocked ? fit.reason : nothing} @click=${() => this.add()}>${
          entry
            ? html`${blocked ? factIcon('blocked', 15) : icon(moves ? 'onward' : 'plus', 15)}<span>${moves ? 'Move' : 'Add'} ${entry.title} to ${this.target || 'this track'}${
                preset ? html` <small>with ${preset.name}</small>` : nothing
              }</span>`
            : 'Add'
        }</button>
      </footer>
    </section>`
  }
}
customElements.define('music-device-browser', MusicDeviceBrowser)

/** A key that opens the picker as a window in the middle of the page.
 *
 * `<music-add-device .entries=${catalog()} .target=${name} .present=${keys}
 *   .fit=${trackFit(project, channel)}
 *   @add-device=${(e: CustomEvent<DeviceChoice>) => …}></music-add-device>`
 *
 * @fires add-device {@link DeviceChoice}, after the picker has closed
 */
export class MusicAddDevice extends LitElement {
  static override properties = {
    ...inputs,
    entries: { attribute: false, noAccessor: true },
    label: {},
    open: { state: true },
    at: { state: true },
  }
  static override styles = [...foundation, styles]
  private options: readonly CatalogEntry[] | (() => readonly CatalogEntry[]) = []
  /** The host can supply a reader to defer checking the whole catalog until
   * the picker opens. Consumers can still inspect the current list directly. */
  get entries(): readonly CatalogEntry[] {
    return typeof this.options === 'function' ? this.options() : this.options
  }
  set entries(options: readonly CatalogEntry[] | (() => readonly CatalogEntry[])) {
    this.options = options
    if (this.open) this.requestUpdate()
  }
  declare kinds?: readonly DeviceKind[]
  declare target: string
  declare preview?: DevicePreview
  declare programs?: DevicePrograms
  declare names?: DevicePrograms
  declare present: ReadonlySet<string>
  declare elsewhere?: ReadonlyMap<string, string>
  declare fit?: DeviceFitting
  declare facts?: FactSource
  declare groupEQ?: boolean
  /** What the key says. */
  declare label: string
  declare private open: boolean
  declare private at: string | undefined
  private watching: AbortController | undefined
  /** The window is on the page, from `showModal` until it is closed. */
  private up = false
  private readLocations?: () => ReadonlyMap<string, string>
  /** Looking for devices on every other track is only useful in the open picker. */
  set locations(read: () => ReadonlyMap<string, string>) {
    this.readLocations = read
    if (this.open) this.requestUpdate()
  }

  constructor() {
    super()
    this.target = ''
    this.present = new Set()
    this.label = 'Add device'
    this.open = false
  }
  override disconnectedCallback() {
    if (this.hasUpdated && this.panel.open) this.panel.close()
    this.closed()
    super.disconnectedCallback()
  }
  private get key() {
    return this.renderRoot.querySelector<HTMLButtonElement>('.opener')!
  }
  private get panel() {
    return this.renderRoot.querySelector('dialog')!
  }
  private get browser() {
    return this.renderRoot.querySelector<MusicDeviceBrowser>('music-device-browser')
  }
  override focus(options?: FocusOptions) {
    this.key.focus(options)
  }

  /** Open the picker, at a device by its key or at a folder such as
   * `midi/Melodies`. */
  async show(at?: string) {
    if (!this.isConnected) return
    this.reported()
    this.at = at
    if (this.open) return
    this.open = true
    this.watching = new AbortController()
    const { signal } = this.watching
    await this.updateComplete
    if (signal.aborted) return
    this.panel.showModal()
    this.up = true
    this.uncover()
    // An on-screen keyboard only changes the visual viewport.
    window.visualViewport?.addEventListener('resize', this.uncover, { signal })
    await this.browser?.updateComplete
    if (signal.aborted) return
    this.browser?.reveal()
    this.browser?.focus({ preventScroll: true })
  }
  /** A launcher can close only the picker it opened. */
  closer() {
    const { watching, at } = this
    const key = new WeakRef(this)
    return () => {
      const picker = key.deref()
      if (watching && picker?.watching === watching && picker.at === at) picker.close()
    }
  }
  close() {
    if (this.panel.open) this.panel.close()
    this.closed()
    this.key.focus({ preventScroll: true })
  }
  private closed() {
    this.watching?.abort()
    this.watching = undefined
    this.open = this.up = false
  }
  /** The browser reports a closed window with its next picture. By then the
   * picker can be open again, and that report is about the time before. */
  private readonly reported = () => {
    if (this.up && !this.panel.open) this.closed()
  }
  private readonly uncover = () => {
    const view = window.visualViewport
    const covered = view ? Math.max(0, window.innerHeight - view.height - view.offsetTop) : 0
    this.panel.style.setProperty('--covered', covered + 'px')
  }

  protected override shouldUpdate(changes: PropertyValues) {
    return this.open || changes.has('open') || changes.has('target') || changes.has('label')
  }

  protected override render() {
    return html`<button type="button" class="opener" part="key" aria-haspopup="dialog" aria-expanded=${this.open}
        @click=${() => void this.show()}>${icon('plus', 14)}${this.label}</button>
      <dialog id="picker" aria-label=${'Add a device to ' + (this.target || 'this track')} @close=${this.reported}
        @click=${(event: Event) => {
          // Only the shade around the window is the dialog itself.
          if (event.target === event.currentTarget) this.close()
        }}>${
          this.open
            ? html`<music-device-browser .entries=${this.entries} .kinds=${this.kinds} .target=${this.target} .present=${this.present} .groupEQ=${this.groupEQ}
              .preview=${this.preview} .programs=${this.programs} .names=${this.names} .elsewhere=${this.readLocations?.() ?? this.elsewhere} .fit=${this.fit} .facts=${this.facts} .at=${this.at}
              @dismiss=${this.close} @add-device=${this.close}></music-device-browser>`
            : nothing
        }</dialog>`
  }
}
customElements.define('music-add-device', MusicAddDevice)
