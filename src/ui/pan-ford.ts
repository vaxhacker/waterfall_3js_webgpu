import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { panFord, panFordPresets, returnSeconds } from '@waterfallsim/studio/scene/pan-ford-design'
import type { MeterReader } from '@waterfallsim/studio/scene/mixer'
import type { PictureCamera } from '@waterfallsim/studio/scene/scene-crop'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { advice } from '@waterfallsim/studio/ui/advice'
import { studioBeats } from '@waterfallsim/studio/ui/studio-options'
import { emit } from '@waterfallsim/studio/ui/events'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { latheKnob } from '@waterfallsim/studio/ui/lathe-knob'
import { stripStatus } from '@waterfallsim/studio/ui/monitor-status'
import { revealBank } from '@waterfallsim/studio/ui/concealed'
import { applies, caption, groups, nameOf, playedGroups, songGroups, type Cell } from '@waterfallsim/studio/ui/pan-ford-console'
import { matchesRecipe } from '@waterfallsim/studio/ui/preset-picker'
import { reading } from '@waterfallsim/studio/ui/setting-text'
import { TitledFace } from '@waterfallsim/studio/ui/titled-face'
import '@waterfallsim/studio/ui/choice-wheel'
import '@waterfallsim/studio/ui/key-rack'
import '@waterfallsim/studio/ui/maker-plate'
import '@waterfallsim/studio/ui/phrase-glass'
import '@waterfallsim/studio/ui/precise-value'
import '@waterfallsim/studio/ui/setting-face'
import '@waterfallsim/studio/ui/stereo-meter'
import column from './styles/column-face.css'
import focus from './styles/focus.css'
import styles from './styles/pan-ford.css'
import engraving from './styles/pan-ford-cistern.css'
import cistern from './samples/pan-ford-cistern.inline.webp'

// A preset describes a sound, not how loud it sits in this scene. A volume
// that somebody set stays. A new scene already holds the first preset's
// values: do not call that chosen while silent.
const recipes = panFordPresets.map(({ patch, ...preset }) => ({
  ...preset, patch,
  matches: (s: Settings) => s.audioPanFord > 0 && matchesRecipe(s, patch),
}))
const presetKeys = recipes.map(({ name, description }) => ({ id: name, label: name, hint: description }))
const plateStyle = `--cistern:url("${cistern}")`
const paint = latheKnob()
const shift = (value: number) => {
  const steps = Math.round(value) - panFord.defaults.audioPanFordRoot
  return (steps > 0 ? '+' : '') + steps + ' st'
}

const wordmark = html`<svg role="img" aria-label=${appTitles.panford} viewBox="0 0 273 26"><g fill="none" stroke="currentColor" stroke-width="5.4" stroke-linejoin="round"><path d="M3 26V3h20q7 0 7 6.5T23 16H4M36 25 48 3h6l12 22M42 18h19M76 26V3h4l21 20h4V0M136 26V3h26m-26 11h22"/><rect x="171" y="3" width="26" height="20" rx="6"/><path d="M209 26V3h18q7 0 7 6t-7 6h-18m14 0 12 10M244 3h17q9 0 9 10t-9 10h-17Z"/></g><circle cx="120" cy="13" r="4.9" fill="#ffa164"/></svg>`

/** Every control on one page: the falls with the loop drawn over them, five
 * groups of knobs and a separate routing face. */
export class PanFordStudio extends InstrumentPanel {
  static override styles = [focus, styles, engraving, column]
  static override properties: PropertyDeclarations = {
    base: { attribute: false }, watchVideo: { attribute: false }, camera: { attribute: false },
    meterLevels: { attribute: false }, musicInput: { attribute: false }, picked: { state: true },
  }
  declare base?: Settings
  declare watchVideo?: VideoFeed
  declare camera?: PictureCamera
  declare meterLevels?: MeterReader
  declare musicInput?: 'notes' | 'free' | 'gate'
  /** Highlight the last setting touched on the routing face. */
  declare private picked: Parameter
  private readonly titled = new TitledFace(this)

