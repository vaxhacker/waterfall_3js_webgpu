/** The window of PAN•FORD: the falls with the loop over them, five groups of
 * knobs, and a line for what moves the setting in hand. */
import { html, type PropertyDeclarations, type PropertyValues } from 'lit'
import { panFordPresets } from '../../../simulation/instruments/pan-ford/pan-ford-design'
import type { CameraRig } from '../../../simulation/camera/camera'
import type { PanFordReading } from '../../../simulation/instruments/pan-ford/pan-ford'
import { busAudible, type MeterReader } from '../../../simulation/sound/mixer/mixer'
import { defaults, type Parameter, type Settings } from '../../../simulation/settings/settings'
import type { VideoFeed } from '../../../renderer/windows/video-monitor'
import { advice } from '../../settings/advice'
import { emit } from '../../controls/events'
import { InstrumentPanel } from '../instrument-panel'
import { latheKnob } from './lathe-knob'
import { monitorStatus } from '../monitor-status'
import { applies, groups, nameOf, type Cell } from './pan-ford-console'
import { matchesRecipe } from '../../settings/preset-picker'
import { reading } from './setting-text'
import './choice-wheel'
import '../../controls/key-rack'
import '../../shell/maker-plate'
import './phrase-glass'
import '../../controls/precise-value'
import '../../settings/setting-face'
import '../../sound/mixer/stereo-meter'
import focus from '../../controls/focus.css'
import styles from './pan-ford.css'

// A preset describes a sound, not how loud it sits in this scene. A volume
// that somebody set stays. A new scene already holds the first preset's
// values: do not call that chosen while silent.
const recipes = panFordPresets.map(({ patch, ...preset }) => ({
  ...preset, patch,
  matches: (s: Settings) => s.audioPanFord > 0 && matchesRecipe(s, patch),
}))
const presetKeys = recipes.map(({ name, description }) => ({ id: name, label: name, hint: description }))
const paint = latheKnob()

const wordmark = html`<svg role="img" aria-label="PAN•FORD" viewBox="0 0 273 26"><g fill="none" stroke="currentColor" stroke-width="5.4" stroke-linejoin="round"><path d="M3 26V3h20q7 0 7 6.5T23 16H4M36 25 48 3h6l12 22M42 18h19M76 26V3h4l21 20h4V0M136 26V3h26m-26 11h22"/><rect x="171" y="3" width="26" height="20" rx="6"/><path d="M209 26V3h18q7 0 7 6t-7 6h-18m14 0 12 10M244 3h17q9 0 9 10t-9 10h-17Z"/></g><circle cx="120" cy="13" r="4.9" fill="#ffa164"/></svg>`
const pulse = html`<svg aria-hidden="true" viewBox="0 0 55 25" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M2 13h11l4-5 4 13 5-19 6 21 5-15 4 5h12"/></svg>`

/** Every control on one page: the falls with the loop drawn over them, five
 * groups of knobs, and one line for what moves the setting in hand. */
export class PanFordStudio extends InstrumentPanel {
  static override styles = [focus, styles]
  static override properties: PropertyDeclarations = {
    base: { attribute: false }, watchVideo: { attribute: false }, rig: { attribute: false },
    meterLevels: { attribute: false }, picked: { state: true },
  }
  declare base?: Settings
  declare watchVideo?: VideoFeed
  declare rig?: CameraRig
  declare meterLevels?: MeterReader
  /** The setting in hand. The line below shows what moves it. */
  declare private picked: Parameter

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
  private get status() {
    const s = this.settings
    return monitorStatus(s, this.running, 'PanFord', 'PAN•FORD') || (s.audioPanFord > 0 ? '' : 'Volume at zero')
  }
  /** Called by a search that wants the control of a setting on show. */
  openSetting(field: string) {
    const cell = this.renderRoot.querySelector<HTMLElement>(`[data-cell~="${field}"]`)
    if (!cell) return
    this.picked = field as Parameter
    cell.scrollIntoView({ block: 'nearest' })
  }

  private readonly load = ({ detail }: CustomEvent<string>) => {
    const recipe = recipes.find(({ name }) => name === detail)!
    this.tune({ ...recipe.patch, ...this.bringBack('audioPanFord', 'audioMixPanFordMute', recipe.name) })
    // The note that a new pitch plays in a gap would be a second one here.
    clearTimeout(this.waiting)
    this.waiting = 0
    emit(this, 'recipe-applied', recipe.name)
    // Hear it from its first note.
    emit(this, 'begin-voice', undefined)
  }
  /** The one switch. It clears whatever keeps the bass from being heard and
   * plays the first note over the sounds that are already there. */
  private readonly power = () => {
    const { stored: s } = this
    if (!this.status) {
      this.tune({ ...this.switchOff('audioPanFord', 'audioMixPanFordMute'), audioMixPanFordSolo: 0 })
      emit(this, 'clear-tail', undefined)
      return
    }
    this.tune({
      ...this.bringBack('audioPanFord', 'audioMixPanFordMute', recipes.find(({ patch }) => matchesRecipe(s, patch))?.name ?? ''),
      audioMixPanFordMute: 0,
      // With another strip on Solo, join it.
      ...(busAudible({ ...s, audioMixPanFordMute: 0 }, 'PanFord') ? {} : { audioMixPanFordSolo: 1 }),
      ...(s.audioMixPanFordDry > -60 ? {} : { audioMixPanFordDry: 0 }),
      ...(s.audioLevel ? {} : { audioLevel: defaults.audioLevel }),
      ...(Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= .5 ? { audioTapeASolo: 0, audioTapeBSolo: 0 } : {}),
    })
    emit(this, 'wake-voice', 'PanFord')
  }
  private waiting = 0
  /** Volume from zero starts the loop from its first note. A sounding note
   * follows Pitch by itself. In a gap, play one that does. */
  private readonly hearChange = (event: Event) => {
    const { detail } = event as CustomEvent<Partial<Settings>>
    this.switchOn(detail, 'audioPanFord', 'audioMixPanFordMute')
    if (detail.audioPanFord && !this.stored.audioPanFord) emit(this, 'begin-voice', undefined)
    if (detail.audioPanFordRoot === undefined || this.waiting) return
    // The new pitch reaches the voice with the next picture.
    this.waiting = window.setTimeout(() => {
      this.waiting = 0
      if (this.isConnected && !this.status && !(this.readVoice?.() as PanFordReading | undefined)?.sounding) this.playNote(0, .9)
    }, 40)
  }
  private choose(key: Parameter, value: number) {
    this.tune({ [key]: value })
    this.picked = key
  }

