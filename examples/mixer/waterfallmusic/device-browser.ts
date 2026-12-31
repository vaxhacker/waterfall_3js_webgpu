import {
  html,
  LitElement,
  nothing,
  type PropertyDeclarations,
  type PropertyValues,
  type TemplateResult,
} from 'lit'
import { live } from 'lit/directives/live.js'
import { repeat } from 'lit/directives/repeat.js'
import { focusedKey } from '@waterfallsim/sdk/input'
import { emit } from '@waterfallsim/studio/ui/events'
import { icon } from '@waterfallsim/studio/ui/icons'
import type { TreeNode, TreeView } from '@waterfallsim/studio/ui/tree-view'
import '@waterfallsim/studio/ui/app-preview'
import '@waterfallsim/studio/ui/tree-view'
import {
  DeviceShelf,
  findDevices,
  folderPlace,
  indexDevices,
  kindNames,
  wayOut,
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
export type DevicePreview = (key: string) => TemplateResult | typeof nothing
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
  present: { attribute: false, hasChanged: changed },
  elsewhere: {
    attribute: false,
    hasChanged: (a?: Map<string, string>, b?: Map<string, string>) =>
      changed(a?.keys(), b?.keys()) || changed(a?.values(), b?.values()),
  },
}

const shelf = new DeviceShelf()
/** Long enough to pass over a row with the arrow keys and not draw it. */
const settle = 90

/** Finds a device for a track. It knows nothing about the song: the owner
 * supplies the catalog and does the adding.
 *
 * @fires add-device {@link DeviceChoice}
 * @fires dismiss It does not bubble, so a window around it stays open.
 */
export class MusicDeviceBrowser extends LitElement {
  static override properties = {
    ...inputs,
    at: { attribute: false },
    look: { state: true },
    active: { state: true },
    program: { state: true },
    step: { state: true },
    expanded: { state: true },
    shown: { state: true },
  }
  static override styles = [styles]
  /** Every device, from `catalog()`. */
  declare entries: readonly CatalogEntry[]
  /** The kinds that fit here, such as effects on an audio strip. All when absent. */
  declare kinds?: readonly DeviceKind[]
  /** The name of the track that gets the device. */
  declare target: string
  /** A silent picture of a device. It is asked for the highlighted row only. */
  declare preview?: DevicePreview
  declare programs?: DevicePrograms
  /** Keys that are on this track already and cannot be added again. */
  declare present: ReadonlySet<string>
  /** Where a device with one copy for the whole song is now, by key. */
  declare elsewhere?: ReadonlyMap<string, string>
  /** Start at a device by its key, or at a folder such as `midi/Note tools`. */
  declare at?: string | undefined
  declare private look: DeviceLook
  /** The highlighted row. */
  declare private active: string
  declare private program: string | undefined
  /** A narrow picker shows one step at a time. A wide one shows all three. */
  declare private step: 'places' | 'results' | 'device'
  declare private expanded: ReadonlySet<string>
  declare private shown:
    | { key: string; draw?: () => TemplateResult; programs: readonly Program[] }
    | undefined
  private devices: readonly IndexedDevice[] = []
  private found: FoundDevices = {
    rows: [],
    counts: new Map(),
    tags: new Map(),
    presets: new Map(),
    near: false,
  }
  private tagNames: readonly string[] = []
  private tagStop = ''
  private aim = ''
  private drawing = 0

  constructor() {
    super()
    this.entries = []
    this.target = this.active = ''
    this.present = new Set()
    this.look = { query: '', tags: new Set(), place: 'all' }
    this.step = 'places'
    this.expanded = new Set(Object.keys(kindNames))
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
    this.requestUpdate()
  }
  override disconnectedCallback() {
    window.clearTimeout(this.drawing)
    super.disconnectedCallback()
  }

