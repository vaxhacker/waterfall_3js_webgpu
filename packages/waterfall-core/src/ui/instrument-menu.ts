import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { popularity } from '@waterfallsim/studio/app/analytics'
import { LitElement, html, noChange, nothing, type PropertyValues } from 'lit'
import { cache } from 'lit/directives/cache.js'
import { guard } from 'lit/directives/guard.js'
import { ifDefined } from 'lit/directives/if-defined.js'
import type { AppPreviewRenderer } from '@waterfallsim/studio/ui/app-preview'
import { achievements } from '@waterfallsim/studio/achievements/catalog'
import { DockBar } from '@waterfallsim/studio/ui/dock-bar'
import grips from './styles/dock-bar.css'
import { achievementProgress } from '@waterfallsim/studio/achievements/progress'
import type { WaterfallOrb } from '@waterfallsim/studio/ui/waterfall-orb'
import { dragApp, presetButton } from '@waterfallsim/studio/ui/app-links'
import type { AppShortcuts, ShortcutProfile } from '@waterfallsim/studio/ui/app-shortcuts'
import type { AppFolders, Folder, Peek } from '@waterfallsim/studio/ui/app-folders'
import type { AppPreset, MenuPresets } from '@waterfallsim/studio/ui/app-presets'
import '@waterfallsim/studio/ui/app-folders'
import '@waterfallsim/studio/ui/app-preview'
import { warmPreview } from '@waterfallsim/studio/ui/preview-picture'
import { inSpareMoments } from '@waterfallsim/studio/ui/spare-moments'
import { appsButton, appsButtonStyles, type DesktopApp, type OrbArtwork } from '@waterfallsim/studio/ui/desktop'
import { appDirectory, appOrders, families, familyOf, findApps, rankApps, savedApps, type AppId, type AppOrder, type Family } from '@waterfallsim/studio/ui/app-directory'
import { toggleTag } from '@waterfallsim/studio/scene/library-search'
import { appNotes } from '@waterfallsim/studio/ui/app-notes'
import { favoriteButton, favoritesOnly, loadStars, ratedOnly, starsGiven, toggleStar } from '@waterfallsim/studio/ui/library-controls'
import { mostStars, wholeStars, type Ratings } from '@waterfallsim/studio/scene/star-ratings'
import { appRatings } from '@waterfallsim/studio/ui/ratings-store'
import '@waterfallsim/studio/ui/rating-rows'
import '@waterfallsim/studio/ui/ratings-export'
import '@waterfallsim/studio/ui/app-caption'
import '@waterfallsim/studio/ui/app-shortcuts'
import '@waterfallsim/studio/ui/choice-keys'
import type { ScopeReader } from '@waterfallsim/studio/graphics/color-scope'
import '@waterfallsim/studio/ui/kolors-mark'
import '@waterfallsim/studio/ui/suno-mark'
import { loadView, saveView, type View } from '@waterfallsim/studio/ui/view-switch'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import { appBus, appIcon, sceneActivity, sourceStatus } from '@waterfallsim/studio/ui/app-activity'
import { menuMeter, MenuMeters, type MenuAudio } from '@waterfallsim/studio/ui/menu-meters'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { anySolo } from '@waterfallsim/studio/scene/mixer'
import meterStyles from './styles/menu-meters.css'
import nameStyles from './styles/app-name.css'
import styles from './styles/instrument-menu.css'

/** The launcher owns navigation only. All sound state belongs to the deck. */
// Text mode's empty preview occupies the same footprint as the live panel.
const falls = html`<pre class="ascii">
                  ·              ░░░░░░░              ·
          ░                   ░▒▒▒▒▒▒▒▒▒▒░
             ░░           ░░░▒▓▓▓▓▓▓▓▓▓▓▓▓▒
                       ░░░░░░░░░░░░▓▓▓▓▓▓▓▓░   ░░░░░░░
              ▄███▄    ░▒▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▒
       ▄█▄  ▄███▓███▄ ▄▄<b>══════════╗</b>▒▒▒▒▓▓▓▓▓▓▓▄
      ▄███▄  ▒██▓██▒▓██<b>┊ │┊│┊││   ║</b>▓▓▒░░░░░░▄██▄   ▄
     ▄█████▄ ▓▓▒░██▄██▓<b>│╎│ ║ │╎│  ║</b>████▓▒  ▄████▄ ▄█▄
    ▀▀▀██▀▀▀ ▀▀▄██▓▒██<b>╎│┊│ ː ║ │  ╎│</b>▓▓███▄  ▓██▓ ▄███▄
     ▄▄███▓▓▓██▓▓▒▄██▓<b>││ ║┊╎ │┊║   ╚╗</b>▒▒███▓▄ ▐▌ ▀▀▀█▀▀▀
   ▄██▓▒▒░░░░▓██▓██▓▓▒<b>│┊ ║ │ │ ╚═╗  ╚╗</b>░░▒▓████▓▒▄▄▄██▄▄
  ▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀<b>░▒▓▒▓▒░░▒▓▓▒░▒▒▒▓▓▒░▒▒░</b>▀▀▀▀▀▀▀▀▀▀▀▀▀▀▀
   ──────   ───────<b>───≈≈──≈≈≈≈───≈≈────</b>────     ──────
          ──────   ───  ──────────────     ─────
              ───         ─────        ───
</pre>`

const storageKey = 'waterfallsim.app-stars.v1'
const viewKey = 'waterfallsim.app-view.v1'
const orderKey = 'waterfallsim.app-order.v1'
const recentKey = 'waterfallsim.app-recent.v1'

/** Apps that open in a place of their own, and not in the list of windows. */
const drawers = ['color', 'timeline', 'mixer', 'input', 'widget'] as const

// Filtering removes empty groups and columns from the search results. Keep
// their positions here so Lit can restore the same entries as the query changes.
const unfiltered = findApps()
const maxColumnRows = Math.ceil(unfiltered.ids.length / unfiltered.groups.length)

