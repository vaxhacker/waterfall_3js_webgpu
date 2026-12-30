import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { popularity } from '@waterfallsim/studio/app/analytics'
import { renamedScenes } from '@waterfallsim/studio/scene/config'
import { enabled as community } from '@waterfallsim/studio/ui/community-client'
import { favoriteButton, favoritesOnly, keywordButton, loadStars, ratedOnly, starsGiven, toggleStar } from '@waterfallsim/studio/ui/library-controls'
import { inSpareMoments } from '@waterfallsim/studio/ui/spare-moments'
import '@waterfallsim/studio/ui/link-button'
import '@waterfallsim/studio/ui/tag-filters'
import discovery from './styles/discovery.css'
import {
  sceneFacets,
  sceneSections,
  similarScenes,
  toggleChoice,
  savedSceneNames,
  sceneStarsKey as storageKey,
  type FilterPicks,
} from '@waterfallsim/studio/scene/scene-finder'
import library from './styles/library.css'
import cards from './styles/cards.css'
import previewStyles from './styles/preview.css'
import libraryLayout from './styles/library-layout.css'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { LiveTiles } from '@waterfallsim/studio/ui/live-tiles'
import type { QuickMorph } from '@waterfallsim/studio/ui/quick-morph'
import '@waterfallsim/studio/ui/quick-morph'
import type { SlideOptions } from '@waterfallsim/studio/scene/slides'
import type { Side } from '@waterfallsim/studio/scene/crossfader'
import { html, LitElement, nothing } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { cache } from 'lit/directives/cache.js'
import { presetNote, watchPresetNote } from '@waterfallsim/studio/ui/preset-notes'
import {
  sceneCatalog,
  sceneFilter,
  searchTags,
  toggleTag,
  type Scene,
} from '@waterfallsim/studio/scene/scene-search'
import '@waterfallsim/studio/ui/thumbnail'
import '@waterfallsim/studio/ui/rating-rows'
import { wholeStars, type Ratings } from '@waterfallsim/studio/scene/star-ratings'
import { sceneRatings } from '@waterfallsim/studio/ui/ratings-store'
import '@waterfallsim/studio/ui/ratings-export'
import { once } from '@waterfallsim/studio/scene/once'
import { emit } from '@waterfallsim/studio/ui/events'
import { icon } from '@waterfallsim/studio/ui/icons'

const all = 'All scenes'
// Cards to build before the library first shows, above and below the
// current scene. The tallest layout has room for about 24.
const above = 12
const below = 30
interface BrowserPlace {
  group: string
  query: string
  tags: FilterPicks
  filters: boolean
  starred: boolean
  rated: boolean
  top: number
  seed: number
  focus: number
}
const quickTags = [
  'realistic',
  'night',
  'rain',
  'fire',
  'ice',
  'wildlife',
  'space',
  'surreal',
  'retro',
  'ambient',
  'music',
  'telephoto',
]
const sceneGroups = once(() => [
  ...new Set([
    'Natural wonders',
    'Headwaters',
    'World falls',
    'What if?',
    'Headliners',
    'Committees of Manitoba',
    'The Orchard Above the Storm',
    'Hotline Broward County',
    'Briarfall',
    'Screensavers',
    'Electronica',
    'Encore',
    'Nightfall',
    'Showpieces',
    'Field studies',
    'Demoscene',
    'Glitch lab',
    ...sceneCatalog().map((scene) => scene.group),
  ]),
].map((name) => ({
  name,
  items: sceneCatalog().filter((scene) => scene.group === name),
})))
export type Preview = (
  canvas: HTMLCanvasElement,
  index: number,
  slides?: () => SlideOptions,
  targetIndex?: number,
  opening?: import('@waterfallsim/studio/scene/settings').Settings,
) => () => void