  private get search() {
    return this.renderRoot.querySelector<HTMLInputElement>('input')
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

  protected override willUpdate(changes: PropertyValues) {
    if (changes.has('entries') || changes.has('kinds')) {
      const { kinds } = this
      const entries = kinds ? this.entries.filter(({ kind }) => kinds.includes(kind)) : this.entries
      this.devices = indexDevices(entries)
      const uses = new Map<string, number>()
      for (const { tags } of entries) for (const tag of tags) uses.set(tag, (uses.get(tag) ?? 0) + 1)
      this.tagNames = [...uses.keys()].sort((a, b) => uses.get(b)! - uses.get(a)! || a.localeCompare(b))
    }
    const aimed = changes.has('at') ? this.at : undefined
    const wanted = this.devices.find(({ entry }) => entry.key === aimed)?.entry
    if (aimed) {
      this.look = { query: '', tags: new Set(), place: wanted ? folderPlace(wanted) : aimed }
      this.step = wanted ? 'device' : 'results'
    }
    const asked = changes.has('look')
    const { place } = this.look
    if ((place === 'favorites' || place === 'recent') && !this.listed(place).length)
      this.look = { ...this.look, place: 'all' }
    this.found = findDevices(this.devices, this.look, shelf)
    const { rows } = this.found
    // A search starts from its best answer and a folder from the first device
    // that can be added. Otherwise stay on the row.
    if (asked || !rows.some(row => row.key === this.active)) {
      const free =
        wanted ?? (this.look.query.trim() ? undefined : rows.find(row => !this.present.has(row.key)))
      this.active = (free ?? rows[0])?.key ?? ''
    }
    const moved = this.active !== this.aim
    if (moved) this.settleOn(this.active)
    // The preset that the search found comes along with its device.
    const preset = this.found.presets.get(this.active)
    if (asked || moved) this.program = preset && 'factory:' + preset
  }
  private settleOn(key: string) {
    this.aim = key
    // The row and its text answer at once. The picture waits for a pause.
    window.clearTimeout(this.drawing)
    this.drawing = window.setTimeout(() => {
      if (!key || !this.isConnected) {
        this.shown = undefined
        return
      }
      const face = this.preview?.(key)
      this.shown = {
        key,
        programs: this.programs?.(key) ?? [],
        ...(face && face !== nothing ? { draw: () => face } : {}),
      }
    }, settle)
  }
  protected override updated(changes: PropertyValues) {
    if (changes.has('active')) {
      this.reveal()
      // The next story starts at its first line, however far this one was read.
      const words = this.renderRoot.querySelector('.words')
      if (words) words.scrollTop = 0
    }
    if (changes.has('step') && changes.get('step')) this.follow()
  }
  /** Bring the chosen row into view. A picker that is still closed has no size. */
  reveal() {
    const list = this.renderRoot.querySelector<HTMLElement>('[role=listbox]')
    const row = list?.querySelector<HTMLElement>('[aria-selected=true]')
    if (!list || !row) return
    const item = row.getBoundingClientRect()
    const box = list.getBoundingClientRect()
    if (item.top < box.top) list.scrollTop += item.top - box.top
    else if (item.bottom > box.bottom) list.scrollTop += item.bottom - box.bottom
  }
  /** A narrow picker hides the step before. Take the focus along. */
  private follow() {
    const { activeElement } = this.shadowRoot!
    if (!activeElement || activeElement.getClientRects().length) return
    if (this.step === 'places') this.renderRoot.querySelector<TreeView>('tree-view')?.focus()
    else if (this.step === 'results') this.toResults()
    else this.renderRoot.querySelector<HTMLElement>('.add')?.focus()
  }
  private toResults() {
    this.renderRoot.querySelector<HTMLElement>('[role=listbox], .out')?.focus({ preventScroll: true })
  }

  private listed(place: 'favorites' | 'recent') {
    const keys = place === 'favorites' ? shelf.favorites : new Set(shelf.recent)
    return this.devices.filter(({ entry }) => keys.has(entry.key))
  }
  private ask(look: Partial<DeviceLook>) {
    this.look = { ...this.look, ...look }
    this.step = 'results'
  }
  private pick(key: string) {
    this.active = key
    this.step = 'device'
  }
  private add(key = this.active) {
    if (!key || this.present.has(key)) return
    const program = key === this.active ? this.program : undefined
    shelf.use(key)
    emit<DeviceChoice>(this, 'add-device', { key, ...(program ? { program } : {}) })
  }

  /** The same keys work from the search box and from the results. */
  private readonly browse = focusedKey((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const { rows } = this.found
    const { key } = event
    const list = event.currentTarget !== this.search
    const at = rows.findIndex(row => row.key === this.active)
    const go = (to: number) => {
      const row = rows[Math.max(0, Math.min(rows.length - 1, to))]
      if (row) this.active = row.key
    }
    if (key === 'ArrowDown') go(at + 1)
    else if (key === 'ArrowUp') go(at - 1)
    else if (key === 'PageDown') go(at + 10)
    else if (key === 'PageUp') go(at - 10)
    else if (list && key === 'Home') go(0)
    else if (list && key === 'End') go(rows.length - 1)
    else if (list && key === 'ArrowLeft') {
      this.step = 'places'
      void this.updateComplete.then(() => this.renderRoot.querySelector<TreeView>('tree-view')?.focus())
    } else if (key === 'Enter') {
      // The press that opened the picker can still be held down.
      if (event.repeat) return event.preventDefault()
      if (rows.length) this.add()
      else this.look = this.out()?.look ?? this.look
    } else {
      // The letter itself lands in the search box.
      if (list && key.length === 1 && key !== ' ') this.search?.focus()
      return
    }
    event.preventDefault()
  })
  private readonly alongTags = focusedKey((event: KeyboardEvent) => {
    const keys = [...this.renderRoot.querySelectorAll<HTMLButtonElement>('.tags button:enabled')]
    const at = keys.indexOf(event.target as HTMLButtonElement)
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: keys.length - 1 }[event.key]
    if (to === undefined) return
    event.preventDefault()
    const next = keys[(to + keys.length) % keys.length]
    this.tagStop = next?.value ?? ''
    next?.focus()
    this.requestUpdate()
  })