const everything = 'All'
const familyKeys = [{ id: everything }, ...Object.entries(families).map(([id, tint]) => ({ id, tint }))]
const orderKeys = appOrders.map((id) => ({ id }))

/** The order last chosen in this browser. */
function loadOrder(): AppOrder {
  try {
    const saved = localStorage.getItem(orderKey)
    return appOrders.find((order) => order === saved) ?? 'Groups'
  } catch {
    return 'Groups'
  }
}
function save(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // The choice still holds until the page closes.
  }
}

export class InstrumentMenu extends LitElement {
  static override properties = {
    docked: { type: Boolean },
    catalog: { attribute: false },
    shortcutProfile: { attribute: false },
    open: { attribute: false },
    available: { attribute: false },
    titles: { attribute: false },
    extensions: { attribute: false },
    artwork: { attribute: false },
    settings: { attribute: false },
    audio: { attribute: false },
    scope: { attribute: false },
    colorOpen: { type: Boolean },
    timelineOpen: { type: Boolean },
    mixerOpen: { type: Boolean },
    inputOpen: { type: Boolean },
    widgetOpen: { type: Boolean },
    preview: { attribute: false },
    shown: { state: true },
    detail: { state: true },
    folders: { state: true },
    canPreview: { state: true },
    folder: { state: true },
    banks: { state: true },
    expanded: { type: Boolean, reflect: true },
    current: { state: true },
    stars: { state: true },
    starred: { state: true },
    rated: { state: true },
    ratings: { state: true },
    query: { state: true },
    view: { state: true },
    order: { state: true },
    family: { state: true },
  }
  static override styles = [...foundation, meterStyles, nameStyles, appsButtonStyles, grips, styles]
  declare docked?: boolean
  declare catalog?: typeof findApps
  declare shortcutProfile?: ShortcutProfile
  private get searchApps() { return this.catalog ?? findApps }
  private all = unfiltered
  private readonly motion = new DockBar('Apps', () => this.place())
  /** Omit to show the entire Simulator catalog. Extensions have their own list.
   * A host's own short list has search and groups, without categories, orders or favorites. */
  declare available?: ReadonlySet<AppId>
  /** Names a host gives its windows where they differ from the catalog. */
  declare titles?: Partial<Record<AppId, string>>
  declare extensions?: readonly DesktopApp[]
  declare artwork?: OrbArtwork
  declare settings?: Settings
  declare audio?: MenuAudio
  declare scope?: ScopeReader
  declare colorOpen?: boolean
  declare timelineOpen?: boolean
  declare mixerOpen?: boolean
  declare inputOpen?: boolean
  declare widgetOpen?: boolean
  declare open?: ReadonlySet<AppId>
  declare private expanded: boolean
  declare private stars: ReadonlySet<AppId>
  declare private starred: boolean
  /** Only the rated apps, under their stars. */
  declare private rated: boolean
  declare private ratings: Ratings
  declare private current: number
  declare private query: string
  declare private view: View
  declare private order: AppOrder
  /** The lit family. The other apps stay in place, dimmed. */
  declare private family: Family | undefined
  declare preview?: (id: AppId, patch?: Partial<Settings>) => ReturnType<AppPreviewRenderer>
  declare private folders: boolean
  declare private folder: Folder | undefined
  declare private detail: Peek | undefined
  declare private banks: MenuPresets | undefined
  private presetIndex?: typeof MenuPresets
  private tip = ''
  private showTree = true
  private get sorted(): AppOrder {
    return this.available ? 'Groups' : this.order
  }
  private titleOf(id: AppId) {
    return this.titles?.[id] ?? appDirectory[id].title
  }
  private wide = false
  private readonly peekApp = (event: CustomEvent<Peek>) => this.peek(event.detail.id, event.detail)
  private allApps() {
    this.family = undefined
    if (!this.wide) this.folders = false
    this.pickFolder()
  }
  private pickFolder(folder?: Folder) {
    this.folder = folder
    this.filter(this.query)
  }
  private toggleFolders() {
    this.folders = !this.folders
    if (this.wide) this.showTree = this.folders
    if (!this.folders) {
      this.folder = undefined
      this.filter(this.query)
    }
  }
  private applyPreset(detail: AppPreset) {
    this.dismiss()
    this.opened(detail.app)
    emit(this, 'recall-app', detail)
  }
  declare private shown: AppId | undefined
  private previewDelay = 0
  private previewFrame = 0
  /** The app that is about to take over the preview. */
  private next: AppId | undefined
  private readonly hover = matchMedia('(hover: hover)')
  declare private canPreview: boolean
  private results = unfiltered
  /** The latest app first. */
  private recent: ReadonlySet<AppId> = loadStars(recentKey, savedApps)
  private wasOpen?: ReadonlySet<AppId>
  private releaseRatings?: () => void
  /** Where and when the mouse last was over the rows. */
  private pointerX = 0
  private pointerTime = 0
  /** Its stars were just changed, so it stays in the preview even without any. */
  private justRated: AppId | undefined

  private stopWaiting() {
    clearTimeout(this.previewDelay)
    cancelAnimationFrame(this.previewFrame)
    this.next = undefined
  }

  private peek(id?: AppId, detail?: Peek, timing: 'settle' | 'next' | 'opening' = 'settle') {
    this.stopWaiting()
    if ((!id && !detail?.folder) || !this.preview || !this.expanded || !this.canPreview) {
      this.shown = undefined
      this.detail = undefined
      return
    }
    if (this.shown === id && !detail && !this.detail) return
    if (id) warmPreview(id)
    this.next = id
    // A single key step or a unique search result is deliberate. Keep the
    // settling delay for pointer crossings, held keys and unfinished searches.
    const draw = () => {
      this.previewFrame = requestAnimationFrame(() => {
        this.next = undefined
        if (this.expanded && (detail || (id && this.offers(id)))) {
          this.detail = detail
          this.shown = id
        }
      })
    }
    // Give the directory a paint before constructing the initial faceplate.
    // A new choice or dismissal can cancel either frame.
    if (timing === 'opening') this.previewFrame = requestAnimationFrame(draw)
    else if (timing === 'next') draw()
    else this.previewDelay = window.setTimeout(draw, 60)
  }

