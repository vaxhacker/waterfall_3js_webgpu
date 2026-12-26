import { html, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import type { VideoFeed } from '../../../renderer/windows/video-monitor'
import {
  currentSaver, hasSaver, saverEdited, saverFamilies, saverKeys, saverLevels, saverPower, saverPrograms, saverResets,
  type SaverDial, type SaverProgram,
} from '../../../simulation/picture/saver/saver-programs'
import { controls, type Settings } from '../../../simulation/settings/settings'
import { InstrumentPanel } from '../../instruments/instrument-panel'
import { displayValue } from '../../settings/parameter-help'
import { matchesRecipe } from '../../settings/preset-picker'
import { paintSaverLogo, saverIcon } from './saver-art'
import { saverLayers as layers } from './saver-layers'
import styles from './saver-studio.css'

type Layer = typeof layers[number]
const groupOf = (key: SaverDial) => layers.find(group => group.fields.some(field => field === key)) ?? layers[0]
const scope = 'Replaces all screensaver layers and turns power on. Keeps the scene, sound and mappings.'
const listHelp = `Choose a program with a click, tap or the arrow keys. ${scope}`
const filterHelp = 'Filter the list by collection. The current screensaver keeps playing.'
const layerHelp = 'Jump to any group of controls without changing your picture. Raise its level to add a layer.'
const monitorHelp = 'The current camera image, including screensavers and other video effects.'
const resetTips = {
  classic: 'Reset the tesseract, monitors, glass bubbles, plasma and After hours dimming. Keep the other layers.',
  desktop: 'Reset the toasters, lights, tunnel, ribbons, aquarium and shared settings. Keep the classic layers.',
}

function advice(group: Layer, s: Settings) {
  if (s.saverBypass) return 'Power is off. Turn it on to see your edits.'
  switch (group.fields[0]) {
    case 'toasters': return s.toasters ? 'Cruise speed sets flight. Wing beat moves the wings.'
      : s.toastSlices ? 'Add Flying toasters for wings and popping toast.' : 'Raise either count to start a flight.'
    case 'saverStars': return s.saverRose ? 'Petal count sets the shape of the vector rose.'
      : 'Raise Vector rose to use Petal count.'
    case 'saverDim': return 'The clock leaves the toasters on their own flight speed.'
    case 'aquarium': return s.aquarium ? 'Look down at the pool. Raise Clarity to see deeper.'
      : 'Raise Desktop aquarium to release the fish.'
    case 'soap': return s.soap ? 'Negative rise sends bubbles down.' : 'Raise Glass bubbles to see the film.'
    case 'interference': return s.interference ? 'Set Palette cycling to zero for smooth color.'
      : 'Raise Plasma field to see the interference.'
    case 'lattice': return s.lattice ? 'Negative twist winds the tube the other way.'
      : 'Raise Vector tunnel to draw the rings.'
    case 'ribbons': return s.ribbons ? 'Echo spacing stretches the trailing lines.'
      : 'Raise Ribbon echoes to draw the traces.'
    case 'hypercube': return !s.hypercube ? 'Raise Tesseract to project the cube.'
      : s.crtCount && s.crtFeed === 100 ? 'Lower Route to screens to project over the pool.'
      : 'Reverse either rotation with a negative rate.'
    case 'crtCount': return s.crtCount ? 'Use Oscilloscope or Tesseract for the signal.'
      : 'Raise CRT monitors to build a bank.'
    case 'crtScope': return !s.crtCount ? 'Add CRT monitors first.' : !s.crtPower ? 'Raise Phosphor gain first.'
      : s.crtScope ? 'Set the sweep speed ratio of the two traces.' : 'Raise Oscilloscope mix to see the traces.'
    case 'crtFeed': return !s.crtCount ? 'Add CRT monitors first.' : !s.crtPower ? 'Raise Phosphor gain to light the tubes.'
      : 'Route to screens moves the tesseract into the tubes.'
  }
}

export class SaverStudio extends InstrumentPanel {
  static override properties = {
    watchVideo: { attribute: false }, live: { attribute: false },
    family: { state: true }, layer: { state: true },
  }
  static override styles = [...super.styles, styles]
  declare watchVideo?: VideoFeed
  declare live?: Settings
  private feed?: VideoFeed
  private release?: () => void
  declare private family: string
  private items = saverPrograms
  declare private layer: Layer
  private chosen: SaverProgram | undefined
  private typedPrefix = ''
  private typed = 0
  private list!: HTMLElement
  private editor!: HTMLElement

  constructor() {
    super()
    this.compactSliders = true
    this.family = ''
    this.layer = layers[0]
  }

  override connectedCallback() {
    super.connectedCallback()
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.release?.()
    delete this.release
    delete this.feed
    super.disconnectedCallback()
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    if (this.feed !== this.watchVideo || changed.size !== 1 || !changed.has('live')) return true
    const before = changed.get('live') ?? this.settings
    const after = this.live ?? this.settings
    return saverKeys.some(key => before[key] !== after[key])
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('settings')) this.chosen = currentSaver(this.settings)
  }
  protected override firstUpdated() {
    const logo = this.renderRoot.querySelector<HTMLCanvasElement>('.logo')
    const list = this.renderRoot.querySelector<HTMLElement>('[role=listbox]')
    const editor = this.renderRoot.querySelector<HTMLElement>('.editor')
    if (!list || !editor) return
    if (logo) paintSaverLogo(logo)
    this.list = list
    this.editor = editor
    const first = saverLevels.find(key => this.settings[key] > 0)
    const lead = this.chosen?.layer ?? first
    // Let the child sliders finish their first layout before positioning.
    void this.updateComplete.then(() => {
      if (!this.isConnected) return
      if (lead) this.jump(groupOf(lead), lead)
      if (this.chosen) this.showOption(this.chosen)
    })
  }
  protected override updated() {
    if (!this.isConnected || this.feed === this.watchVideo) return
    this.release?.()
    delete this.feed
    delete this.release
    const canvas = this.renderRoot.querySelector<HTMLCanvasElement>('.video')
    if (canvas && this.watchVideo) {
      this.feed = this.watchVideo
      this.release = this.feed(canvas)
    }
  }

  private showOption(item: SaverProgram) {
    const row = this.list.children[this.items.indexOf(item)] as HTMLElement | undefined
    if (!row) return
    const top = row.offsetTop
    if (top < this.list.scrollTop) this.list.scrollTop = top
    else if (top + row.offsetHeight > this.list.scrollTop + this.list.clientHeight)
      this.list.scrollTop = top + row.offsetHeight - this.list.clientHeight
  }
  private filter(e: Event) {
    this.family = (e.currentTarget as HTMLSelectElement).value
    this.items = saverPrograms.filter(item => !this.family || item.family === this.family)
    this.list.scrollTop = 0
    this.typedPrefix = ''
    void this.updateComplete.then(() => { if (this.chosen) this.showOption(this.chosen) })
  }
  private activate(item: SaverProgram) {
    this.list.focus({ preventScroll: true })
    this.showOption(item)
    if (this.chosen === item && !this.settings.saverBypass) return
    this.jump(groupOf(item.layer), item.layer)
    this.tune({ ...item.patch })
  }
  private key(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const index = this.chosen ? this.items.indexOf(this.chosen) : -1
    const rows = Math.max(1, Math.floor(this.list.clientHeight / (this.list.firstElementChild?.clientHeight || 1)) - 1)
    let next = index
    switch (e.key) {
      case 'Home': next = 0; break
      case 'End': next = this.items.length - 1; break
      case 'ArrowRight': case 'ArrowDown': next++; break
      case 'ArrowLeft': case 'ArrowUp': next--; break
      case 'PageDown': next += rows; break
      case 'PageUp': next -= rows; break
      case 'Enter': case ' ': break
      default: {
        if (e.key.length !== 1) return
        // An unmatched letter still belongs to this list. The host uses
        // single-letter shortcuts for camera, capture and scene actions.
        e.stopPropagation()
        const char = e.key.toLowerCase()
        this.typedPrefix = e.timeStamp - this.typed < 700 ? this.typedPrefix + char : char
        this.typed = e.timeStamp
        const find = () => this.items.findIndex(item => item.name.toLowerCase().startsWith(this.typedPrefix))
        next = find()
        if (next < 0) {
          this.typedPrefix = char
          next = find()
        }
        if (next < 0) return
      }
    }
    e.preventDefault()
    e.stopPropagation()
    const item = this.items[Math.max(0, Math.min(this.items.length - 1, next))]
    if (item) this.activate(item)
  }

  private jump(group: Layer, lead?: SaverDial) {
    const section = this.editor.children[layers.indexOf(group)] as HTMLElement
    const row = lead && section.querySelectorAll<HTMLElement>('.field')[(group.fields as readonly SaverDial[]).indexOf(lead)]
    // On phones a program can lead with the fourth control in its group.
    const reveal = row ? row.offsetTop + row.clientHeight + 5 - this.editor.clientHeight : 0
    this.editor.scrollTop = Math.max(section.offsetTop, reveal)
    this.layer = group
  }
  private followScroll() {
    const sections = Array.from(this.editor.children) as HTMLElement[]
    const top = this.editor.scrollTop
    const field = this.editor.querySelector<HTMLElement>('.field:focus-within')
    // A jump from search centers the field, which may leave the end of
    // the preceding group at the top. Follow the visible focus first.
    const current = field && field.offsetTop + field.clientHeight > top && field.offsetTop < top + this.editor.clientHeight
      ? sections.findIndex(section => section.contains(field))
      : sections.findLastIndex(node => node.offsetTop <= top + 2)
    const group = layers[current]
    if (group) this.layer = group
  }

  private power(on: boolean, loaded: boolean) {
    const help = on ? 'Hide all screensaver layers. Keep your settings to restore them with On.'
      : loaded ? 'Show your screensaver layers with the stored settings.'
      : 'Start a flight of winged toasters. Keep the current scene, camera and sound.'
    return html`<div class="power">
      <button type="button" role="switch" aria-label="Screensaver power" aria-checked=${on}
        data-setting="saverBypass" aria-description=${help} data-tip=${help}
        @click=${() => {
          if (!loaded) this.jump(layers[0])
          this.tune(saverPower(this.settings, this.live))
        }}>
        <span class="track" aria-hidden="true"></span><span>On</span><span>Off</span>
      </button>
      ${this.pin('saverBypass', 'Bypass Screensavers')}
    </div>`
  }

  private programs() {
    const index = this.chosen ? this.items.indexOf(this.chosen) : -1
    return html`<section class="programs pane" aria-label="Screensaver programs">
      <div class="select">
        <select aria-label="Program collection" aria-description=${filterHelp} @change=${this.filter}>
          <option value="">All programs (${saverPrograms.length})</option>
          ${saverFamilies.map(family => html`<option>${family}</option>`)}
        </select>
      </div>
      <div class="list" role="listbox" tabindex="0" aria-label="Screensaver program"
        aria-description=${listHelp} aria-activedescendant=${index >= 0 ? `p${index}` : nothing}
        @keydown=${this.key}>
        ${repeat(this.items, item => item.name, (item, i) => html`
          <div role="option" aria-label=${item.name} id=${`p${i}`}
            aria-selected=${item === this.chosen} data-tip=${`${item.description} ${scope}`}
            @click=${() => this.activate(item)}>${saverIcon(item.layer)}${item.name}</div>
        `)}
      </div>
      <p>Choosing a program replaces all layers and turns power on.</p>
    </section>`
  }

  private field(key: SaverDial) {
    const value = this.live?.[key] ?? this.settings[key]
    const mapped = this.settings.routes[key] || value !== this.settings[key]
    const [label, , , step] = controls[key]
    const digits = String(step).split('.')[1]?.length ?? 0
    return html`<div class="field" ?data-live=${!!mapped}>
      ${guard([this.settings, this.pins], () => this.slider(key))}
      ${mapped ? html`<output aria-live="off" aria-label=${`Live ${label}`}
        data-tip="Current value after modulation. Edit the number above to set the starting value.">→ ${displayValue(key, Number(value.toFixed(digits)))}</output>` : nothing}
    </div>`
  }
  private layers(s: Settings) {
    return html`<section class="controls pane" aria-label="Screensaver layers">
      <div class="bar">
        <label for="layer">Edit layer</label>
        <div class="select">
          <select id="layer" aria-description=${layerHelp} @change=${(e: Event) =>
            this.jump(layers[(e.target as HTMLSelectElement).selectedIndex] ?? layers[0])}
            @keydown=${(e: KeyboardEvent) => {
              if (e.key !== 'Tab' || e.shiftKey) return
              // Move into the chosen controls, including groups below the fold.
              const section = this.editor.children[layers.indexOf(this.layer)]
              const input = section?.querySelector('flow-slider')?.shadowRoot?.querySelector('input')
              if (!input) return
              input.focus()
              e.preventDefault()
            }}>
            ${layers.map(layer => html`<option .selected=${layer === this.layer}>${layer.name}</option>`)}
          </select>
        </div>
        <span>Raise levels to blend</span>
      </div>
      <div class="editor" @focusin=${this.followScroll} @scroll=${this.followScroll}>
        ${repeat(layers, group => group.name, group => html`<section aria-label=${group.name}>
          <div class="guide"><strong>${group.name}</strong><span>${advice(group, s)}</span></div>
          <div class="fields">${repeat(group.fields, key => key, key => this.field(key))}</div>
        </section>`)}
      </div>
    </section>`
  }

  private reset(target: keyof typeof saverResets) {
    const patch = saverResets[target]
    const label = target === 'classic' ? 'Reset classic' : 'Reset desktop'
    return html`<button class="reset" type="button" ?disabled=${matchesRecipe(this.settings, patch)}
      aria-description=${resetTips[target]} @click=${() => this.tune({ ...patch })}>${label}</button>`
  }
  protected override render() {
    const s = this.settings
    const live = this.live ?? s
    const loaded = hasSaver(s, live)
    const on = !s.saverBypass && loaded
    const program = this.chosen
    const status = program?.name ?? (loaded || saverEdited(s) ? 'Custom' : 'No program')
    const levels = saverLevels.filter(key => live[key] > 0)
    const names = levels.slice(0, 2).map(key => controls[key][0]).join(', ')
    const mix = levels.length > 2 ? `${names} and ${levels.length - 2} more` : names
    const info = !loaded ? 'Turn on for flying toasters or choose a program.'
      : !on ? 'Your layers are hidden. Turn on to show them again.'
      : !levels.length ? 'All live levels are at zero.'
      : program?.description ?? mix
    return html`<div class="desktop">
      <header>${saverIcon()}<h2>Screen Saver Control</h2></header>
      <div class="mast">
        <div class="banner inset"><canvas class="logo" role="img" aria-label="Waterfall Co."></canvas></div>
        <div class="monitor inset" data-tip=${monitorHelp}>
          <canvas class="video" role="img" aria-label="Scene output" ?hidden=${!this.watchVideo}></canvas>
          ${this.watchVideo ? nothing : html`<span>No preview</span>`}
        </div>
        ${this.power(on, loaded)}
      </div>
      <div class="body">
        ${guard([this.family, program], () => this.programs())}
        ${this.layers(live)}
      </div>
      <footer>
        <div class="stamp inset">${saverIcon(program?.layer ?? levels[0])}</div>
        <div class="status inset" role="status">
          <strong>${status} · ${on ? 'On' : 'Off'}${this.running === false ? ' · Paused' : ''}</strong>
          <span>${info}</span>
        </div>
        <div class="resets">${this.reset('classic')}${this.reset('desktop')}</div>
      </footer>
    </div>`
  }
}
customElements.define('saver-studio', SaverStudio)