  private placeName() {
    const { place } = this.look
    if (place === 'all') return 'All devices'
    if (place === 'favorites') return 'Favorites'
    if (place === 'recent') return 'Recent'
    const slash = place.indexOf('/')
    return slash < 0 ? kindNames[place as DeviceKind] : place.slice(slash + 1)
  }
  private nodes(): TreeNode[] {
    const { counts } = this.found
    const kinds = (Object.keys(kindNames) as DeviceKind[]).filter(kind =>
      this.devices.some(({ entry }) => entry.kind === kind),
    )
    const node = (id: string, label: string, children?: TreeNode[]): TreeNode => ({
      id,
      label,
      count: counts.get(id),
      children,
    })
    return [
      node('all', 'All devices'),
      ...(this.listed('favorites').length ? [node('favorites', 'Favorites')] : []),
      ...(this.listed('recent').length ? [node('recent', 'Recent')] : []),
      ...kinds.flatMap(kind => {
        const inKind = this.devices.filter(({ entry }) => entry.kind === kind)
        const folders = new Map(inKind.map(({ entry }) => [folderPlace(entry), entry.folder]))
        const children = [...folders].map(([id, name]) => node(id, name))
        // One folder would only repeat its kind, and one kind only All devices.
        if (kinds.length === 1) return children
        return [node(kind, kindNames[kind], children.length > 1 ? children : undefined)]
      }),
    ]
  }

