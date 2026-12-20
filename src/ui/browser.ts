import './link-button'
import library from './styles/library.css'
import cards from './styles/cards.css'
import previewStyles from './styles/preview.css'
import libraryLayout from './styles/library-layout.css'
import { foundation } from './foundation'
import { LiveTiles } from './live-tiles'
import type { QuickMorph } from './quick-morph'
import './quick-morph'
import type { SlideOptions } from '../sim/slides'
import type { Side } from '../sim/crossfader'
import { html, LitElement, nothing } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { cache } from 'lit/directives/cache.js'
import { note } from '../sim/gallery'
import {
  sceneCatalog as scenes,
  sceneFilter,
  searchTags,
  tagKey,
  toggleTag,
  type Scene,
} from '../sim/scene-search'
import './thumbnail'
import { emit } from './fields'
import { icon } from './icons'

const all = 'All scenes'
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
const groups = [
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
    ...scenes.map((scene) => scene.group),
  ]),
].map((name) => ({
  name,
  items: scenes.filter((scene) => scene.group === name),
}))
export type Preview = (
  canvas: HTMLCanvasElement,
  index: number,
  slides?: () => SlideOptions,
  targetIndex?: number,
) => () => void

export class PresetBrowser extends LitElement {
  static override properties = {
    preview: { attribute: false },
    options: { attribute: false },
    index: { type: Number },
    endpoint: {},
    group: { state: true },
    query: { state: true },
    inspected: { state: true },
    rolling: { state: true },
  }
  declare index: number
  declare endpoint?: Side
  declare group: string
  declare query: string
  declare inspected: number
  declare rolling: boolean
  private tiles: LiveTiles | undefined
  declare preview?: Preview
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
  }
  static override styles = [...foundation, library, cards, previewStyles, libraryLayout]
  override connectedCallback() {
    super.connectedCallback()
    this.wide.addEventListener('change', this.release)
  }
  override disconnectedCallback() {
    this.cancelHold()
    this.tiles?.destroy()
    this.tiles = undefined
    this.wide.removeEventListener('change', this.release)
    this.release()
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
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
    if (changes.has('rolling') || changes.has('preview')) {
      this.tiles?.destroy()
      this.tiles = undefined
      if (this.rolling && this.preview) {
        this.release()
        this.tiles = new LiveTiles(this.renderRoot.querySelector('article')!, this.preview)
        this.tiles.start()
      }
    } else if (changes.has('query') || changes.has('group')) this.tiles?.start()
    if (
      !this.rolling &&
      changes.has('preview') &&
      this.preview &&
      (this.inspected >= 0 || (this.group === all && !this.query)) &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      this.cue(this.inspected < 0 ? this.index : this.inspected, true)
  }
  private release = () => {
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
    this.tiles?.pause()
    this.inspected = i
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
  private tagButton(label: string, active: Set<string>) {
    const key = tagKey(label)
    return html`<button
      class="tag"
      aria-label=${`Filter by ${label}`}
      aria-pressed=${active.has(key)}
      @click=${() => this.filter(this.group, toggleTag(this.query, label))}
    >
      ${key}
    </button>`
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
  // Capture the non-bubbling entry and focus events once for the whole
  // article. Moving between children of one card leaves its preview alone.
  private readonly inspectCard = {
    capture: true,
    handleEvent: ({ target, type }: Event) => {
      if (!(target instanceof HTMLButtonElement) || !target.classList.contains('card')) return
      if (type === 'pointerleave' || type === 'blur') this.release()
      else this.cue(Number(target.parentElement?.dataset.scene))
    },
  }
  private activate(e: MouseEvent) {
    const button = (e.target as Element).closest('button')
    const item = button?.closest<HTMLElement>('[data-scene]')
    if (!button || !item) return
    const i = Number(item.dataset.scene)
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
    if (this.endpoint)
      return html`<button class="load" aria-label=${`Use ${scene.name} as scene ${this.endpoint}`}>
        Use as ${this.endpoint}
      </button>`
    return html`
      ${detail
        ? nothing
        : html`<button aria-label=${`Load ${scene.name}`} title="Switch to this scene immediately">
            Load
          </button>`}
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
  private card(scene: Scene) {
    const i = scene.index
    return html`<div class="tile" data-scene=${i}>
      <button
        class="card"
        data-tip=${this.endpoint ? `Use this preset as scene ${this.endpoint}.` : nothing}
        aria-pressed=${i === this.index}
      >
        <scene-thumb class="picture" .index=${i} data-preview=${scene.lightning ? nothing : i}></scene-thumb>
        ${i === this.index ? html`<span class="mark">${icon('check', 15)}</span>` : nothing}
        ${scene.lightning ? html`<span class="warning">Flashes</span>` : nothing}
        <span class="caption"><strong>${scene.name}</strong><small>${scene.description}</small></span>
      </button>
      <div class="actions">${this.actions(scene)}</div>
    </div>`
  }
  private collections(sections: typeof groups) {
    return sections.map(
      ({ name, items }) =>
        html`<div class="collection">
          <h3>${name}<small>${String(items.length).padStart(2, '0')}</small></h3>
          <div class="grid" style="--count:${items.length}">
            ${items.map((item) => this.card(item))}
          </div>
        </div>`,
    )
  }
  private grid(sections: typeof groups) {
    // Keep one unfiltered template while the other handles every search.
    // Detached thumbnails unsubscribe from the GPU queue during filtering.
    return cache(
      this.query || this.group !== all
        ? html`${guard([this.index, this.query, this.group, this.endpoint], () => this.collections(sections))}`
        : html`${guard([this.index, this.endpoint], () => this.collections(sections))}`,
    )
  }
  protected override render() {
    const matches = sceneFilter(this.query)
    const active = searchTags(this.query)
    const sections = groups
      .filter((group) => this.group === all || this.group === group.name)
      .map(({ name, items }) => ({
        name,
        items: items.filter(matches),
      }))
      .filter((group) => group.items.length)
    const count = sections.reduce((n, g) => n + g.items.length, 0)
    const scene =
      scenes[this.inspected] ??
      sections.flatMap((g) => g.items).find((item) => item.index === this.index) ??
      sections[0]?.items[0]
    const dismiss = () => emit(this, 'dismiss', null)
    return html`<div class="backdrop" @click=${dismiss}></div>
      <section class="glass" aria-label="Scene library">
        <header>
          <div class="heading">
            <h2>
              ${icon('gallery', 21)}${this.endpoint ? 'Choose scene ' + this.endpoint : 'Scene library'}
            </h2>
            <span role="status">${count} ${count === 1 ? 'preset' : 'presets'}</span>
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
                @keydown=${(e: KeyboardEvent) => {
                  const first = this.renderRoot.querySelector<HTMLButtonElement>('.card')
                  if (e.key === 'Enter' && !e.isComposing) {
                    // Selection restores focus to the launcher, which would also receive Enter.
                    e.preventDefault()
                    first?.click()
                  }
                  if (e.key === 'ArrowDown' && first) {
                    e.preventDefault()
                    first.focus()
                  }
                }}
                @input=${(e: Event) => this.filter(this.group, (e.target as HTMLInputElement).value)}
            /></label>
            <label class="filter"
              ><select
                aria-label="Preset category"
                @change=${(e: Event) => this.filter((e.target as HTMLSelectElement).value, this.query)}
              >
                ${[all, ...groups.map((g) => g.name)].map((name) => html`<option ?selected=${this.group === name}>${name}</option>`)}</select
              >${icon('down', 15)}</label
            >
          </div>
          <button class="close square" aria-label="Close scene library" @click=${dismiss}>
            ${icon('close', 18)}
          </button>
        </header>
        <div class="tags quick-tags" role="group" aria-label="Quick tags">
          ${quickTags.map((label) => this.tagButton(label, active))}
        </div>
        <div
          class="body"
          @click=${this.activate}
          @pointerdown=${this.startHold}
          @pointermove=${this.moveHold}
          @pointercancel=${this.cancelHold}
          @pointerout=${this.cancelHold}
          @pointerup=${this.cancelHold}
          @contextmenu=${this.showTiming}
          @keydown=${this.showTiming}
        >
          <article
            @pointerenter=${this.inspectCard}
            @pointerleave=${this.inspectCard}
            @focus=${this.inspectCard}
            @blur=${this.inspectCard}
          >
            ${this.grid(sections)}
            ${
              !count
                ? html`<div class="empty">
                    <h4>No matching presets</h4>
                    <p>Remove a tag or try a different category.</p>
                    <button class="reset" @click=${() => this.filter(all, '')}>Show all scenes</button>
                  </div>`
                : nothing
            }
          </article>
          ${
            scene
              ? html`<aside aria-label="Scene details">
                  <div class="status">
                    ${scene.group}
                    <span>${String(scene.index + 1).padStart(2, '0')} / ${scenes.length}</span>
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
                  <p>${note(scene.name)}</p>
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