  /** On the way to the stars and the tags at the right, the pointer crosses
   * other rows. An app only takes over the preview once it slows down there,
   * to less than 0.3 pixels in a millisecond. */
  private point({ type, pointerType, clientX, timeStamp }: PointerEvent, id: AppId) {
    const onward = clientX - this.pointerX > (timeStamp - this.pointerTime) * .3
    this.pointerX = clientX
    this.pointerTime = timeStamp
    if (pointerType !== 'touch' && (type === 'pointerenter' || (onward && this.next === id))) this.peek(id)
  }

  /** The pointer went on before the next app took over, so the one in the
   * preview stays there. */
  private keepShown() {
    if (this.detail?.folder || (this.shown && this.offers(this.shown))) this.stopWaiting()
  }

  /** A shortcut can preview an app outside the filtered directory. */
  private offers(id: AppId) {
    return this.results.ids.includes(id) || this.detail?.id === id || id === this.justRated
  }

  private wholeStars(id: AppId) {
    return wholeStars(this.ratings.get(id))
  }
  /** New stars, also from another tab, sort the rated apps again. */
  private readonly ratingsChanged = () => {
    this.ratings = appRatings.all()
    if (!this.rated) return
    this.justRated = this.shown
    const id = this.results.ids[this.current]
    this.results = this.find()
    this.current = id ? this.results.ids.indexOf(id) : -1
  }

  constructor() {
    super()
    new MenuMeters(this, () => this.expanded ? this.audio : undefined)
    this.expanded = false
    this.stars = loadStars(storageKey, savedApps)
    this.starred = this.rated = false
    this.ratings = appRatings.all()
    this.current = -1
    this.query = ''
    this.view = loadView(viewKey)
    this.order = loadOrder()
    this.family = undefined
  }
  private readonly celebrate = () => this.renderRoot.querySelector<WaterfallOrb>('waterfall-orb')?.celebrate()
  override connectedCallback() {
    super.connectedCallback()
    achievementProgress().addEventListener('unlock', this.celebrate)
    this.ratings = appRatings.all()
    this.releaseRatings = appRatings.watch(this.ratingsChanged)
  }
  private movingRows: Set<AppId | undefined> | undefined
  protected override willUpdate(changes: PropertyValues) {
    this.remember()
    // A cursor or preview change affects only the old and new highlights.
    // Recheck all visible rows on any other update, including a fresh opening.
    this.movingRows = undefined
    if (this.expanded && changes.size && [...changes.keys()].every(key =>
      key === 'current' || key === 'shown' || key === 'detail' || (key === 'banks' && !this.folder))) {
      this.movingRows = new Set()
      if (changes.has('current')) {
        this.movingRows.add(this.results.ids[changes.get('current') as number])
        this.movingRows.add(this.results.ids[this.current])
      }
      if (changes.has('shown')) {
        this.movingRows.add(changes.get('shown') as AppId | undefined)
        this.movingRows.add(this.shown)
      }
    }
    if (changes.has('catalog')) this.all = this.catalog?.() ?? unfiltered
    if (changes.has('available') || changes.has('catalog')) {
      this.results = this.find()
      this.current = 0
    }
    if (!changes.has('folders') && !changes.has('expanded')) return
    // A plain app search needs no local preset files.
    if (!this.expanded || !this.folders) {
      this.banks = undefined
      return
    }
    // Once loaded, give the tree its new lists on the first render.
    if (this.presetIndex) {
      this.banks = new this.presetIndex()
      return
    }
    void import('@waterfallsim/studio/ui/app-presets').then(({ MenuPresets }) => {
      this.presetIndex = MenuPresets
      if (this.expanded && this.folders && !this.banks) this.banks = new MenuPresets()
    }).catch(() => { /* The ordinary launcher still works offline. Retry on next open. */ })
  }
  /** Apps also open from Explorer, the toolbar and shortcuts. */
  private remember() {
    const now = new Set(this.open)
    for (const id of drawers) if (this[`${id}Open`]) now.add(id)
    const before = this.wasOpen
    this.wasOpen = now
    if (!before) return
    const opened = [...now].filter((id) => !before.has(id))
    if (opened.length) this.opened(...opened)
  }
  private opened(...ids: AppId[]) {
    // Only the Simulator sorts by this, and a host can share its storage.
    if (this.available) return
    this.recent = new Set([...ids, ...this.recent])
    save(recentKey, JSON.stringify([...this.recent]))
  }
  private readonly activity = new Map<AppId, string>()
  private status(id: AppId, bus: ReturnType<typeof appBus>, solo?: boolean) {
    return bus ? sourceStatus(this.settings, bus, solo, id) : sceneActivity(id, this.settings)
  }
  protected override shouldUpdate(changes: PropertyValues) {
    if (changes.size !== 1 || !changes.has('settings')) return true
    const before = changes.get('settings') as Settings | undefined
    if (before?.theme !== this.settings?.theme) return true
    if (!this.expanded) return false
    if (!before || !this.settings) return true
    // Compare with the status we actually displayed. The meters handle
    // level changes without rechecking the previous frame's effects.
    const solo = anySolo(this.settings)
    return this.results.ids.some(id => this.activity.get(id) !== this.status(id, appBus(id), solo))
  }
  private get drawer() {
    return this.renderRoot.querySelector<HTMLElement>('#launcher')!
  }
  private get trigger() {
    return this.renderRoot.querySelector<HTMLButtonElement>('.trigger')!
  }
  override focus(options?: FocusOptions) {
    this.trigger.focus(options)
  }
  private listen(enabled: boolean) {
    const method = enabled ? 'addEventListener' : 'removeEventListener'
    this.hover[method]('change', this.place)
    window[method]('resize', this.place)
    window.visualViewport?.[method]('resize', this.place)
    window.visualViewport?.[method]('scroll', this.place)
  }
  override disconnectedCallback() {
    achievementProgress().removeEventListener('unlock', this.celebrate)
    this.warming = undefined
    this.releaseRatings?.()
    this.listen(false)
    this.peek()
    this.expanded = false
    super.disconnectedCallback()
  }
  private resizeTree(wide: boolean) {
    this.wide = wide
    this.drawer.toggleAttribute('data-wide', wide)
    this.folders = !this.available && this.showTree && this.wide && !!this.preview
    if (!this.folders && this.folder) {
      this.folder = undefined
      this.filter(this.query)
    }
  }
  private place = () => {
    const button = this.trigger.getBoundingClientRect()
    if (!button.width) {
      this.drawer.hidePopover()
      return
    }
    const view = window.visualViewport
    const width = view?.width ?? window.innerWidth
    const height = view?.height ?? window.innerHeight
    const left = view?.offsetLeft ?? 0
    const top = view?.offsetTop ?? 0
    const style = this.drawer.style
    // The mobile launcher may be low in the controls sheet. Fill the
    // visual viewport when a keyboard or landscape orientation leaves no room.
    const above = button.top - top > 300 && button.top - top > top + height - button.bottom
    const y = !above && height - (button.bottom - top) > 300 ? Math.max(top + 8, button.bottom + 8) : top + 8
    // Pinch zoom changes the visual viewport without changing media queries.
    // Use the same space for the tree, the preview and the popover itself.
    const wide = this.hover.matches && width >= 1141 && height >= 556
    if (this.wide !== wide) this.resizeTree(wide)
    // At 520px of content (562px with margins and padding) the preview
    // stacks below the list. Leave space for both it and the caption.
    const minHeight = width <= 562 ? 720 : width <= 810 ? 556 : 411
    this.canPreview = this.hover.matches && height >= minHeight
    this.drawer.toggleAttribute('data-short', height <= 500)
    const w = Math.min(this.available?.size === 0 ? 590 : this.preview && this.canPreview ? 1560 : 920, width - 16)
    if (!this.canPreview) this.peek()
    else if (!this.shown && !this.detail?.folder && !this.next)
      this.peek(this.results.ids[Math.max(0, this.current)], undefined, 'opening')
    style.width = `${w}px`
    style.left = `${Math.max(left + 8, Math.min(left + width - w - 8, button.right - w))}px`
    style.top = `${y}px`
    // A bottom orb can sit behind the keyboard, outside the visual viewport.
    const bottom = above ? Math.min(button.top, top + height) : top + height
    style.setProperty('--room', `${Math.max(95, bottom - y - 9)}px`)
    this.motion.fit()
  }
  private prepared = false
  private warming: number | undefined