  constructor() {
    super()
    this.picked = 'audioPanFordRoot'
    const take = (event: Event) => { this.picked = (event as CustomEvent<Parameter>).detail }
    this.addEventListener('pick-setting', take)
    this.addEventListener('use-setting', take)
    this.addEventListener('switch-voice', this.power)
    this.addEventListener('tune', this.hearChange)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    this.followVolume('audioPanFord', this.stored.audioPanFord)
  }
  private get stored() { return this.base ?? this.settings }
  private get rack() { return this.titled.on || !!this.musicInput }
  private get status() {
    const s = this.settings
    if (this.musicInput) return !s.audioPanFord ? 'Volume at zero' : this.running ? '' : 'Playback stopped'
    if (this.titled.on && !this.running) return 'Playback stopped'
    return stripStatus(s, this.running, 'PanFord', 'PAN•FORD') || (s.audioPanFord > 0 ? '' : 'Volume at zero')
  }
  /** Called by a search that wants the control of a setting on show. */
  openSetting(field: string) {
    this.showRouting(field === 'audioPanFordStrike')
    if (field === 'audioPanFordStrike') {
      this.picked = field
      return
    }
    const cell = this.renderRoot.querySelector<HTMLElement>(`[data-cell~="${field}"]`)
    if (!cell) return
    this.picked = field as Parameter
    revealBank(cell)
    cell.scrollIntoView({ block: 'nearest' })
  }

  private readonly load = ({ detail }: CustomEvent<string>) => {
    const recipe = recipes.find(({ name }) => name === detail)!
    this.tune({ ...recipe.patch, ...this.bringBack('audioPanFord', recipe.name) })
    emit(this, 'recipe-applied', recipe.name)
    // Hear it from its first note.
    emit(this, 'begin-voice', undefined)
  }
  /** Start the bass independently of the channel’s audibility. */
  private readonly power = () => {
    const { stored: s } = this
    if ((this.musicInput || this.running) && this.voiceOn('audioPanFord')) {
      this.tune(this.switchOff('audioPanFord'))
      emit(this, 'clear-tail', undefined)
      return
    }
    this.tune({
      ...this.bringBack('audioPanFord', recipes.find(({ patch }) => matchesRecipe(s, patch))?.name ?? ''),
    })
    if (!this.musicInput) emit(this, 'wake-voice', 'PanFord')
  }
  private readonly hearChange = (event: Event) => {
    const { detail } = event as CustomEvent<Partial<Settings>>
    if (!this.musicInput && detail.audioPanFord && !this.stored.audioPanFord) emit(this, 'begin-voice', undefined)
  }
  private choose(key: Parameter, value: number) {
    this.tune({ [key]: value })
    this.picked = key
  }

  private label(key: Parameter) {
    if (this.musicInput === 'notes') {
      if (key === 'audioPanFordRoot') return 'Transpose'
      if (key === 'audioPanFordLength') return 'Release'
    }
    return nameOf(key)
  }

