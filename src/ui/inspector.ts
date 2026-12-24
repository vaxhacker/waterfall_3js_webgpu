import { unassignedMacro } from '../sim/macros'
import { missingInsert, searchRows } from './setting-availability'
import { WindowMotion } from './window-motion'
import './control-path'
import './scene-recipe'
import { stationRoof } from '../sim/station'
import inspectorStyles from './styles/inspector.css'
import './color'
import './sidechain'
import { html, nothing, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { repeat } from 'lit/directives/repeat.js'
import { findsAudioInput, indexNextSetting, searchSettings, settingLabel } from './catalog'
import { inSpareMoments } from './spare-moments'
import { inspectorGroup, inspectorPath } from './paths'
import { overtaken } from './jump-line'
import { revealSetting } from './reveal'
import { PinController } from './pins'
import { sectionHint } from './parameter-help'
import { SimulationPanel } from './simulation-folders'
import { emit, type Field } from './fields'
import { icon } from './icons'
import { action } from './shared'
import { simulationEntry, takenOver } from './simulation-entry'

const tabs = ['Quick', 'Fluid', 'World', 'Motion', 'Sound', 'Render'] as const
const tabHelp = {
  Quick: 'Edit this scene’s non-default settings and mapped controls in one list.',
  Fluid: 'Shape the falls, adjust the current and ripples, or trace the flow with dye. Set up pouring and skipping stones here.',
  World: 'Set the landscape, sky, plants, animals and lights. Find Wet patterns and branching vines here.',
  Motion: 'Set the simulation rate, air currents, foliage motion and wave patterns.',
  Sound: 'Use audio or water to move sliders. Open Mixer to hear and adjust the instruments, EQ and reverb.',
  Render: 'Adjust print effects, lens flare and quality.',
}
const pageSize = 20
export class FlowInspector extends SimulationPanel {
  static override properties = {
    scene: {},
    query: { state: true },
    limit: { state: true },
    favorites: { state: true },
    tab: { state: true },
    expanded: { state: true },
    folded: {type:Boolean,reflect:true},
  }
  declare scene?: string
  declare query: string
  declare favorites: boolean
  declare limit: number
  declare pins: Field[]
  declare tab: (typeof tabs)[number]
  declare folded:boolean
  declare expanded: string
  private results: Field[] = []
  private searchMatches: Field[] = []
  private visiblePins: Field[] = []
  private scrollTopAtHide = 0

  rememberScroll() {
    this.scrollTopAtHide = this.renderRoot.querySelector('article')?.scrollTop ?? 0
  }
  override connectedCallback() {
    super.connectedCallback()
    if (!this.scrollTopAtHide) return
    void this.updateComplete.then(() => {
      if (!this.isConnected) return
      this.renderRoot.querySelector('article')?.scrollTo(0, this.scrollTopAtHide)
      this.scrollTopAtHide = 0
    })
  }

  constructor() {
    super()
    this.tab = 'Quick'
    new PinController(this)
    this.query = ''
    this.favorites = false
    this.limit = pageSize
    this.expanded = ''
  }
  static override styles = [...super.styles, WindowMotion.styles, inspectorStyles]
  readonly motion = new WindowMotion(this)
  private search(text = '') {
    this.query = text
    this.limit = pageSize
    const results = this.renderRoot.querySelector('article')
    results?.scrollTo(0, 0)
    // In a short landscape window the whole panel scrolls. Make room for
    // the first result without moving the search box out of view.
    const panel = results?.parentElement
    if (panel && panel.scrollHeight > panel.clientHeight) {
      if (!text) panel.scrollTop = 0
      else void this.updateComplete.then(() => {
        if (this.query) panel.scrollTop = panel.querySelector('header')?.offsetHeight ?? 0
      })
    }
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    // Quick displays authored values. A folded window only needs its
    // title, and unfolding schedules its own render with the latest frame.
    if (this.base && changed.size === 1 && changed.has('settings'))
      return !this.folded && (this.tab !== 'Quick' || !!this.query.trim() || this.favorites)
    return true
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    const previous = changed.get('base') ?? (this.base ? undefined : changed.get('settings'))
    const scene = this.base ?? this.settings
    // The floating rack can rename a slider while this panel is searching.
    if (previous || changed.has('pins') || !this.hasUpdated)
      this.visiblePins = this.pins.filter((key) => !unassignedMacro(scene, key))
    if (this.query && (changed.has('query') || changed.has('scene') || previous)) {
      if (changed.has('query') || changed.has('scene') || !previous || previous.macroMap !== scene.macroMap ||
        !scene.macroMap.length || stationRoof(previous) !== stationRoof(scene))
        this.searchMatches = searchSettings(this.query, scene)
      this.results = searchRows(scene, this.searchMatches)
    }
  }
  private clearSearch() {
    this.search()
    this.renderRoot.querySelector('input')?.focus()
  }
  /** Show a setting. If another one hides it, show that one, and return what
   * to say about it. */
  async openSection(event: CustomEvent<Field>): Promise<string | undefined> {
    const requested = event.detail
    // The control that brings this one back is in an app.
    if (takenOver(requested, this.base ?? this.settings)) return void emit(this, 'open-apps', requested)
    const { focus: field, hint } = simulationEntry(requested, this.base ?? this.settings)
    const { riverEnabled, riverLinked } = this.base ?? this.settings
    const path = inspectorPath(field, riverEnabled && riverLinked)
    const group = inspectorGroup(path)
    // A path such as “World › Vortex” names a control that sits loose in its tab.
    const tab = group?.tab ?? tabs.find(name => name === path.split(' › ')[0])
    this.folded = this.favorites = false
    if (tab) {
      this.search()
      this.tab = tab
      this.expanded = group?.group ?? ''
      await this.updateComplete
      if (await revealSetting(this, field)) return hint
    }
    if (overtaken(this)) return
    // A conditional group can omit a slider in the current material.
    // Search exposes that control without enabling any scene effects.
    this.search(settingLabel(field))
    await this.updateComplete
    if (await revealSetting(this, field)) return hint
    if (overtaken(this)) return
    this.renderRoot.querySelector('input')?.focus()
    return `${settingLabel(requested)} has no control on show in this scene right now.`
  }
  private renderResults() {
    const searching = !!this.query.trim()
    const fields = searching ? this.results : this.visiblePins
    const count = fields.length
    const visible = searching ? fields.slice(0, this.limit) : fields
    const input = searching && findsAudioInput(this.query)
    return html`${input ? this.audioInput() : nothing}
      <small role="status">
        ${
          searching
            ? count
              ? count + (count === 1 ? ' setting' : ' settings')
              : input
                ? 'Choose a source in Input.'
                : 'No settings found. Try “flow” or “light”.'
            : count
              ? 'Favorites'
              : 'Pin a setting in any tab to keep it here.'
        }
      </small>
      ${repeat(
        visible,
        (key) => key,
        (key) => {
          const preview = !!missingInsert(this.base ?? this.settings, key)
          return html`<control-path .scene=${this.base ?? this.settings} .field=${key} .path=${inspectorPath(key, this.settings.riverLinked)} .preview=${preview}
            @open-section=${this.openSection}>${!preview ? this.control(key)
              : this.pins.includes(key) ? html`<small>${settingLabel(key)} ${this.pin(key, settingLabel(key))}</small>` : nothing}</control-path>`
        },
      )}
      ${
        visible.length < count
          ? html`<button class="replay" @click=${() => (this.limit += pageSize)}>Show more settings</button>`
          : nothing
      }`
  }
  // Avoid creating every collapsed slider and pin on each live settings update.
  private group(label: string, fields: () => unknown) {
    const open = this.expanded === label
    return html`<button
        data-group=${label}
        aria-description=${sectionHint(label, 'group') ?? nothing}
        class="advanced ${open ? 'open' : ''}"
        aria-expanded=${open}
        @click=${(e: Event) => {
          const button = e.currentTarget as HTMLElement
          this.expanded = open ? '' : label
          if (!open) void this.updateComplete.then(() => button.scrollIntoView({ block: 'start' }))
        }}
      >
        ${label} ${icon(open ? 'up' : 'down', 16)}</button
      >${open ? fields() : ''}`
  }
  private renderTab() {
    if (this.query.trim() || this.favorites) return this.renderResults()
    if (this.tab === 'Quick')
      return html`<scene-recipe .scene=${this.scene} .settings=${this.base ?? this.settings} .pins=${this.pins}></scene-recipe>`
    // Without the key, Lit would hand one tab's open folder to the next.
    return keyed(this.tab, SimulationPanel.folders[this.tab].map(({ title, body }) =>
      title ? this.group(title, () => body(this)) : body(this)))
  }
  protected override render() {
    return html`<section class="glass">
      <header @dblclick=${this.motion.toggle}>
        <h2>${this.motion.handle('Simulation', html`<slot name="heading">Simulation</slot>`)}</h2>
        ${this.motion.foldControl('Simulation')}
        <span class="muted">${action('close', 'Close Simulation', () => emit(this, 'minimize', null), 18)}</span>
      </header>
      <div class="tools">
        <div class="search">
          ${icon('search', 15)}
          <input
            type="search"
            aria-label="Search settings"
            placeholder="Search settings"
            aria-description="Search by name, section or option across Simulation, Apps, Macros, Mixer and Input. Follow a path marked ↗ to jump there. Escape clears search."
            .value=${this.query}
            @focus=${() => inSpareMoments(indexNextSetting)}
            @input=${(e: Event) => this.search((e.target as HTMLInputElement).value)}
            @keydown=${(e: KeyboardEvent) => {
              if (e.key === 'Escape' && this.query) {
                e.preventDefault()
                this.clearSearch()
              }
            }}
          />
          ${this.query ? action('close', 'Clear search', () => this.clearSearch(), 15) : nothing}
        </div>
        <button
          class="favorites"
          aria-label="Favorites"
          aria-pressed=${this.favorites && !this.query.trim()}
          aria-description="Open your pinned controls. Use the pin beside any setting to add it here."
          @click=${() => {
            this.favorites = !!this.query.trim() || !this.favorites
            this.search()
          }}
        >
          ${icon('pin', 15)} Favorites ${this.visiblePins.length ? html`<span>${this.visiblePins.length}</span>` : nothing}
        </button>
      </div>
      <nav aria-label="Simulation settings">
        ${tabs.map(
          (tab) =>
            html`<button
              aria-description=${tabHelp[tab]}
              aria-pressed=${tab === this.tab && !this.query.trim() && !this.favorites}
              @click=${() => {
                if (tab === this.tab && !this.favorites && !this.query) return
                this.tab = tab
                this.favorites = false
                this.search()
              }}
            >
              ${tab}
            </button>`,
        )}
      </nav>
      <article>${this.renderTab()}</article>
    </section>`
  }
}
customElements.define('flow-inspector', FlowInspector)