export class PresetBrowser extends LitElement {
  static override properties = {
    preview: { attribute: false },
    preparePick: { attribute: false },
    options: { attribute: false },
    index: { type: Number },
    endpoint: {},
    group: { state: true },
    query: { state: true },
    inspected: { state: true },
    rolling: { state: true },
    filters: { state: true },
    tags: { state: true },
    stars: { state: true },
    starred: { state: true },
    rated: { state: true },
    ratings: { state: true },
    seed: { state: true },
    built: { state: true },
  }
  declare index: number
  declare endpoint?: Side | number
  declare group: string
  declare query: string
  declare inspected: number
  declare rolling: boolean
  declare filters: boolean
  declare tags: FilterPicks
  declare stars: FilterPicks
  declare starred: boolean
  /** Only presets with stars, the best first. */
  declare rated: boolean
  declare ratings: Ratings
  declare seed: number
  /** Collections of the full list that have their cards. The others keep
   * their space, and get them once the library is on screen. */
  declare private built: ReadonlySet<string>
  private building = false
  private places: BrowserPlace[] = []
  private results?: ReturnType<typeof sceneFacets>
  private previousTags?: FilterPicks
  private counts?: {
    query: string
    group: string
    tags: FilterPicks
    stars: FilterPicks
    starred: boolean
    rated: boolean
    ratings: Ratings
    seed: number
    map: ReadonlyMap<string, number>
  }

