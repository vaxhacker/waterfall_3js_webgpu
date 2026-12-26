/** The Apps menu, with its search, favorites and previews. */
import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { ifDefined } from 'lit/directives/if-defined.js'
import type { AppPreviewRenderer } from './app-preview'
import './app-preview'
import { warmPreview } from '../scenes/preview-picture'
import { launcherFinish } from './waterfall-orb'
import { appDirectory, appOrders, families, familyOf, findApps, rankApps, savedApps, type AppId, type AppOrder, type Family } from './app-directory'
import { toggleTag } from '../../simulation/scenes/library-search'
import { favoriteButton, favoritesOnly, loadStars, ratedOnly, starsGiven, toggleStar } from '../scenes/library-controls'
import { mostStars, wholeStars, type Ratings } from '../../simulation/scenes/ratings/star-ratings'
import { appRatings } from '../scenes/ratings/ratings-store'
import '../scenes/ratings/rating-rows'
import '../scenes/ratings/ratings-export'
import './app-caption'
import './app-shortcuts'
import '../controls/choice-keys'
import type { ScopeReader } from '../../renderer/picture/color/color-scope'
import './kolors-mark'
import '../sky/sun/suno-mark'
import { loadView, saveView, type View } from './view-switch'
import { emit } from '../controls/events'
import { foundation } from '../controls/foundation'
import { icon } from '../controls/icons'
import { appBus, appIcon, sceneActivity, sourceStatus } from './app-activity'
import { menuMeter, MenuMeters, type MenuAudio } from '../controls/menu-meters'
import type { Settings } from '../../simulation/settings/settings'
import { anySolo } from '../../simulation/sound/mixer/mixer'
import meterStyles from '../controls/menu-meters.css'
import styles from './instrument-menu.css'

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
    open: { attribute: false },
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
  static override styles = [...foundation, meterStyles, styles]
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
  declare preview?: AppPreviewRenderer
  declare private shown: AppId | undefined
  private previewDelay = 0
  private previewFrame = 0
  /** The app that is about to take over the preview. */
  private next: AppId | undefined
  private readonly canPreview = matchMedia('(hover: hover) and (min-height: 411px)')
  private results = findApps()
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

  private peek(id?: AppId) {
    this.stopWaiting()
    if (!id || !this.preview || !this.expanded || !this.canPreview.matches) {
      this.shown = undefined
      return
    }
    if (this.shown === id) return
    warmPreview(id)
    this.next = id
    // The mouse is heard once in a frame. When frames are slow it can be
    // somewhere else by now, and the next frame says so first.
    this.previewDelay = window.setTimeout(() => {
      this.previewFrame = requestAnimationFrame(() => {
        this.next = undefined
        if (this.expanded && this.offers(id)) this.shown = id
      })
    }, 135)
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
    if (this.shown && this.offers(this.shown)) this.stopWaiting()
  }

  /** Favorites stay beside the list, also while a search hides them there. */
  private offers(id: AppId) {
    return this.results.ids.includes(id) || this.stars.has(id) || id === this.justRated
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
  override connectedCallback() {
    super.connectedCallback()
    this.ratings = appRatings.all()
    this.releaseRatings = appRatings.watch(this.ratingsChanged)
  }
  protected override willUpdate() {
    this.remember()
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
    this.recent = new Set([...ids, ...this.recent])
    save(recentKey, JSON.stringify([...this.recent]))
  }
  protected override shouldUpdate(changes: PropertyValues) {
    if (changes.size !== 1 || !changes.has('settings')) return true
    const before = changes.get('settings') as Settings | undefined
    if (before?.theme !== this.settings?.theme) return true
    if (!this.expanded) return false
    if (!before || !this.settings) return true
    // A changing level belongs to the small meter. Keep the search cursor
    // and the faceplate untouched when the set of enabled apps is stable.
    const previousSolo = anySolo(before)
    const nextSolo = anySolo(this.settings)
    return this.results.ids.some(id => {
      const bus = appBus(id)
      return bus ? sourceStatus(before, bus, previousSolo, id) !== sourceStatus(this.settings, bus, nextSolo, id)
        : sceneActivity(id, before) !== sceneActivity(id, this.settings)
    })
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
    window[method]('resize', this.place)
    window.visualViewport?.[method]('resize', this.place)
    window.visualViewport?.[method]('scroll', this.place)
  }
  override disconnectedCallback() {
    this.releaseRatings?.()
    this.listen(false)
    this.peek()
    this.expanded = false
    super.disconnectedCallback()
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
    const y = height - (button.bottom - top) > 300 ? Math.max(top + 8, button.bottom + 8) : top + 8
    const w = Math.min(this.preview && this.canPreview.matches ? 1560 : 760, width - 16)
    if (!this.canPreview.matches) this.peek()
    else if (!this.shown) this.peek(this.results.ids[Math.max(0, this.current)])
    style.width = `${w}px`
    style.left = `${Math.max(left + 8, Math.min(left + width - w - 8, button.right - w))}px`
    style.top = `${y}px`
    style.setProperty('--room', `${Math.max(95, top + height - y - 9)}px`)
  }
  private async show(event?: MouseEvent) {
    if (this.drawer.matches(':popover-open')) {
      this.dismiss()
      return
    }
    this.starred = this.rated = false
    this.family = undefined
    this.filter('')
    this.expanded = true
    this.drawer.showPopover()
    this.peek(this.results.ids[0])
    this.place()
    this.listen(true)
    await this.updateComplete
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
  private choose(id: AppId) {
    const color = id === 'sensor' && /\b(?:syna?esth|syneth|hue\b|chroma\b|warmth\b|brightness\b|colors?\b)/i.test(this.query)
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
    this.starred = !this.starred
    this.filter(this.query)
    this.focusSearch(event)
  }
  private filterRated(event?: MouseEvent) {
    this.rated = !this.rated
    this.filter(this.query)
    this.focusSearch(event)
  }
  private favorite(id: AppId, event?: MouseEvent) {
    this.stars = toggleStar(storageKey, this.stars, id, savedApps)
    if (this.starred) {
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
    this.view = event.detail
    saveView(viewKey, this.view)
    // Keep the app under the search cursor in sight as the rows move.
    const id = this.results.ids[this.current]
    if (id) void this.updateComplete.then(() => this.renderRoot.querySelector(`#app-${id}`)?.scrollIntoView({ block: 'nearest' }))
  }
  private changeOrder(event: CustomEvent<AppOrder>) {
    this.order = event.detail
    this.rated = false
    save(orderKey, this.order)
    this.filter(this.query)
    this.focusSearch(event)
  }
  private changeFamily(event: CustomEvent<Family | typeof everything>) {
    this.family = event.detail === everything ? undefined : event.detail
    this.current = -1
    if (this.query.trim()) this.current = this.step(1)
    const first = this.results.ids[this.current < 0 ? this.step(1) : this.current]
    this.peek(first)
    if (first && this.family) this.bringUp(first)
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
    const favorites = this.starred ? this.stars : undefined
    return this.rated ? rankApps(findApps(this.query, favorites, 'A–Z'), (id) => this.wholeStars(id))
      : findApps(this.query, favorites, this.order, this.recent)
  }
  private keyword(event: CustomEvent<string>) {
    this.filter(toggleTag(this.query, event.detail))
    this.focusSearch()
  }
  private filter(value: string) {
    this.query = value
    this.results = this.find()
    this.current = -1
    const { keyword, ids } = this.results
    const first = keyword && this.lit(keyword) ? ids.indexOf(keyword) : this.step(1)
    if (value.trim()) this.current = first
    const id = this.results.ids[first]
    this.peek(id)
    this.renderRoot.querySelector('.directory')?.scrollTo(0, 0)
    if (id && (this.family || keyword)) void this.updateComplete.then(() => this.bringUp(id))
  }
  private key(e: KeyboardEvent) {
    e.stopPropagation()
    if (e.isComposing) return
    const { ids } = this.results
    if (e.key === 'Escape') {
      e.preventDefault()
      if (this.query) {
        this.filter('')
        this.focusSearch()
      } else if (this.rated) this.filterRated()
      else if (this.starred) this.filterFavorites()
      else if (this.family) {
        this.family = undefined
        this.focusSearch()
      }
      else this.dismiss()
      return
    }
    // Native buttons keep their own Space and Enter behavior. Only the
    // combobox should interpret Enter as a request to launch an app.
    if (!(e.target instanceof HTMLInputElement) || !ids.length) return
    if (e.altKey && e.key.toLowerCase() === 's') {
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
      this.select(this.beside(e.key === 'ArrowRight' ? 1 : -1))
      return
    }
    const up = e.key === 'ArrowUp'
    if (!up && e.key !== 'ArrowDown') return
    e.preventDefault()
    this.select(this.step(up ? -1 : 1))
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
  private select(position: number) {
    const id = this.results.ids[position]
    if (!id) return
    this.current = position
    this.peek(id)
    this.renderRoot.querySelector(`#app-${id}`)?.scrollIntoView({ block: 'nearest' })
  }
  /** The app at the same height in the next column, however many columns fit. */
  private beside(direction: 1 | -1) {
    const place = (id: AppId | undefined) => this.renderRoot.querySelector(`#app-${id}`)?.getBoundingClientRect()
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
  private row(id: AppId) {
    const active = this.results.ids[this.current] === id
    const shown = id === 'color' || id === 'timeline' || id === 'mixer' || id === 'input' || id === 'widget'
      ? this[`${id}Open`] : this.open?.has(id)
    const bus = appBus(id)
    const reason = bus ? sourceStatus(this.settings, bus, undefined, id) : ''
    const effect = sceneActivity(id, this.settings)
    // The mixer has no source of its own. It is on while sound plays.
    const enabled = id === 'mixer' ? !!this.audio : bus ? !!this.settings && !reason : !!effect
    const action = shown ? 'Bring ' + appDirectory[id].title + ' forward.' : 'Open ' + appDirectory[id].title + '.'
    const detail = bus ? reason || (this.audio ? 'Dry stereo levels.' : id === 'mixer' ? 'Sound is off.' : 'Source enabled. Playback off.')
      : effect ? effect + ' active.' : ''
    const hint = [action, detail].filter(Boolean).join(' ')
    const stars = this.wholeStars(id)
    return html`<div class="entry" style=${`--family:${families[familyOf(id)]}`} ?data-dim=${!this.lit(id)} @pointerenter=${(e: PointerEvent) => this.point(e, id)}
      @pointermove=${(e: PointerEvent) => this.point(e, id)} @pointerleave=${() => { if (this.next === id) this.keepShown() }}>
      <div role="option" id="app-${id}" data-app=${id} aria-selected=${active}
      ?data-on=${enabled} ?data-shown=${shown} ?data-peek=${this.shown === id}
      aria-description=${[hint, appDirectory[id].use, this.stars.has(id) ? 'Saved in favorites.' : '', stars ? `Rated ${stars} of ${mostStars}.` : ''].join(' ')}
      @mousedown=${(event: MouseEvent) => event.preventDefault()} @click=${() => this.choose(id)}>
      ${appIcon(id)}
      ${id === 'suno' ? html`<suno-mark></suno-mark>`
        : id === 'color' ? html`<kolors-mark .scope=${this.scope}></kolors-mark>`
        : html`<span class="name">${appDirectory[id].title}</span>`}
      ${this.view === 'list' ? html`<span class="about" aria-hidden="true">${appDirectory[id].use}</span>` : nothing}
      ${bus && enabled ? menuMeter(bus) : nothing}
      ${shown ? html`<i title="Open" aria-label="Open"></i>` : nothing}
      </div>
      ${favoriteButton(appDirectory[id].title, this.stars.has(id), (event) => this.favorite(id, event), active ? 0 : -1)}
    </div>`
  }
  private directory() {
    const { ids, groups } = this.results
    const id = ids[this.current]
    const count = ids.filter((id) => this.lit(id)).length
    const rated = [...this.ratings.keys()].filter((id) => id in appDirectory).length
    return html`
      <div class="find">
      <label data-no-tips>
        ${icon('search', 18)}
        <input type="search" role="combobox" aria-label="Find an app" placeholder="Search apps"
          autocomplete="off" spellcheck="false" .value=${this.query}
          aria-autocomplete="list" aria-expanded="true" aria-controls="choices"
          aria-description="Search by name or keyword. Arrow keys preview, Enter opens and Alt+S stars an app." aria-keyshortcuts="Alt+S"
          aria-activedescendant=${ifDefined(id ? `app-${id}` : undefined)}
          @input=${(e: InputEvent) => this.filter((e.target as HTMLInputElement).value)}>
        ${this.query ? nothing : html`<small class="keys" aria-hidden="true">Arrow keys preview · Enter opens · Alt+S stars</small>`}
        <small aria-live="polite">${count} ${count === 1 ? 'app' : 'apps'}</small>
      </label>
      <div class="sift">
        <choice-keys name="Category" .keys=${familyKeys} .chosen=${this.family ?? everything} @choice=${this.changeFamily}></choice-keys>
        <choice-keys name="Order" .keys=${orderKeys} .chosen=${this.rated ? '' : this.order} @choice=${this.changeOrder}></choice-keys>
      </div>
      ${favoritesOnly(this.starred, this.stars.size, (event) => this.filterFavorites(event))}
      <view-switch .view=${this.view} @view-change=${this.changeView}></view-switch>
      </div>
      <div class="browser" data-view=${this.view}>
      <div id="choices" role="listbox" class="directory" aria-label="Available apps"><div class="groups" ?data-flat=${!this.rated && this.order !== 'Groups'} ?data-rated=${this.rated}>
        ${groups.map(
          (column) => html`<div class="column">
          ${column.map(
            ({ label, ids }) => {
              if (!label) return ids.map((id) => this.row(id))
              const family = !this.rated && ids[0] && familyOf(ids[0])
              return html`<div role="group" aria-label=${label} style=${ifDefined(family ? `--family:${families[family]}` : undefined)}>
            <h3 ?data-dim=${!ids.some((id) => this.lit(id))}>${this.rated && ids[0] ? starsGiven(this.wholeStars(ids[0])) : label}</h3>${ids.map((id) => this.row(id))}
          </div>`
            },
          )}
        </div>`,
        )}
      </div>
        ${ids.length ? nothing : html`<p role="status">${this.query ? 'No matching apps' : this.rated && !rated ? 'No rated apps yet' : this.starred && !this.stars.size ? 'No favorite apps yet' : 'No matching apps'}</p>`}
      </div>
      ${this.preview || this.stars.size ? html`<app-shortcuts .apps=${this.stars}
          @peek-app=${(event: CustomEvent<AppId>) => this.peek(event.detail)}
          @open-app=${(event: CustomEvent<AppId>) => this.choose(event.detail)}></app-shortcuts>` : nothing}
      ${
        this.preview
          ? html`<div class="preview" @pointerenter=${this.keepShown}>
        ${this.shown && this.offers(this.shown) ? html`
          <app-caption .app=${this.shown} .query=${this.query} @keyword=${this.keyword}></app-caption>
          <app-preview opens aria-hidden="true" .passive=${this.shown === 'timeline'} .app=${this.shown} .preview=${this.preview}
            @mousedown=${(event: MouseEvent) => event.preventDefault()}
            @click=${() => this.shown && this.choose(this.shown)}></app-preview>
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
    const finish = launcherFinish(this.settings?.theme ?? '')
    return html`<button class="trigger" data-finish=${finish} type="button" aria-haspopup="dialog" aria-expanded=${this.expanded}
        aria-controls="launcher" aria-label="Apps" title="Apps · Open an app or bring its window forward" popovertarget="launcher"
        @click=${(e: MouseEvent) => {
          e.preventDefault()
          void this.show(e)
        }}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            void this.show()
          }
        }}>
        <waterfall-orb finish=${finish} aria-hidden="true" ?flow=${this.expanded}></waterfall-orb>
      </button>
      <div class="glass" id="launcher" popover="auto" role="dialog" aria-label="Apps" tabindex="-1"
          @toggle=${this.toggle} @keydown=${this.key}>
        ${this.expanded ? this.directory() : nothing}
      </div>`
  }
}
customElements.define('instrument-menu', InstrumentMenu)