  private tags() {
    const { tags } = this.look
    if (!this.tagNames.length) return nothing
    const useful = (tag: string) => tags.has(tag) || !!this.found.tags.get(tag)
    const stop = useful(this.tagStop) ? this.tagStop : this.tagNames.find(useful)
    return html`<div class="tags" role="toolbar" aria-label="Tags" @keydown=${this.alongTags}>${this.tagNames.map(
      tag => html`<button type="button" value=${tag} aria-pressed=${tags.has(tag)} ?disabled=${!useful(tag)}
        tabindex=${tag === stop ? 0 : -1} @click=${() => {
          const next = new Set(tags)
          if (!next.delete(tag)) next.add(tag)
          this.tagStop = tag
          this.ask({ tags: next })
        }}>${tag}</button>`,
    )}</div>`
  }
  private out() {
    return wayOut(this.devices, this.look, shelf)
  }
  private results() {
    const { rows, presets } = this.found
    if (!rows.length) {
      const out = this.out()
      return html`<div class="none"><p>No devices match.</p>${
        out
          ? html`<button type="button" class="out" @click=${() => {
              this.look = out.look
              void this.updateComplete.then(() => this.toResults())
            }}>${out.label}</button>`
          : nothing
      }</div>`
    }
    const inFolder = this.look.place.includes('/')
    return html`<div class="rows" role="listbox" id="rows" aria-label=${this.placeName()} tabindex="0"
      aria-activedescendant=${this.rowId() ?? nothing} @keydown=${this.browse}
      @click=${(event: Event) => {
        const key = this.rowKey(event)
        if (key) this.pick(key)
      }}
      @dblclick=${(event: Event) => this.add(this.rowKey(event))}>${repeat(
        rows,
        ({ key }) => key,
        ({ key, title, folder, help }, i) => html`<div role="option" id=${'row-' + i} data-key=${key}
          aria-selected=${key === this.active} aria-description=${key === this.active && help ? help : nothing}>
          <span>${title}</span>
          ${this.present.has(key) ? html`<small>On this track</small>` : inFolder && !presets.has(key) ? nothing : html`<small>${presets.get(key) ?? folder}</small>`}
          ${shelf.favorites.has(key) ? html`<i role="img" aria-label="Favorite">${icon('star', 12)}</i>` : nothing}
        </div>`,
      )}</div>`
  }
  private rowKey(event: Event) {
    return (event.target as Element).closest<HTMLElement>('[data-key]')?.dataset.key
  }
  private rowId() {
    const at = this.found.rows.findIndex(row => row.key === this.active)
    return at < 0 ? undefined : 'row-' + at
  }

  private device(entry: CatalogEntry) {
    const { key, title, help, story, kind, folder, tags, scope } = entry
    const here = this.present.has(key)
    const from = scope === 'song' ? this.elsewhere?.get(key) : undefined
    const starred = shelf.favorites.has(key)
    const shown = this.shown?.key === key ? this.shown : undefined
    const programs = shown?.programs ?? []
    const bank = (name: Program['bank']) => {
      const list = programs.filter(program => program.bank === name)
      return list.length
        ? html`<optgroup label=${name}>${list.map(
            ({ id, name }) =>
              html`<option value=${id} .selected=${live(id === this.program)}>${name}</option>`,
          )}</optgroup>`
        : nothing
    }
    return html`<div class="about">
        <header><h3>${title}</h3>
          <button type="button" class="star" aria-pressed=${starred} aria-label=${'Favorite ' + title} title="Favorite"
            @click=${() => {
              shelf.star(key, !starred)
              this.requestUpdate()
            }}>${icon('star', 16)}</button></header>
        <div class="words"><small>${[kindNames[kind], folder].filter((name, i, all) => all.indexOf(name) === i).join(' · ')}${
          tags.length ? html` <span>${tags.join(', ')}</span>` : nothing
        }</small>
        ${help ? html`<p>${help}</p>` : nothing}
        ${
          scope === 'song' && !here
            ? html`<p class="moves">${
                from
                  ? `In use on ${from}. Adding it moves it here.`
                  : 'One copy for the whole song. If another track has it, adding it moves it here.'
              }</p>`
            : nothing
        }
        ${story ? html`<p class="lore">${story}</p>` : nothing}</div>
        ${
          // Until the picture is ready its place is empty, so nothing jumps.
          !shown || shown.draw
            ? html`<div class="face">${
                shown?.draw
                  ? html`<app-preview passive aria-hidden="true" .app=${key} .preview=${shown.draw}></app-preview>`
                  : nothing
              }</div>`
            : nothing
        }
      </div>
      <footer>
        ${
          programs.length && !here
            ? html`<label>Preset <select @change=${(event: Event) => {
                this.program = (event.currentTarget as HTMLSelectElement).value || undefined
              }}><option value="" .selected=${live(!this.program)}>Default</option>${bank('Factory')}${bank('User')}</select></label>`
            : nothing
        }
        <button type="button" class="add" ?disabled=${here} @click=${() => this.add()}>${
          here ? 'Already on this track' : `${from ? 'Move' : 'Add'} to ${this.target || 'this track'}`
        }</button>
      </footer>`
  }