  private tiles: LiveTiles | undefined
  declare preview?: Preview
  declare preparePick?: (index: number) => void
  private single = -1
  private prepareTimer = 0
  declare options?: SlideOptions
  private pending = 0
  private stop: (() => void) | undefined
  private readonly wide = matchMedia('(min-width: 900px) and (min-height: 520px)')
  constructor() {
    super()
    this.rolling = false
    this.index = 0
    this.inspected = -1
    this.group = all
    this.query = ''
    this.filters = false
    this.tags = new Set()
    this.stars = loadStars(storageKey, savedSceneNames)
    this.starred = this.rated = false
    this.ratings = sceneRatings.all()
    this.seed = -1
    this.built = new Set()
  }
  static override styles = [...foundation, library, cards, previewStyles, libraryLayout, discovery]
  private seenNote = ''
  private releaseNote: (() => void) | undefined
  private noteText = ''
  private comment(name: string) {
    if (name !== this.seenNote) {
      this.releaseNote?.()
      this.seenNote = name
      this.noteText = presetNote(name).text
      this.releaseNote = watchPresetNote(name, () => {
        this.noteText = presetNote(name).text
        this.requestUpdate()
      })
    }
    return this.noteText
  }
  private readonly starsChanged = ({ key }: StorageEvent) => {
    if (key === storageKey || key === null) this.stars = loadStars(storageKey, savedSceneNames)
  }
  override connectedCallback() {
    super.connectedCallback()
    window.addEventListener('storage', this.starsChanged)
    this.wide.addEventListener('change', this.release)
    this.ratings = sceneRatings.all()
    this.releaseRatings = sceneRatings.watch(() => (this.ratings = sceneRatings.all()))
    if (this.hasUpdated) this.buildRest()
  }
  private releaseRatings: (() => void) | undefined
  override disconnectedCallback() {
    window.removeEventListener('storage', this.starsChanged)
    clearTimeout(this.prepareTimer)
    this.releaseRatings?.()
    this.releaseNote?.()
    this.seenNote = ''
    this.cancelHold()
    this.tiles?.destroy()
    this.tiles = undefined
    this.wide.removeEventListener('change', this.release)
    this.release()
    super.disconnectedCallback()
  }
  protected override willUpdate() {
    if (this.built.size) return
    // Without a way to keep the space, late cards would push the others down.
    if (CSS.supports('(contain-intrinsic-block-size: round(up, 1cqi, 1px)) and (content-visibility: hidden)'))
      this.built = this.aroundCurrent()
    else this.buildAll()
  }
  private aroundCurrent() {
    const groups = sceneGroups()
    const home = Math.max(0, groups.findIndex(({ items }) => items.some(({ index }) => index === this.index)))
    const names = new Set([groups[home]!.name])
    for (const [step, enough] of [[-1, above], [1, below]] as const) {
      let cards = 0
      for (let i = home + step; groups[i] && cards < enough; i += step) {
        names.add(groups[i]!.name)
        cards += groups[i]!.items.length
      }
    }
    return names
  }
  /** Add the other cards between frames, one collection at a time. */
  private buildRest() {
    if (this.building) return
    this.building = true
    inSpareMoments(() => {
      const next = this.isConnected && sceneGroups().find(({ name }) => !this.built.has(name))
      if (next) {
        this.built = new Set([...this.built, next.name])
        // Build now, so the time it takes counts against this moment.
        this.performUpdate()
      }
      this.building = !!next
      return this.building
    })
  }
  private buildAll() {
    if (this.built.size < sceneGroups().length) this.built = new Set(sceneGroups().map(({ name }) => name))
  }
  protected override firstUpdated() {
    this.buildRest()
    const list = this.renderRoot.querySelector('article')!
    const card = list.querySelector<HTMLElement>('.card[aria-pressed="true"]')
    if (!card) return
    list.scrollTop = Math.max(
      0,
      card.getBoundingClientRect().top -
        list.getBoundingClientRect().top -
        (list.clientHeight - card.offsetHeight) * 0.43,
    )
  }
  protected override updated(changes: Map<PropertyKey, unknown>) {
    if (changes.has('query') || changes.has('preparePick') || changes.has('group') ||
        changes.has('tags') || changes.has('starred') || changes.has('rated') || changes.has('seed')) {
      clearTimeout(this.prepareTimer)
      const index = this.single
      if (this.preparePick && index >= 0 && this.query.trim()) {
        this.prepareTimer = window.setTimeout(() => {
          if (this.isConnected && index === this.single && !this.stop) this.preparePick?.(index)
        }, 120)
      }
    }
    if (changes.has('rolling') || changes.has('preview')) {
      this.tiles?.destroy()
      this.tiles = undefined
      if (this.rolling && this.preview) {
        this.release()
        this.tiles = new LiveTiles(this.renderRoot.querySelector('article')!, this.preview)
        this.tiles.start()
      }
    } else if (
      ['query', 'group', 'seed', 'starred', 'rated', 'tags', 'stars', 'filters', 'built'].some((key) => changes.has(key)) ||
      (this.rated && changes.has('ratings'))
    )
      this.tiles?.start()
    // Other cards can come into view without a scroll.
    if (['query', 'group', 'seed', 'starred', 'rated', 'ratings', 'tags', 'stars', 'filters'].some((key) => changes.has(key))) this.scrolled()
    if (
      !this.rolling &&
      changes.has('preview') &&
      this.preview &&
      (this.inspected >= 0 || (this.group === all && !this.query)) &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      this.cue(this.inspected < 0 ? this.index : this.inspected, true)
  }
  /** The first match, also when its collection has not had its turn yet. */
  private firstCard() {
    const later = this.renderRoot.querySelector<HTMLElement>('.grid')?.dataset.later
    if (later) {
      this.built = new Set([...this.built, later])
      this.performUpdate()
    }
    return this.renderRoot.querySelector<HTMLButtonElement>('.card')
  }
  /** Someone went further than the cards reach. Build what is in view first. */
  private scrolled = () => {
    const list = this.renderRoot.querySelector('article')!
    const { top, bottom } = list.getBoundingClientRect()
    const names = [...list.querySelectorAll<HTMLElement>('.grid[data-later]')]
      .filter((grid) => {
        const box = grid.getBoundingClientRect()
        return box.bottom > top - 200 && box.top < bottom + 200
      })
      .map((grid) => grid.dataset.later!)
    if (names.length) this.built = new Set([...this.built, ...names])
  }
  private release = () => {
    clearTimeout(this.crossing)
    clearTimeout(this.pending)
    this.pending = 0
    this.stop?.()
    this.stop = undefined
    this.tiles?.resume()
    const canvas = this.renderRoot?.querySelector<HTMLCanvasElement>('.frame canvas')
    if (canvas) delete canvas.dataset.time
  }
  private cue(i: number, initial = false) {
    if (!this.wide.matches || (i === this.inspected && (this.stop || this.pending))) return
    this.release()
    this.inspected = i
    // Browsing with Tab or a pointer can reach a warning before the user
    // has read it. Show the details but keep the cover still.
    if (sceneCatalog()[i]?.flashes) return
    this.tiles?.pause()
    // Start the selected scene ahead of the grid's stills. Keep the dwell
    // on pointer movement so sweeping across a row doesn't start every scene.
    const play = () => {
      this.pending = 0
      const canvas = this.renderRoot.querySelector<HTMLCanvasElement>('.frame canvas')
      if (canvas && this.isConnected) this.stop = this.preview?.(canvas, i)
    }
    if (initial) play()
    else this.pending = window.setTimeout(play, 105)
  }
  private filter(group: string, query: string) {
    this.cancelHold()
    this.release()
    this.group = group
    this.query = query
    this.inspected = -1
    this.renderRoot.querySelector('article')?.scrollTo(0, 0)
  }
  private chooseTag(key: string) {
    this.tags = toggleChoice(this.tags, key)
    this.filter(this.group, this.query)
  }
  private toggleStar(i: number) {
    const name = sceneCatalog()[i]!.name
    this.stars = toggleStar(storageKey, this.stars, name, savedSceneNames, renamedScenes)
    popularity('scene_favorite', name, '', Number(this.stars.has(name)))
    if (this.starred) {
      this.release()
      this.inspected = -1
    }
  }
  private reset() {
    this.places.length = 0
    this.tags = new Set()
    this.starred = this.rated = false
    this.seed = -1
    this.filter(all, '')
  }
  private async nearby(index: number) {
    const { query, group, tags, filters, starred, rated, seed } = this
    const top = this.renderRoot.querySelector('article')?.scrollTop ?? 0
    this.places.push({ query, group, top, starred, rated, tags, filters, seed, focus: index })
    if (this.places.length > 24) this.places.shift()
    this.tags = new Set()
    this.seed = index
    this.filters = this.starred = this.rated = false
    this.filter(all, '')
    await this.updateComplete
    this.renderRoot.querySelector<HTMLButtonElement>('.back')?.focus({ preventScroll: true })
  }
  private async back() {
    const place = this.places.pop()
    if (!place) return
    this.seed = place.seed
    this.tags = place.tags
    this.starred = place.starred
    this.rated = place.rated
    this.filters = place.filters
    this.buildAll()
    this.filter(place.group, place.query)
    await this.updateComplete
    const list = this.renderRoot.querySelector('article')!
    list.scrollTop = place.top
    list
      .querySelector<HTMLButtonElement>(`[data-scene="${place.focus}"] .similar`)
      ?.focus({ preventScroll: true })
  }
  private tagButton(label: string, active: Set<string>) {
    return keywordButton(label, active, () => this.filter(this.group, toggleTag(this.query, label)))
  }
  private hold = 0
  private origin: [number, number] | undefined
  private cancelHold = () => {
    clearTimeout(this.hold)
    this.origin = undefined
  }
  private picker() {
    return this.renderRoot.querySelector<QuickMorph>('quick-morph')!
  }
  private openMorph(i: number) {
    this.cancelHold()
    if (this.picker().shadowRoot?.querySelector('dialog[open]')) return
    this.release()
    this.tiles?.pause()
    const picker = this.picker()
    void picker.open(this.index, i, this.options, this.preview).then(() => {
      picker.shadowRoot
        ?.querySelector('dialog')
        ?.addEventListener('close', () => this.tiles?.resume(), { once: true })
    })
  }
  // Cards lie between a card and the details at the right. On the way there, the
  // pointer has to rest on one before it takes over from the one in the details.
  private crossing = 0
  /** The scene in the details, also before a card was pointed at. */
  private shown = -1
  private point(tile: HTMLElement, index: number) {
    const shown = this.renderRoot.querySelector(`article [data-scene="${this.shown}"]`)
    if (shown && shown !== tile && shown.getBoundingClientRect().left < tile.getBoundingClientRect().left)
      this.crossing = window.setTimeout(() => this.cue(index), 300)
    else this.cue(index)
  }
  // Stars can sort the list again. The details stay with the scene being rated.
  private readonly holdShown = () => {
    this.inspected = this.shown
  }
  /** Play the scene in the details while someone looks at it there. */
  private readonly enterDetails = ({ pointerType }: PointerEvent) => {
    if (pointerType !== 'mouse' || this.stop || this.pending || sceneCatalog()[this.shown]?.flashes ||
      matchMedia('(prefers-reduced-motion: reduce)').matches) return
    this.cue(this.shown)
  }
  private readonly leaveDetails = () => {
    if (this.tiles) this.release()
  }
  /** 1 to 5 on a card rate the whole scene, 0 takes the rating away. */
  private rateKey(e: KeyboardEvent) {
    if (!/^[0-5]$/.test(e.key) || e.ctrlKey || e.altKey || e.metaKey) return
    const card = (e.target as Element).closest('.card')?.closest<HTMLElement>('[data-scene]')
    const scene = card && sceneCatalog()[Number(card.dataset.scene)]
    if (!scene) return
    e.preventDefault()
    sceneRatings.rate(scene.name, 'overall', Number(e.key))
    if (!this.rated) return
    // The list was sorted again. Keep the keyboard on the same scene.
    void this.updateComplete.then(() =>
      (this.renderRoot.querySelector<HTMLElement>(`article [data-scene="${scene.index}"] .card`) ??
        this.renderRoot.querySelector<HTMLElement>('.rated'))?.focus())
  }
  // The picture, favorite and action buttons share a single preview. Only
  // leaving the whole tile should interrupt the dwell or stop playback.
  private readonly inspectCard = {
    capture: true,
    handleEvent: ({ target, type, relatedTarget }: PointerEvent | FocusEvent) => {
      if (!(target instanceof HTMLElement)) return
      const tile = type === 'focus' || type === 'blur' ? target.closest<HTMLElement>('.tile') : target
      if (!tile?.classList.contains('tile')) return
      const index = Number(tile.dataset.scene)
      if (type === 'pointerleave' || type === 'blur') {
        if (relatedTarget instanceof Node && tile.contains(relatedTarget)) return
        clearTimeout(this.crossing)
        if (index === this.inspected) this.release()
      } else if (type === 'focus') this.cue(index)
      else this.point(tile, index)
    },
  }
  private activate(e: MouseEvent) {
    const button = (e.target as Element).closest('button')
    const item = button?.closest<HTMLElement>('[data-scene]')
    if (!button || !item) return
    const i = Number(item.dataset.scene)
    if (button.classList.contains('favorite')) return this.toggleStar(i)
    if (button.classList.contains('similar')) return void this.nearby(i)
    if (button.classList.contains('morph')) {
      this.cancelHold()
      if (!this.picker().shadowRoot?.querySelector('dialog[open]')) emit(this, 'morph', i)
    } else emit(this, button.classList.contains('mix') ? 'mix-with' : 'choose', i)
  }
  private morphTarget(e: Event) {
    const item = (e.target as Element).closest('button.morph')?.closest<HTMLElement>('[data-scene]')
    if (item) return Number(item.dataset.scene)
  }
  private startHold(e: PointerEvent) {
    this.cancelHold()
    if (!e.isPrimary || e.button !== 0) return
    const i = this.morphTarget(e)
    if (i === undefined) return
    this.origin = [e.clientX, e.clientY]
    this.hold = window.setTimeout(() => this.openMorph(i), 440)
  }
  private moveHold(e: PointerEvent) {
    if (this.origin && Math.hypot(this.origin[0] - e.clientX, this.origin[1] - e.clientY) > 9)
      this.cancelHold()
  }
  private showTiming(e: KeyboardEvent | MouseEvent) {
    if (e instanceof KeyboardEvent && e.key !== 'ArrowDown') return
    const i = this.morphTarget(e)
    if (i === undefined) return
    e.preventDefault()
    this.openMorph(i)
  }
  private actions(scene: Scene, detail = false) {
    if (typeof this.endpoint === 'number')
      return html`<button class="load" aria-label=${`Use ${scene.name} in cue ${this.endpoint}`}>
        Use in cue ${this.endpoint}
      </button>`
    if (this.endpoint)
      return html`<button class="load" aria-label=${`Use ${scene.name} as scene ${this.endpoint}`}>
        Use as ${this.endpoint}
      </button>`
    return html`
      ${
        detail
          ? nothing
          : html`<button aria-label=${`Load ${scene.name}`} title="Switch to this scene immediately">
            Load
          </button>`
      }
      <button
        class=${detail ? 'morph load' : 'morph'}
        aria-label=${detail ? 'Morph to' : `Morph to ${scene.name}`}
        aria-haspopup="dialog"
        aria-keyshortcuts="ArrowDown"
        title="Click to morph · Hold or press ↓ for timing and shape"
      >
        Morph to
      </button>
      <button
        class="mix"
        aria-label=${`A/B mix with ${scene.name}`}
        title="Open the scene crossfader with your current settings on A and this preset on B."
      >
        A/B<span> mix</span>
      </button>`
  }
  private cardStars(name: string) {
    const stars = wholeStars(this.ratings.get(name))
    return stars ? starsGiven(stars) : nothing
  }
  private card(scene: Scene) {
    const i = scene.index
    const favorite = this.stars.has(scene.name)
    const why = this.seed < 0 ? undefined : similarScenes(this.seed).find((r) => r.scene === scene)?.reasons
    return html`<div class="tile" data-scene=${i}>
      <button
        class="card"
        data-tip=${typeof this.endpoint === 'number' ? `Replace the scene in cue ${this.endpoint}.`
          : this.endpoint ? `Use this preset as scene ${this.endpoint}.` : nothing}
        aria-pressed=${i === this.index}
        aria-keyshortcuts="0 1 2 3 4 5"
      >
        <scene-thumb class="picture" .index=${i} data-preview=${scene.flashes ? nothing : i}></scene-thumb>
        ${i === this.index ? html`<span class="mark">${icon('check', 15)}</span>` : nothing}
        ${scene.flashes ? html`<span class="warning">Flashes</span>` : nothing}
        <span class="caption">${this.cardStars(scene.name)}<strong>${scene.name}</strong><small>${why ? why.join(' · ') : scene.description}</small></span>
      </button>
      <div class="picks">
        <button class="similar" aria-label=${`Find scenes similar to ${scene.name}`} title="Find similar scenes across the library">${icon('similar', 16)}</button>
        ${favoriteButton(scene.name, favorite)}
      </div>
      <div class="actions">${this.actions(scene)}</div>
    </div>`
  }
  private collections(sections: ReturnType<typeof sceneGroups>, built?: ReadonlySet<string>) {
    return sections.map(({ name, items }) => {
      const ready = !built || built.has(name)
      return html`<div class="collection">
          <h3>${name}<small>${String(items.length).padStart(2, '0')}</small></h3>
          <div class="grid" data-later=${ready ? nothing : name} style="--count:${items.length}">
            ${guard([items, ready, this.index, this.endpoint, this.stars, this.ratings, this.seed], () => ready ? items.map((item) => this.card(item)) : nothing)}
          </div>
        </div>`
    })
  }
  private grid(sections: ReturnType<typeof sceneGroups>) {
    // The full list passes each collection's own array, so adding one leaves
    // the cards of the others alone.
    // Keep one unfiltered template while the other handles every search.
    // Detached thumbnails unsubscribe from the GPU queue during filtering.
    return cache(
      this.query || this.group !== all || this.tags.size || this.starred || this.rated || this.seed >= 0
        ? html`${guard([this.index, this.query, this.group, this.endpoint, this.tags, this.starred, this.rated, this.ratings, this.stars, this.seed], () => this.collections(sections))}`
        : html`${guard([this.index, this.endpoint, this.stars, this.ratings, this.built], () => this.collections(sceneGroups().filter(({ items }) => items.length), this.built))}`,
    )
  }
  private candidates() {
    if (!this.results || this.previousTags !== this.tags) {
      this.results = sceneFacets(this.tags)
      this.previousTags = this.tags
    }
    const match = sceneFilter(this.query)
    const seed = sceneCatalog()[this.seed]
    const buckets = seed
      ? [{ name: `Similar to ${seed.name}`, items: similarScenes(this.seed).map((r) => r.scene) }]
      : sceneGroups()
    const options = buckets
      .filter((g) => seed || this.group === all || this.group === g.name)
      .map(({ name, items }) => ({
        name,
        items: items.filter(
          (s) =>
            (!seed || this.group === all || s.group === this.group) &&
            (!this.starred || this.stars.has(s.name)) &&
            (!this.rated || this.ratings.has(s.name)) &&
            match(s),
        ),
      }))
    if (this.filters) {
      const { query, group, tags, stars, starred, rated, ratings, seed } = this
      const last = this.counts
      if (
        !last ||
        last.query !== query ||
        last.group !== group ||
        last.tags !== tags ||
        last.stars !== stars ||
        last.starred !== starred ||
        last.rated !== rated ||
        last.ratings !== ratings ||
        last.seed !== seed
      ) {
        this.counts = {
          query,
          group,
          tags,
          stars,
          starred,
          rated,
          ratings,
          seed,
          map: this.results.counts(options.flatMap((g) => g.items)),
        }
      }
    }
    const facets = this.results
    const groupsWithMatches = options
      .map((g) => (this.tags.size ? { name: g.name, items: g.items.filter(facets.matches) } : g))
      .filter((g) => g.items.length)
    if (this.rated && groupsWithMatches.length) {
      const stars = (s: Scene) => wholeStars(this.ratings.get(s.name))
      return [{ name: seed ? groupsWithMatches[0]!.name : 'Your ratings', items: groupsWithMatches.flatMap(g => g.items).sort((a, b) => stars(b) - stars(a)) }]
    }
    // A choice such as Mercury often yields just one match per group.
    // Keep these neighbors in one grid while browsing the extra filters.
    if (!seed && (this.tags.size || this.starred) && groupsWithMatches.length > 1) {
      const items = groupsWithMatches.flatMap(g => g.items)
      return [{ name: this.starred ? 'Favorites' : 'Matching scenes', items }]
    }
    return groupsWithMatches
  }
  /** Scenes that were taken out keep their stars in storage, but don't count. */
  private get ratedCount() {
    return sceneCatalog().filter(({ name }) => this.ratings.has(name)).length
  }
  private discovery(active: Set<string>) {
    const rated = this.ratedCount
    return html`<div class="discovery">
      <div class="tags quick-tags" role="group" aria-label="Quick tags">
        ${this.seed >= 0 ? html`<button class="tag back" @click=${this.back} title="Restore your previous filters and scroll position">${icon('left', 14)}Back</button>` : nothing}
        <button class="tag more" aria-expanded=${this.filters} aria-pressed=${this.filters || this.tags.size > 0}
          @click=${() => {
            this.filters = !this.filters
          }} title="Choose any in each group. Combine groups to narrow the results.">
          ${icon('sliders', 14)}Filters${this.tags.size ? ` · ${this.tags.size}` : nothing}
        </button>
        ${favoritesOnly(this.starred, this.stars.size, () => {
          this.starred = !this.starred
          this.filter(this.group, this.query)
        })}
        ${rated || this.rated ? ratedOnly(this.rated, rated, 'presets', () => {
          this.rated = !this.rated
          this.filter(this.group, this.query)
        }) : nothing}
        ${rated ? html`<ratings-export></ratings-export>` : nothing}
        ${
          this.tags.size
            ? sceneSections()
                .flatMap((r) => r.options.filter((o) => this.tags.has(o.key)))
                .map(
                  ({ name, key }) => html`
          <button class="tag chip" aria-label=${`Remove ${name} filter`} @click=${() => this.chooseTag(key)}>${name}${icon('close', 11)}</button>`,
                )
            : nothing
        }
        ${quickTags.map((label) => this.tagButton(label, active))}
      </div>
      ${
        this.filters
          ? html`<tag-filters .sections=${sceneSections()} .counts=${this.counts?.map} .selected=${this.tags}
        @toggle-tag=${(e: CustomEvent<string>) => this.chooseTag(e.detail)}
        @clear-tags=${() => {
          this.tags = new Set()
          this.filter(this.group, this.query)
        }}></tag-filters>`
          : nothing
      }
    </div>`
  }
  protected override render() {
    const active = searchTags(this.query)
    const sections = this.candidates()
    const count = sections.reduce((n, g) => n + g.items.length, 0)
    this.single = count === 1 ? sections[0]?.items[0]?.index ?? -1 : -1
    const scene =
      sceneCatalog()[this.inspected] ??
      sections.flatMap((g) => g.items).find((item) => item.index === this.index) ??
      sections[0]?.items[0]
    this.shown = scene?.index ?? -1
    const dismiss = () => emit(this, 'dismiss', null)
    return html`<div class="backdrop" @click=${dismiss}></div>
      <section class="glass" aria-label="Scene library">
        <header>
          <div class="heading">
            <h2>
              ${icon('gallery', 21)}${typeof this.endpoint === 'number' ? 'Choose scene for cue ' + this.endpoint
                : this.endpoint ? 'Choose scene ' + this.endpoint : 'Scene library'}
            </h2>
            <span role="status">${count} ${count === 1 ? 'preset' : 'presets'}</span>
            ${community && !this.endpoint ? html`<button class="community" @click=${() => emit(this, 'browse-community', null)}>Community</button>` : nothing}
            ${this.preview ? html`<button class="rolling" aria-pressed=${this.rolling} title="Animate visible cards one at a time. Hover takes priority. Flashing scenes are skipped." @click=${() => (this.rolling = !this.rolling)}>${icon('play', 13)}Live tiles</button>` : nothing}
          </div>
          <div class="tools">
            <label class="search"
              >${icon('search', 17)}<input
                type="search"
                aria-label="Search presets"
                aria-description="Combine names, effects and #tags. Press Down to browse or Enter to load the first match."
                placeholder="Names or #tags"
                .value=${this.query}
                @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
                  if (e.key === 'Enter' && !e.isComposing) {
                    // Selection restores focus to the launcher, which would also receive Enter.
                    e.preventDefault()
                    this.firstCard()?.click()
                  }
                  if (e.key === 'ArrowDown') {
                    e.preventDefault()
                    this.firstCard()?.focus()
                  }
                })}
                @input=${(e: Event) => this.filter(this.group, (e.target as HTMLInputElement).value)}
            /></label>
            <label class="filter"
              ><select
                aria-label="Preset category"
                @change=${(e: Event) => this.filter((e.target as HTMLSelectElement).value, this.query)}
              >
                ${[all, ...sceneGroups().map((g) => g.name)].map((name) => html`<option .selected=${this.group === name}>${name}</option>`)}</select
              >${icon('down', 15)}</label
            >
          </div>
          <button class="close square" aria-label="Close scene library" @click=${dismiss}>
            ${icon('close', 18)}
          </button>
        </header>
        ${this.discovery(active)}
        <div
          class="body"
          @click=${this.activate}
          @pointerdown=${this.startHold}
          @pointermove=${this.moveHold}
          @pointercancel=${this.cancelHold}
          @pointerout=${this.cancelHold}
          @pointerup=${this.cancelHold}
          @contextmenu=${this.showTiming}
          @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
            this.rateKey(e)
            this.showTiming(e)
          })}
        >
          <article
            @scroll=${this.scrolled}
            @pointerenter=${this.inspectCard}
            @pointerleave=${this.inspectCard}
            @focus=${this.inspectCard}
            @blur=${this.inspectCard}
          >
            ${this.grid(sections)}
            ${
              !count
                ? html`<div class="empty">
                    <h4>${this.starred && !this.stars.size ? 'No favorites yet' : this.rated && !this.ratedCount ? 'No ratings yet' : 'No matching presets'}</h4>
                    <p>${this.starred && !this.stars.size ? 'Use the star on a scene to save it on this device.' : this.rated && !this.ratedCount ? 'Give a preset stars and it is listed here.' : 'Remove a tag or try a different category.'}</p>
                    <button class="reset" @click=${this.reset}>Show all scenes</button>
                  </div>`
                : nothing
            }
          </article>
          ${
            scene
              ? html`<aside aria-label="Scene details" @pointerenter=${this.enterDetails} @pointerleave=${this.leaveDetails}>
                  <div class="status">
                    ${scene.group}
                    <span>${String(scene.index + 1).padStart(2, '0')} / ${sceneCatalog().length}</span>
                  </div>
                  <div class="frame">
                    <scene-thumb priority class="picture" .index=${scene.index}></scene-thumb>
                    <canvas width="384" height="216" aria-label="Live preset preview"></canvas
                    ><span class="live">LIVE</span>
                  </div>
                  <div class="detail-name">
                    <h4>${scene.name}</h4>
                    <library-link .item=${scene.index}></library-link>
                  </div>
                  <div class="ratings" role="group" aria-label="Your ratings" @pointerdown=${this.holdShown} @focusin=${this.holdShown}>
                    <rating-rows .store=${sceneRatings} .of=${scene.name}></rating-rows>
                  </div>
                  <p class="scene-comment">${this.comment(scene.name)}</p>
                  <div class="tags scene-tags" role="group" aria-label="Scene tags">
                    ${scene.tags.map((label) => this.tagButton(label, active))}
                  </div>
                  <dl>
                    <div>
                      <dt>Liquid</dt>
                      <dd>${scene.liquid}</dd>
                    </div>
                    <div>
                      <dt>Flow</dt>
                      <dd>${scene.flow} m³/s</dd>
                    </div>
                    <div>
                      <dt>Gravity</dt>
                      <dd>${scene.gravity} m/s²</dd>
                    </div>
                  </dl>
                  <footer data-scene=${scene.index}>
                    ${this.actions(scene, true)}
                    ${
                      this.endpoint
                        ? nothing
                        : scene.index === this.index
                          ? html`<span class="active">${icon('check', 16)}Current scene</span>`
                          : html`<button class="load">Load scene ${icon('right', 16)}</button>`
                    }
                  </footer>
                </aside>`
              : nothing
          }
        </div>
      </section>
      <quick-morph></quick-morph>`
  }
}
customElements.define('preset-browser', PresetBrowser)