  /** On the first approach to Apps, build one column at a time in the hidden
   * popover. A click takes over immediately, even between columns. */
  private prepare() {
    if (this.prepared) return
    this.prepared = true
    this.warming = 0
    inSpareMoments(() => {
      if (this.warming === undefined || !this.isConnected) return false
      if (!this.warming) this.results = this.find()
      this.warming++
      this.requestUpdate()
      this.performUpdate()
      if (this.warming < this.all.groups.length) return true
      this.warming = undefined
      this.requestUpdate()
      return false
    })
  }
  resetPosition() { this.motion.reset() }

  async editShortcut(index: number) {
    if (!this.expanded) await this.show()
    this.renderRoot.querySelector<AppShortcuts>('app-shortcuts')?.select(index)
  }
  private async show(event?: MouseEvent) {
    if (this.drawer.matches(':popover-open')) {
      this.dismiss()
      return
    }
    this.prepared = true
    this.warming = undefined
    this.starred = this.rated = false
    this.folder = undefined
    this.folders = !this.available && this.showTree && this.wide && !!this.preview
    const hints = achievements.filter(item => item.psst !== this.tip)
    this.tip = hints[Math.floor(Math.random() * hints.length)]!.psst
    this.family = undefined
    this.filter('')
    this.expanded = true
    this.drawer.showPopover()
    this.place()
    this.listen(true)
    await this.updateComplete
    this.scrollToStart()
    this.focusSearch(event)
  }
  private toggle(e: ToggleEvent) {
    if (e.newState === 'closed' && !this.drawer.matches(':popover-open')) {
      this.expanded = false
      this.peek()
      this.listen(false)
    }
  }
  private dismiss() {
    this.drawer.hidePopover()
    this.peek()
    this.expanded = false
    this.listen(false)
    this.focus({ preventScroll: true })
  }
  private choose(id: AppId, direct = false) {
    if (this.renderRoot.querySelector<AppShortcuts>('app-shortcuts')?.assign(id)) return
    const color = !direct && id === 'sensor' && /\b(?:syna?esth|syneth|hue\b|chroma\b|warmth\b|brightness\b|colors?\b)/i.test(this.query)
    this.dismiss()
    // An app that was open already only comes forward, and counts too.
    this.opened(id)
    if (color) emit(this, 'open-input', { picture: null })
    else emit(this, 'open-instrument', id)
  }
  private focusSearch(event?: MouseEvent | CustomEvent<string>) {
    // Tapping the orb or a star must not summon the phone keyboard.
    // Keyboard users can type straight away, including on a tablet.
    const touch = event?.detail && matchMedia('(hover: none) and (pointer: coarse)').matches
    const target = touch ? this.drawer : this.renderRoot.querySelector('input')
    target?.focus({ preventScroll: true })
  }
  private filterFavorites(event?: MouseEvent) {
    this.folder = undefined
    if (!this.wide) this.folders = false
    this.starred = !this.starred
    this.filter(this.query)
    this.focusSearch(event)
  }
  private filterRated(event?: MouseEvent) {
    this.folder = undefined
    if (!this.wide) this.folders = false
    this.rated = !this.rated
    this.filter(this.query)
    this.focusSearch(event)
  }
  private favorite(id: AppId, event?: MouseEvent) {
    this.stars = toggleStar(storageKey, this.stars, id, savedApps)
    popularity('app_favorite', id, '', Number(this.stars.has(id)))
    if (this.starred) {
      this.folder = undefined
      const position = this.results.ids.indexOf(id)
      this.results = this.find()
      this.current = Math.min(position, this.results.ids.length - 1)
      const next = this.results.ids[this.current]
      if (next && !this.lit(next)) this.current = this.step(1)
      this.peek(this.results.ids[this.current])
    }
    this.focusSearch(event)
  }
  private changeView(event: CustomEvent<View>) {
    if (!this.wide) this.folders = false
    this.view = event.detail
    saveView(viewKey, this.view)
    // Keep the app under the search cursor in sight as the rows move.
    const id = this.results.ids[this.current]
    if (id) void this.updateComplete.then(() => this.renderRoot.querySelector(`#app-${id}`)?.scrollIntoView({ block: 'nearest' }))
  }
  private changeOrder(event: CustomEvent<AppOrder>) {
    if (!this.wide) this.folders = false
    this.order = event.detail
    this.rated = false
    save(orderKey, this.order)
    this.filter(this.query)
    this.focusSearch(event)
  }
  private changeFamily(event: CustomEvent<Family | typeof everything>) {
    this.folder = undefined
    this.results = this.find()
    if (!this.wide) this.folders = false
    this.family = event.detail === everything ? undefined : event.detail
    this.current = -1
    if (this.query.trim()) this.current = this.step(1)
    const first = this.results.ids[this.current < 0 ? this.step(1) : this.current]
    this.peek(first)
    if (first && this.family) void this.updateComplete.then(() => this.bringUp(first))
    this.focusSearch(event)
  }
  /** On a phone the lit apps can be far down the list. */
  private bringUp(id: AppId) {
    const list = this.renderRoot.querySelector('.directory')
    const row = this.renderRoot.querySelector(`#app-${id}`)
    if (!list || !row) return
    const view = list.getBoundingClientRect()
    const box = row.getBoundingClientRect()
    if (box.top >= view.top && box.bottom <= view.bottom) return
    const heading = row.closest('[role=group]') ?? row
    list.scrollBy(0, heading.getBoundingClientRect().top - view.top)
  }
  private lit(id: AppId) {
    return !this.family || familyOf(id) === this.family
  }
  private find() {
    const selection = this.folder ? new Set(this.folder.ids) : this.starred ? this.stars : undefined
    const favorites = this.available && selection
      ? new Set([...selection].filter(id => this.available?.has(id))) : this.available ?? selection
    if (!this.query && !favorites && !this.rated && this.order === 'Groups') return this.all
    return this.rated ? rankApps(this.searchApps(this.query, favorites, 'A–Z'), (id) => this.wholeStars(id))
      : this.searchApps(this.query, favorites, this.sorted, this.recent)
  }
  private keyword(event: CustomEvent<string>) {
    this.filter(toggleTag(this.query, event.detail))
    this.focusSearch()
  }
  private filter(value: string) {
    if (this.query !== value) {
      this.folder = undefined
      if (!this.wide) this.folders = false
    }
    this.query = value
    this.results = this.find()
    this.current = -1
    const { keyword, ids } = this.results
    const first = keyword && this.lit(keyword) ? ids.indexOf(keyword) : this.step(1)
    if (value.trim()) this.current = first
    const id = this.results.ids[first]
    if (this.folder) this.peek(undefined, { folder: this.folder })
    else this.peek(id, undefined, ids.length === 1 ? 'next' : 'settle')
    if (this.expanded) void this.updateComplete.then(() => {
      this.scrollToStart()
      if (id && (this.family || keyword)) this.bringUp(id)
    })
  }
  private scrollToStart() {
    this.renderRoot.querySelector('.directory')?.scrollTo(0, 0)
  }
  private key(e: KeyboardEvent) {
    e.stopPropagation()
    if (e.isComposing) return
    const { ids } = this.results
    if (e.key === 'Escape') {
      e.preventDefault()
      if (this.renderRoot.querySelector<AppShortcuts>('app-shortcuts')?.cancel()) return
      if (this.query) {
        this.filter('')
        this.focusSearch()
      } else if (this.rated) this.filterRated()
      else if (this.starred) this.filterFavorites()
      else if (this.family || this.folder) {
        this.family = undefined
        this.folder = undefined
        this.filter(this.query)
        this.focusSearch()
      }
      else if (this.folders && !this.wide) this.toggleFolders()
      else this.dismiss()
      return
    }
    if (this.available?.size === 0 && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      const buttons = Array.from(this.drawer.querySelectorAll<HTMLButtonElement>('.extensions button'))
      const index = buttons.indexOf(e.target as HTMLButtonElement)
      const next = index + (e.key === 'ArrowUp' ? -1 : 1)
      e.preventDefault()
      if (next === -1 || next === buttons.length) this.focusSearch()
      else buttons[next < 0 ? buttons.length - 1 : next]?.focus()
      return
    }
    // Native buttons keep their own Space and Enter behavior. Only the
    // combobox should interpret Enter as a request to launch an app.
    if (e.key === 'Enter' && e.target instanceof HTMLInputElement && !ids.length && this.extraApps[0]) {
      e.preventDefault()
      this.launchExtension(this.extraApps[0])
      return
    }
    if (!(e.target instanceof HTMLInputElement) || !ids.length) return
    if (!this.available && e.altKey && e.key.toLowerCase() === 's') {
      e.preventDefault()
      const id = ids[this.current] ?? this.shown
      if (!e.repeat && id && ids.includes(id)) this.favorite(id)
      return
    }
    if (e.key === 'Enter') {
      e.preventDefault()
      const id = ids[this.current]
      if (id) this.choose(id)
      return
    }
    // Left and right still move through typed text, and with Alt through the browser's pages.
    const plain = !e.altKey && !e.ctrlKey && !e.metaKey
    if (plain && (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !this.query && this.view !== 'list') {
      e.preventDefault()
      this.select(this.beside(e.key === 'ArrowRight' ? 1 : -1), e.repeat)
      return
    }
    const up = e.key === 'ArrowUp'
    if (!up && e.key !== 'ArrowDown') return
    e.preventDefault()
    this.select(this.step(up ? -1 : 1), e.repeat)
  }
  /** The next lit app up or down the list, or -1 if there is none. */
  private step(direction: 1 | -1) {
    const { ids } = this.results
    let next = this.current < 0 && direction < 0 ? ids.length : this.current
    for (let tried = 0; tried < ids.length; tried++) {
      next = (next + direction + ids.length) % ids.length
      const id = ids[next]
      if (id && this.lit(id)) return next
    }
    return -1
  }
  private select(position: number, repeat: boolean) {
    const id = this.results.ids[position]
    if (!id) return
    this.current = position
    this.peek(id, undefined, repeat ? 'settle' : 'next')
    this.renderRoot.querySelector(`#app-${id}`)?.scrollIntoView({ block: 'nearest' })
  }
  /** The app at the same height in the next column, however many columns fit. */
  private beside(direction: 1 | -1) {
    const place = (id: AppId | undefined) => this.shadowRoot?.getElementById(`app-${id}`)?.getBoundingClientRect()
    const from = place(this.results.ids[this.current])
    if (!from) return this.step(1)
    let next = this.current
    let nearest = [Infinity, Infinity] as const
    for (const [i, id] of this.results.ids.entries()) {
      const box = this.lit(id) ? place(id) : undefined
      if (!box) continue
      const across = Math.round((box.left - from.left) * direction)
      const down = Math.abs(box.top - from.top)
      if (across > 0 && (across < nearest[0] || (across === nearest[0] && down < nearest[1]))) {
        next = i
        nearest = [across, down]
      }
    }
    return next
  }
  private rowState(id: AppId, solo?: boolean) {
    const tile = this.folder && this.view === 'grid'
    const count = this.folder && this.banks?.get(id)?.length
    const active = this.results.ids[this.current] === id
    const shown = id === 'color' || id === 'timeline' || id === 'mixer' || id === 'input' || id === 'widget'
      ? this[`${id}Open`] : this.open?.has(id)
    const bus = appBus(id)
    const status = this.status(id, bus, solo)
    this.activity.set(id, status)
    // The mixer has no source of its own. It is on while sound plays.
    const enabled = id === 'mixer' ? !!this.audio : bus ? !!this.settings && !status : !!status
    const detail = bus ? status || (this.audio ? 'Dry stereo levels.' : id === 'mixer' ? 'Sound is off.' : 'Source enabled. Playback off.')
      : status ? status + ' active.' : ''
    return {
      id, active, shown, bus, enabled, detail, count, tile, view: this.view,
      dim: !this.lit(id), peek: this.shown === id, saved: !this.available && this.stars.has(id), stars: this.wholeStars(id),
      scope: id === 'color' ? this.scope : undefined,
    } as const
  }
  private row(id: AppId, state = this.rowState(id)) {
    const { active, shown, bus, enabled, detail, count, tile, view, dim, peek, saved, stars, scope } = state
    const action = shown ? 'Bring ' + this.titleOf(id) + ' forward.' : 'Open ' + this.titleOf(id) + '.'
    const hint = [action, detail].filter(Boolean).join(' ')
    return html`<div class="entry" style=${`--family:${families[familyOf(id)]}`} ?data-dim=${dim} @pointerenter=${(e: PointerEvent) => this.point(e, id)}
      @pointermove=${(e: PointerEvent) => this.point(e, id)} @pointerleave=${() => { if (this.next === id) this.keepShown() }}>
      <div role="option" id="app-${id}" data-app=${id} aria-selected=${active}
      ?data-on=${enabled} ?data-shown=${shown} ?data-peek=${peek}
      aria-description=${[hint, appNotes[id].use, saved ? 'Saved in favorites.' : '', stars ? `Rated ${stars} of ${mostStars}.` : ''].join(' ')}
      draggable="true" @dragstart=${(e: DragEvent) => dragApp(e, id)} @click=${() => this.choose(id)}>
      ${appIcon(id, tile ? 32 : 20)}
      ${id === 'suno' ? html`<suno-mark></suno-mark>`
        : id === 'color' ? html`<kolors-mark .scope=${scope}></kolors-mark>`
        : html`<span class="name"><span>${this.titleOf(id)}</span></span>`}
      ${view === 'list' ? html`<span class="about" aria-hidden="true">${appNotes[id].use}</span>` : nothing}
      ${bus && enabled ? menuMeter(bus) : nothing}
      ${shown ? html`<i title="Open" aria-label="Open"></i>` : nothing}
      </div>
      ${this.available ? nothing : favoriteButton(this.titleOf(id), saved, (event) => this.favorite(id, event), active ? 0 : -1)}
      ${count ? html`<button class="reveal" aria-label=${'Show presets for ' + this.titleOf(id)}
        @focus=${() => this.peek(id)}
        @click=${() => this.renderRoot.querySelector<AppFolders>('app-folders')?.reveal(id)}>
        ${icon('layers', 13)} ${count} ${count === 1 ? 'preset' : 'presets'}</button>` : nothing}
    </div>`
  }
  private folderGroups() {
    const found = this.query || this.starred ? this.searchApps(this.query, this.starred ? this.stars : undefined) : this.all
    return found.groups.flat().map(({ label, ids }) => ({
      name: label === 'Tools' ? 'Hand tools' : label,
      ids: ids.filter(id => this.lit(id) && (!this.rated || this.wholeStars(id))),
    }))
  }

  private controls() {
    const { ids } = this.results
    const id = ids[this.current]
    const count = (this.family ? ids.filter((id) => this.lit(id)).length : ids.length) + this.extraApps.length
    return html`
      <div class="find">
      <label data-no-tips>
        ${icon('search', 18)}
        <input type="search" role="combobox" aria-label="Find an app" placeholder="Search"
          autocomplete="off" spellcheck="false" .value=${this.query}
          aria-autocomplete="list" aria-expanded="true" aria-controls="choices"
          aria-description=${this.available ? 'Search by name or keyword. Arrow keys choose and Enter opens an app.' : 'Search by name or keyword. Arrow keys preview, Enter opens and Alt+S stars an app.'}
          aria-keyshortcuts=${this.available ? nothing : 'Alt+S'}
          aria-activedescendant=${ifDefined(id ? `app-${id}` : undefined)}
          @input=${(e: InputEvent) => this.filter((e.target as HTMLInputElement).value)}>
        ${this.query || this.available ? nothing : html`<small class="keys" aria-hidden="true">Arrow keys preview · Enter opens · Alt+S stars</small>`}
        <small aria-live="polite">${count} ${count === 1 ? 'app' : 'apps'}</small>
      </label>
      ${this.available ? nothing : html`<div class="sift">
        <choice-keys name="Category" .keys=${familyKeys} .chosen=${this.family ?? everything} @choice=${this.changeFamily}></choice-keys>
        <choice-keys name="Order" .keys=${orderKeys} .chosen=${this.rated ? '' : this.order} @choice=${this.changeOrder}></choice-keys>
      </div>
      ${favoritesOnly(this.starred, this.stars.size, (event) => this.filterFavorites(event))}`}
      <view-switch .view=${this.view} @view-change=${this.changeView}></view-switch>
      </div>
    `
  }

  private shortcuts() {
    return html`
      <div class="start">
        <button class="folders-key" aria-pressed=${this.folders} @click=${this.toggleFolders}>${icon('folder', 17)} Folders</button>
        <button class="pin-dock" type="button" aria-label="Show app dock" aria-pressed=${!!this.docked}
          title="Keep Start here on the desktop" @click=${() => {
            emit(this, 'toggle-app-dock', !this.docked)
            this.dismiss()
          }}>${icon('pin', 17)}<span>Dock</span></button>
        <button class="arrange-key" type="button" aria-label="Arrange controls" aria-haspopup="dialog"
          title="Move the Apps orb and toolbars" @click=${() => {
            this.dismiss()
            emit(this, 'arrange-controls', true)
          }}>${icon('sliders', 16)}<span>Arrange</span></button>
        <app-shortcuts .profile=${this.shortcutProfile} data-no-tips @peek-app=${this.peekApp} @open-app=${(event: CustomEvent<AppId>) => this.choose(event.detail, true)}></app-shortcuts>
        <div class="tip"><b>Psst!</b> ${this.tip}</div>
      </div>
    `
  }

  private choices(rated: number) {
    const { ids, groups } = this.results
    const solo = this.settings && anySolo(this.settings)
    const flat = !this.rated && this.sorted !== 'Groups'
    const visible = new Set(ids)
    const row = (id?: AppId) => {
      if (this.movingRows && (!id || !this.movingRows.has(id))) return noChange
      // Compare the values on this row, even if the live settings object changed.
      const state = id && this.rowState(id, solo)
      return guard(state ? Object.values(state) : [], () => cache(state ? this.row(state.id, state) : nothing))
    }
    const group = ({ label, ids }: typeof groups[number][number]) => {
      if (!ids.some(id => visible.has(id))) return cache(nothing)
      const family = !this.rated && ids[0] && familyOf(ids[0])
      const lit = ids.some(id => visible.has(id) && this.lit(id))
      return cache(html`<div role="group" aria-label=${label} style=${ifDefined(family ? `--family:${families[family]}` : undefined)}>
        <h3 ?data-dim=${!lit}>${this.rated && ids[0] ? starsGiven(this.wholeStars(ids[0])) : label}</h3>
        ${ids.map(id => row(visible.has(id) ? id : undefined))}
      </div>`)
    }
    const columns = this.warming ? this.all.groups.slice(0, this.warming) : this.rated ? groups : this.all.groups
    const column = (items: typeof columns[number], index: number) => {
      // Earlier columns have already been prepared during this idle pass.
      if (this.warming && index < this.warming - 1) return noChange
      // A–Z and Recent redistribute results evenly across the columns.
      const list = flat ? groups[index]?.[0]?.ids : undefined
      if (flat ? !list : !items.some(item => item.ids.some(id => visible.has(id)))) return cache(nothing)
      return cache(html`<div class="column">${list
        ? Array.from({ length: maxColumnRows }, (_, i) => row(list[i]))
        : items.map(group)}</div>`)
    }
    return html`
      <div id="choices" role="listbox" class="directory" aria-label="Available apps">
      ${this.folder ? html`<div class="folder-title">${icon('folder', 18)}${this.folder.name}</div>
        ${this.folder.pins?.length ? html`<div class="pins" @apply-preset=${(event: CustomEvent<AppPreset>) => this.applyPreset(event.detail)}
          @peek-app=${this.peekApp}>${this.folder.pins.map(item => presetButton(item, true))}</div>` : nothing}` : nothing}
      <div class="groups" ?data-flat=${flat} ?data-rated=${this.rated}>
        ${this.folder && this.view === 'grid' ? ids.map(row) : columns.map(column)}
      </div>
        ${ids.length || this.extraApps.length || this.folder?.pins?.length ? nothing : html`<p role="status">${this.query ? 'No matching apps' : this.rated && !rated ? 'No rated apps yet' : this.starred && !this.stars.size ? 'No favorite apps yet' : 'No matching apps'}</p>`}
      </div>
    `
  }

  private get extraApps() {
    if (this.family || this.folder || this.starred || this.rated || !this.extensions?.length) return []
    const normalize = (s: string) => s.toLowerCase().replace(/[\s-]/g, '')
    const text = normalize(this.query)
    return this.extensions.filter(app => normalize(app.title + ' ' + app.id + ' ' + (app.description ?? '')).includes(text))
  }
  private launchExtension(app: DesktopApp) {
    this.dismiss()
    emit(this, 'open-extension', app.id)
  }
  private extras() {
    const row = (app: DesktopApp) => html`<button @click=${() => this.launchExtension(app)}>${icon(app.icon, 16)}${app.title}</button>`
    const apps = this.extraApps
    const tools = apps.filter(app => !app.group)
    const groups = [...new Set(apps.flatMap(app => app.group ?? []))]
    return html`${tools.length ? html`<div class="extensions" role="group" aria-label="Desktop tools">${tools.map(row)}</div>` : nothing}
      ${groups.map(name => {
        const members = apps.filter(app => app.group === name)
        return html`<details class="extension-group" ?open=${!!this.query}><summary>${name} <small>${members.length}</small></summary>
          <div class="extensions" role="group" aria-label=${name}>${members.map(row)}</div></details>`
      })}`
  }
  private directory() {
    // A host may supply its entire catalog. Keep the orb, search and
    // navigation, without showing simulator-only filters or shortcuts.
    if (this.available?.size === 0) return this.expanded ? html`
      <div class="find"><label>${icon('search', 18)}
        <input type="search" aria-label="Find an app" placeholder="Search apps" autocomplete="off"
          .value=${this.query} @input=${(e: InputEvent) => this.filter((e.target as HTMLInputElement).value)}>
      </label></div>
      <div class="extensions standalone" role="group" aria-label="Desktop tools">
        ${this.extraApps.map(app => html`<button @click=${() => this.launchExtension(app)}>
          ${icon(app.icon, 22)}<span>${app.title}<small>${app.description}</small></span></button>`)}
        ${this.extraApps.length ? nothing : html`<p role="status">No matching apps</p>`}
      </div>` : nothing
    const folder = this.detail?.folder
    const preset = this.detail?.preset
    const rated = this.expanded ? [...this.ratings.keys()].filter((id) => id in appDirectory).length : 0
    // Keep search controls and directory between opens. Recreate shortcuts, folder drafts
    // and live previews so they pick up saved changes and release resources.
    const main = !this.folder && !this.rated
    return html`
      ${cache(this.expanded ? this.controls() : nothing)}
      ${this.expanded && !this.available ? this.shortcuts() : nothing}
      ${this.expanded ? this.extras() : nothing}
      <div class="browser" data-view=${this.view} ?data-folders=${this.folders} ?data-folder=${!!this.folder}>
      ${this.expanded && this.folders ? html`<app-folders
        .groups=${guard([this.catalog, this.query, this.family, this.starred, this.starred && this.stars, this.rated, this.rated && this.ratings],
          () => this.folderGroups())}
        .selected=${this.folder?.key ?? this.folder?.name} .banks=${this.banks}
        @manage-presets=${this.dismiss} @peek-app=${this.peekApp} @all-apps=${this.allApps}
        @pick-folder=${(event: CustomEvent<Folder | undefined>) => this.pickFolder(event.detail)}
        @open-app=${(event: CustomEvent<AppId>) => this.choose(event.detail, true)} @apply-preset=${(event: CustomEvent<AppPreset>) => this.applyPreset(event.detail)}></app-folders>` : nothing}
      ${cache((this.expanded || this.warming) && main ? this.choices(rated) : nothing)}
      ${this.expanded && !main ? this.choices(rated) : nothing}
      ${
        this.expanded && this.preview && this.canPreview
          ? html`<div class="preview" @pointerenter=${this.keepShown}>
        ${folder ? html`<div class="summary contents">
          <strong>${folder.name} · ${folder.ids.length + (folder.pins?.length ?? 0)}</strong>
          <ul>
            ${folder.ids.map(id => html`<li>${appIcon(id, 18)}${appDirectory[id].title}</li>`)}
            ${folder.pins?.map(item => html`<li>${appIcon(item.app, 18)}${item.name} · ${appDirectory[item.app].title}</li>`)}
          </ul>
        </div>` : this.shown && this.offers(this.shown) ? html`
          ${preset ? html`<div class="summary"><strong>${appDirectory[this.shown].title} · ${preset.name}</strong>
              <div>${preset.loupe ? 'Restore the loupe controls.' : preset.description ?? appNotes[this.shown].use}</div>
              <button @click=${() => this.applyPreset(preset)}>Apply and open ${icon('open', 15)}</button></div>`
            : html`<app-caption .app=${this.shown} .query=${this.query} @keyword=${this.keyword}></app-caption>`}
          <app-preview opens aria-hidden="true" .passive=${this.shown === 'timeline'} .app=${this.shown} .preview=${preset ? (id: AppId) => this.preview!(id, preset.patch) : this.preview}
            @mousedown=${(event: MouseEvent) => event.preventDefault()}
            @click=${() => preset ? this.applyPreset(preset) : this.shown && this.choose(this.shown)}></app-preview>
          <div class="rate"><rating-rows role="group" aria-label=${`Your ratings of ${appDirectory[this.shown].title}`} .store=${appRatings} .of=${this.shown}
            @mousedown=${(event: MouseEvent) => event.preventDefault()}></rating-rows></div>
        ` : falls}
        <div class="all-ratings">
          ${rated || this.rated ? ratedOnly(this.rated, rated, 'apps', (event) => this.filterRated(event)) : nothing}
          ${rated ? html`<ratings-export></ratings-export>` : nothing}
        </div>
      </div>`
          : nothing
      }
      </div>
    `
  }
  protected override render() {
    const appearance = { theme: this.settings?.theme, artwork: this.artwork }
    return html`${appsButton(this.expanded, event => void this.show(event), appearance, this.prepare)}
      <div class="glass" id="launcher" popover="auto" role="dialog" aria-label="Apps" tabindex="-1"
          @toggle=${this.toggle} @keydown=${inputDispatcher.focused(this.key)}>
        ${this.directory()}
        ${this.available ? nothing : this.motion.grip()}
      </div>`
  }
}
customElements.define('instrument-menu', InstrumentMenu)