  private cell(cell: Cell) {
    const { settings: s, stored, picked } = this
    if (cell.kind === 'lamps') return html`<div class="cell lamps" data-cell=${cell.lamps.map(({ key }) => key).join(' ')}>
      ${cell.lamps.map(({ key, hint }) => html`<button type="button" class="key" data-setting=${key} aria-label=${nameOf(key)} aria-pressed=${s[key] >= .5} aria-description=${hint} data-tip=${hint}
        @click=${() => this.tune({ [key]: s[key] >= .5 ? 0 : 1 })}>${nameOf(key)}</button>`)}</div>`
    if (cell.kind === 'stop') return html`<div class="cell choice"><button type="button" class="key stop" ?disabled=${!this.running}
      data-tip="Silence every echo that is still ringing. New notes start new ones." @click=${() => emit(this, 'clear-tail', undefined)}>Stop echo</button></div>`
    const { key } = cell, label = this.label(key), at = Math.round(s[key]), off = !applies(key, s)
    if (key === 'audioPanFordBeats') return html`<div class="cell pulse" data-cell=${key} ?data-off=${off} ?data-rest=${off} ?inert=${off}
      @focusin=${() => { this.picked = key }} @pointerdown=${() => { this.picked = key }}>
      <beat-strip .scene=${this.sliderVisit} .param=${key} .label=${label} .scale=${studioBeats(key)}
        .value=${stored[key]} .live=${s[key]} .ms=${off ? undefined : 1000 * returnSeconds(s, s.audioTempo)}
        .hint=${advice[key]}></beat-strip></div>`
    if (cell.kind === 'knob') {
      const transpose = this.musicInput === 'notes' && key === 'audioPanFordRoot'
      const text = transpose ? shift(s[key]) : reading(key, s)
      const hint = transpose ? 'Shift incoming notes in semitones. Zero keeps the original pitch.'
        : this.musicInput === 'notes' && key === 'audioPanFordLength' ? 'Set how long the bass rings after a MIDI note ends.' : cell.hint
      return html`<div class=${cell.big ? 'cell big' : 'cell'} data-cell=${key} ?data-off=${off} ?data-rest=${off} ?inert=${off}>
        <setting-face round .scene=${this.sliderVisit} ?disabled=${off} .param=${key} .label=${label} .value=${s[key]} .base=${stored[key]}
          .text=${text} .paint=${paint} .hint=${hint} ?picked=${picked === key}></setting-face>
        <div class="read" ?data-picked=${picked === key}><span>${this.rack ? caption[key] ?? label : label}</span>
          ${transpose ? html`<output class="transpose">${text}</output>`
            : html`<precise-value .scene=${this.sliderVisit} .param=${key} .label=${label} .value=${stored[key]} .text=${text}></precise-value>`}</div>
      </div>`
    }
    return html`<div class="cell choice" data-cell=${key} ?data-off=${off} ?data-rest=${off} ?inert=${off}>
      ${this.rack ? nothing : html`<span class="tag">${label}</span>`}
      ${cell.kind === 'step' ? html`<choice-wheel .options=${cell.options} .value=${at} .label=${label} .hint=${advice[key]} .setting=${key} ?picked=${picked === key}
          @choose=${(e: CustomEvent<number>) => this.choose(key, e.detail)}></choice-wheel>`
        : html`<key-rack .keys=${cell.options.map((name, i) => ({ id: String(i), label: name, hint: advice[key], ...(i === at ? { setting: key } : {}) }))}
          .chosen=${String(at)} .label=${label} @pick=${(e: CustomEvent<string>) => this.choose(key, Number(e.detail))}></key-rack>`}</div>`
  }
  protected override render() {
    const s = this.settings, { status, musicInput, rack } = this
    const played = musicInput === 'notes'
    const banks = played ? playedGroups : musicInput ? songGroups : groups
    const routes = banks.flatMap(group => group.cells.flatMap(cell =>
      'key' in cell ? [[cell.key, this.label(cell.key)] as const] : []))
    // Old scenes may already have a note trigger. Keep it available for removal.
    if (s.routes.audioPanFordStrike || this.picked === 'audioPanFordStrike') routes.push(['audioPanFordStrike', 'Note trigger'])
    const powered = this.voiceOn('audioPanFord')
    const face = this.faces(appTitles.panford, html`<article data-input=${musicInput ?? nothing}
      aria-label="${appTitles.panford} ${played ? 'bass' : 'bass and drone generator'}" style=${plateStyle}>
      <header>
        <div class="name"><h2>${wordmark}</h2><p>${played ? 'MIDI bass' : html`Bass &amp; drone<span> generator</span>`}</p></div>
        <maker-plate></maker-plate>
        ${rack ? nothing : html`<key-rack class="presets" label="Preset" .keys=${presetKeys} .chosen=${recipes.find(({ matches }) => matches(s))?.name ?? ''} @pick=${this.load}></key-rack>`}
        ${musicInput ? html`<button type="button" class="key voice-power" aria-label="PAN•FORD power"
          aria-pressed=${powered} @click=${this.power}>${powered ? 'On' : 'Off'}</button>`
          : html`<div class="led"><span aria-hidden="true">L<br>R</span><stereo-meter compact bus="PanFord" label="PAN•FORD" .reader=${this.running ? this.meterLevels : undefined}></stereo-meter></div>`}
      </header>
      <div class="rim"><phrase-glass .scene=${this.sliderVisit} .settings=${s} .base=${this.stored} .running=${!!this.running} .readVoice=${this.readVoice}
        .watchVideo=${this.watchVideo} .camera=${this.camera} .musicInput=${musicInput} .powered=${this.running && powered} .status=${status} .picked=${this.picked}></phrase-glass></div>
      <div class="groups">${banks.map(({ name, cells }) => html`<section class=${name.toLowerCase() + ' dial-bank'} aria-label=${name}><h3>${name}</h3>
        <div class="cells">${cells.map(cell => this.cell(cell))}</div></section>`)}</div>
    </article>`, routes, this.picked)
    // A window can have its own titlebar without the chain's column around it.
    // Measure this face in both places, keeping the controls mounted during resize.
    return rack ? html`<div class="rack">${face}</div>` : face
  }
}
customElements.define('pan-ford-studio', PanFordStudio)