  private cell(cell: Cell) {
    const { settings: s, stored, picked } = this
    if (cell.kind === 'lamps') return html`<div class="cell lamps" data-cell=${cell.lamps.map(({ key }) => key).join(' ')}>
      ${cell.lamps.map(({ key, hint }) => html`<button type="button" class="key" data-setting=${key} aria-label=${nameOf(key)} aria-pressed=${s[key] >= .5} aria-description=${hint} data-tip=${hint}
        @click=${() => this.tune({ [key]: s[key] >= .5 ? 0 : 1 })}>${nameOf(key)}</button>`)}</div>`
    if (cell.kind === 'stop') return html`<div class="cell choice"><button type="button" class="key stop" ?disabled=${!this.running}
      data-tip="Silence every echo that is still ringing. New notes start new ones." @click=${() => emit(this, 'clear-tail', undefined)}>Stop echo</button></div>`
    const { key } = cell, label = nameOf(key), at = Math.round(s[key]), off = !applies(key, s)
    if (cell.kind === 'knob') {
      const text = reading(key, s)
      return html`<div class=${cell.big ? 'cell big' : 'cell'} data-cell=${key} ?data-off=${off} ?inert=${off}>
        <setting-face round .param=${key} .label=${label} .value=${s[key]} .base=${stored[key]} .text=${text} .paint=${paint} .hint=${cell.hint} ?picked=${picked === key}></setting-face>
        <div class="read" ?data-picked=${picked === key}><span>${label}</span>
          <precise-value .param=${key} .label=${label} .value=${stored[key]} .text=${text}></precise-value></div>
      </div>`
    }
    if (cell.kind === 'strike') return html`<div class="cell" data-cell=${key}><button type="button" class="key strike" data-setting=${key}
      aria-label=${label} aria-pressed=${picked === key} ?data-linked=${!!s.routes[key]} data-tip="Choose what plays a note: press this, then an LFO or SC in the line below."
      aria-description="Choose what plays a note: press this, then an LFO or SC in the line below."
      @click=${() => { this.picked = key }}>${label}</button></div>`
    return html`<div class="cell choice" data-cell=${key} ?data-off=${off} ?inert=${off}><span class="tag">${label}</span>
      ${cell.kind === 'step' ? html`<choice-wheel .options=${cell.options} .value=${at} .label=${label} .hint=${advice[key]} .setting=${key} ?picked=${picked === key}
          @choose=${(e: CustomEvent<number>) => this.choose(key, e.detail)}></choice-wheel>`
        : html`<key-rack .keys=${cell.options.map((name, i) => ({ id: String(i), label: name, hint: advice[key], ...(i === at ? { setting: key } : {}) }))}
          .chosen=${String(at)} .label=${label} @pick=${(e: CustomEvent<string>) => this.choose(key, Number(e.detail))}></key-rack>`}</div>`
  }
  /** What moves the setting in hand. */
  private line() {
    const { picked } = this
    return html`<p>${picked === 'audioPanFordStrike' ? 'Play a note with an LFO (A to D), or with a kick or splash (SC)' : `Move ${nameOf(picked)} with an LFO (A to D) or the sidechain (SC)`}</p>
      ${this.routing(picked, nameOf(picked))}`
  }

  protected override render() {
    const s = this.settings, { status } = this, note = reading('audioPanFordRoot', s).replace(/\d+$/, '')
    return html`<article aria-label="PAN•FORD bass and drone generator">
      <header>
        <div class="name"><h2>${wordmark}</h2><p>Bass &amp; drone<span> generator</span></p></div>
        <maker-plate></maker-plate>
        <key-rack class="presets" label="Preset" .keys=${presetKeys} .chosen=${recipes.find(({ matches }) => matches(s))?.name ?? ''} @pick=${this.load}></key-rack>
        <button type="button" class="trigger" ?disabled=${!!status} data-tip="Play one note now. The loop carries on."
          @click=${() => this.playNote(0, 1)}>${pulse}<span>Play ${note}</span></button>
        <div class="led"><span aria-hidden="true">L<br>R</span><stereo-meter compact bus="PanFord" label="PAN•FORD" .reader=${this.running ? this.meterLevels : undefined}></stereo-meter></div>
      </header>
      <div class="rim"><phrase-glass .settings=${s} .base=${this.stored} .running=${!!this.running} .readVoice=${this.readVoice}
        .watchVideo=${this.watchVideo} .camera=${this.rig?.camera} .status=${status} .picked=${this.picked}></phrase-glass></div>
      <div class="groups">${groups.map(({ name, cells }) => html`<section class=${name.toLowerCase()} aria-label=${name}><h3>${name}</h3>
        <div class="cells">${cells.map(cell => this.cell(cell))}</div></section>`)}</div>
      <div class="line">${this.line()}</div>
    </article>`
  }
}
customElements.define('pan-ford-studio', PanFordStudio)