  protected override render() {
    const { rows, near } = this.found
    const { query, tags, place } = this.look
    const entry = rows.find(row => row.key === this.active)
    const count = [
      rows.length === 1 ? '1 device' : rows.length + ' devices',
      ...(place === 'all' ? [] : ['in ' + this.placeName()]),
      ...(near ? ['with a close name'] : []),
    ].join(' ')
    const back = this.step === 'device' ? this.placeName() : 'Folders'
    return html`<section class="case" tabindex="-1" data-no-tips data-step=${this.step}>
      <header class="title"><h2>Add a device <span>${this.target}</span></h2>
        <button type="button" class="close" aria-label="Close" @click=${this.dismiss}>${icon('close', 15)}</button></header>
      <label class="search">${icon('search', 15)}<input type="search" role="combobox" placeholder="Search" aria-label="Search devices"
        autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-autocomplete="list" aria-expanded=${rows.length > 0}
        aria-controls="rows" aria-activedescendant=${this.rowId() ?? nothing} .value=${query} @keydown=${this.browse}
        @input=${(event: Event) => this.ask({ query: (event.currentTarget as HTMLInputElement).value })}></label>
      <div class="status">
        <button type="button" class="back" @click=${() => {
          this.step = this.step === 'device' ? 'results' : 'places'
        }}>${icon('left', 13)}${back}</button>
        <span role="status">${count}</span>
        ${
          query || tags.size || place !== 'all'
            ? html`<button type="button" class="clear" @click=${() => {
                this.look = { query: '', tags: new Set(), place: 'all' }
                this.step = 'places'
                this.focus()
              }}>Clear</button>`
            : nothing
        }
      </div>
      ${this.tags()}
      <div class="panes">
        <div class="places"><tree-view picks label="Device folders" .nodes=${this.nodes()} .expanded=${this.expanded} .selected=${place}
          .symbol=${symbol}
          @toggle-node=${(event: CustomEvent<{ id: string; open: boolean }>) => {
            event.stopPropagation()
            const next = new Set(this.expanded)
            if (event.detail.open) next.add(event.detail.id)
            else next.delete(event.detail.id)
            this.expanded = next
          }}
          @choose-node=${(event: CustomEvent<string>) => {
            event.stopPropagation()
            this.ask({ place: event.detail })
            void this.updateComplete.then(() => this.toResults())
          }}></tree-view></div>
        <div class="results">${this.results()}</div>
        <div class="device" role="region" aria-label="Selected device">${entry ? this.device(entry) : nothing}</div>
      </div>
    </section>`
  }
}
const symbol = ({ id }: TreeNode) =>
  id === 'favorites' ? icon('star', 13) : id === 'recent' ? icon('clock', 13) : nothing
customElements.define('music-device-browser', MusicDeviceBrowser)

/** A key that opens the picker above everything else: beside the key when
 * there is room, and as a sheet over a phone. The transport stays in view.
 *
 * `<music-add-device .entries=${catalog()} .target=${name} .present=${keys}
 *   @add-device=${(e: CustomEvent<DeviceChoice>) => …}></music-add-device>`
 *
 * @fires add-device {@link DeviceChoice}, after the picker has closed
 */
export class MusicAddDevice extends LitElement {
  static override properties = { ...inputs, label: {}, open: { state: true }, at: { state: true } }
  static override styles = [styles]
  declare entries: readonly CatalogEntry[]
  declare kinds?: readonly DeviceKind[]
  declare target: string
  declare preview?: DevicePreview
  declare programs?: DevicePrograms
  declare present: ReadonlySet<string>
  declare elsewhere?: ReadonlyMap<string, string>
  /** What the key says. */
  declare label: string
  declare private open: boolean
  declare private at: string | undefined
  private watching: AbortController | undefined

  constructor() {
    super()
    this.entries = []
    this.target = ''
    this.present = new Set()
    this.label = 'Add device'
    this.open = false
  }
  override disconnectedCallback() {
    this.closed()
    super.disconnectedCallback()
  }
  private get key() {
    return this.renderRoot.querySelector<HTMLButtonElement>('.opener')!
  }
  private get panel() {
    return this.renderRoot.querySelector<HTMLElement>('#picker')!
  }
  override focus(options?: FocusOptions) {
    this.key.focus(options)
  }

  /** Open the picker, at a device by its key or at a folder such as
   * `midi/Note tools`. */
  async show(at?: string) {
    this.at = at
    if (this.open) return
    this.open = true
    this.watching = new AbortController()
    const { signal } = this.watching
    await this.updateComplete
    if (signal.aborted) return
    this.panel.showPopover()
    this.place()
    window.addEventListener('resize', this.place, { signal })
    // An on-screen keyboard only changes the visual viewport.
    window.visualViewport?.addEventListener('resize', this.place, { signal })
    // Tab past either end leaves the picker behind.
    this.addEventListener(
      'focusout',
      ({ relatedTarget }) => {
        if (relatedTarget && relatedTarget !== this) this.panel.hidePopover()
      },
      { signal },
    )
    await this.browser?.updateComplete
    if (signal.aborted) return
    this.browser?.reveal()
    this.browser?.focus({ preventScroll: true })
  }
  private get browser() {
    return this.renderRoot.querySelector<MusicDeviceBrowser>('music-device-browser')
  }
  close() {
    if (this.open) this.panel.hidePopover()
    this.key.focus({ preventScroll: true })
  }
  private closed() {
    this.watching?.abort()
    this.watching = undefined
    this.open = false
  }
  /** Under the key if it fits there, over it if not, and always in view. */
  private readonly place = () => {
    const { panel } = this
    const view = window.visualViewport
    const covered = view ? Math.max(0, window.innerHeight - view.height - view.offsetTop) : 0
    panel.style.setProperty('--covered', covered + 'px')
    const key = this.key.getBoundingClientRect()
    const { offsetWidth: width, offsetHeight: height } = panel
    const gap = 6
    // The style sheet leaves room for the transport under the tallest picker.
    const floor = gap + parseFloat(getComputedStyle(panel).maxHeight)
    const under = key.bottom + gap
    const over = key.top - gap - height
    const top = under + height <= floor ? under : over >= gap ? over : floor - height
    panel.style.setProperty('--x', Math.max(12, Math.min(key.left, window.innerWidth - width - 12)) + 'px')
    panel.style.setProperty('--y', Math.max(gap, top) + 'px')
  }

  protected override render() {
    return html`<button type="button" class="opener" part="key" popovertarget="picker" aria-haspopup="dialog" aria-expanded=${this.open}
        @click=${(event: Event) => {
          // The native target keeps a second press from opening it again.
          event.preventDefault()
          if (this.open) this.close()
          else void this.show()
        }}>${icon('plus', 13)}${this.label}</button>
      <div id="picker" popover="auto" role="dialog" aria-label=${'Add a device to ' + (this.target || 'this track')}
        @beforetoggle=${(event: ToggleEvent) => {
          if (event.newState === 'closed') this.closed()
        }}>${
          this.open
            ? html`<music-device-browser .entries=${this.entries} .kinds=${this.kinds} .target=${this.target} .present=${this.present}
              .preview=${this.preview} .programs=${this.programs} .elsewhere=${this.elsewhere} .at=${this.at}
              @dismiss=${this.close} @add-device=${this.close}></music-device-browser>`
            : nothing
        }</div>`
  }
}
customElements.define('music-add-device', MusicAddDevice)
