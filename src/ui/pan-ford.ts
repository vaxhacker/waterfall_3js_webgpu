import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import { figureOf } from '../sim/pan-ford-score'
import { panFordPresets, tails } from '../sim/pan-ford-design'
import type { PanFordReading } from '../sim/pan-ford'
import { busAudible, type MeterReader } from '../sim/mixer'
import type { PictureCamera } from '../sim/scene-crop'
import { controls, defaults, type Parameter, type Settings } from '../sim/settings'
import { tourDuration, tours } from '../sim/tours'
import type { VideoFeed } from '../gpu/video-monitor'
import { emit } from './events'
import { icon } from './icons'
import { InstrumentPanel } from './instrument-panel'
import { monitorStatus } from './monitor-status'
import { channelPages, groups, pageOf, pagesOf, phraseKeys, type Cell, type Group, type Page } from './pan-ford-console'
import { drawCurves, phraseCurves, type TraceName } from './pan-ford-trace'
import type { StripPreset } from './preset-strip'
import { matchesRecipe } from './preset-picker'
import { reading } from './setting-text'
import './choice-list'
import './choice-wheel'
import './key-rack'
import './maker-plate'
import './mapping-line'
import './phrase-glass'
import './precise-value'
import './preset-strip'
import './setting-face'
import './stereo-meter'
import focus from './styles/focus.css'
import styles from './styles/pan-ford.css'

// A preset describes a sound, not how loud it sits in this scene. Only a
// silent instrument is raised, so the first choice can be heard. A new scene
// already holds the first preset's values: do not call that chosen while silent.
const audible = 80
const recipes = panFordPresets.map(({ patch, ...preset }) => ({
  ...preset, patch,
  matches: (s: Settings) => s.audioPanFord > 0 && matchesRecipe(s, patch),
  resolve: (s: Settings) => s.audioPanFord > 0 ? patch : { ...patch, audioPanFord: audible },
}))
const views = [['Full mix'], ['Bass', 'deep'], ['Harmonics', 'reed'], ['Return', 'tail'], ['Water', 'water']] as const satisfies readonly (readonly [string, (TraceName | 'water')?])[]
const tour = tours.find(({ name }) => name === 'Sounding Line')
const journey = tour && `${[...new Set(tour.cues.map(({ scene }) => scene))].join('  →  ')}  ·  ${tourDuration(tour)}`

const wordmark = html`<svg role="img" aria-label="PAN•FORD" viewBox="0 0 273 26"><g fill="none" stroke="currentColor" stroke-width="5.4" stroke-linejoin="round"><path d="M3 26V3h20q7 0 7 6.5T23 16H4M36 25 48 3h6l12 22M42 18h19M76 26V3h4l21 20h4V0M136 26V3h26m-26 11h22"/><rect x="171" y="3" width="26" height="20" rx="6"/><path d="M209 26V3h18q7 0 7 6t-7 6h-18m14 0 12 10M244 3h17q9 0 9 10t-9 10h-17Z"/></g><circle cx="120" cy="13" r="4.9" fill="#ffa164"/></svg>`
const pulse = html`<svg aria-hidden="true" viewBox="0 0 55 25" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M2 13h11l4-5 4 13 5-19 6 21 5-15 4 5h12"/></svg>`

type Strip = Group | 'Mixer' | 'Presets' | 'Views'
const isGroup = (strip: string): strip is Group => (groups as readonly string[]).includes(strip)

/** The lower strip shows the four groups, or one of them with its pages, or
 * a row of pictures. Everything opens there and the falls stay in view. */
export class PanFordStudio extends InstrumentPanel {
  static override styles = [focus, styles]
  static override properties: PropertyDeclarations = {
    base: { attribute: false }, playing: { type: Boolean }, watchVideo: { attribute: false }, camera: { attribute: false },
    meterLevels: { attribute: false },
    strip: { state: true }, page: { state: true }, picked: { state: true }, mapping: { state: true }, view: { state: true },
  }
  declare base?: Settings
  declare playing: boolean
  declare watchVideo?: VideoFeed
  declare camera?: PictureCamera
  declare meterLevels?: MeterReader
  declare private strip: Strip | undefined
  declare private page: string
  declare private picked: Parameter | undefined
  /** An amount is on show and takes the place of the controls. */
  declare private mapping: boolean
  declare private view: number
  /** Where the keyboard returns to when the strip closes. */
  private origin = ''

  constructor() {
    super()
    this.page = ''
    this.view = 0
    this.mapping = false
    this.addEventListener('keydown', this.keys)
    this.addEventListener('pick-setting', event => this.pick((event as CustomEvent<Parameter>).detail))
    this.addEventListener('switch-voice', this.power)
    this.addEventListener('tune', this.hearRoot)
    this.addEventListener('use-setting', event => this.use((event as CustomEvent<Parameter>).detail))
  }
  private get stored() { return this.base ?? this.settings }
  private get status() {
    const s = this.settings
    return monitorStatus(s, this.running, 'PanFord', 'PAN•FORD') || (s.audioPanFord > 0 ? '' : 'Level at zero')
  }

  private show(strip: Strip | undefined, page = '', picked?: Parameter) {
    if (strip && !this.strip) this.origin = strip
    this.strip = strip
    this.page = page
    this.picked = picked
    this.mapping = false
  }
  private readonly home = () => {
    const { origin } = this
    if (!this.strip && !this.picked) return
    const focused = this.shadowRoot?.activeElement
    this.show(undefined)
    if (focused) void this.updateComplete.then(() => {
      if (!this.shadowRoot?.activeElement) this.renderRoot.querySelector<HTMLElement>(`[data-opens="${origin}"]`)?.focus({ preventScroll: true })
    })
  }
  private open(strip: Strip) {
    if (this.strip === strip) this.home()
    else this.show(strip)
  }
  private turn(page: string) {
    this.show(this.strip, this.page === page ? '' : page)
  }
  /** A press shows what moves a setting. A second one goes back. */
  private pick(key: Parameter) {
    if (this.strip && this.picked === key) this.home()
    else this.use(key)
  }
  private use(key: Parameter) {
    const onShow = this.cells.some(cell => cell.key === key) || key === 'audioPanFordStrike'
    if (this.picked === key && (this.strip || !onShow)) return
    if (onShow && this.strip) {
      this.picked = key
      return
    }
    const place = pageOf(key, this.settings)
    if (place) this.show(place[0], this.firstOf(place[0]) === place[1] ? '' : place[1], key)
  }
  private firstOf(strip: Group | 'Mixer') {
    return (isGroup(strip) ? pagesOf(strip, this.settings) : channelPages)[0]!.name
  }
  /** Called by a search that wants the control of a setting on show. */
  openSetting(field: string) {
    const strike = field === 'audioPanFordStrike'
    const place = pageOf(strike ? 'audioPanFordEntry' : field, this.settings)
    if (place) this.show(place[0], this.firstOf(place[0]) === place[1] ? '' : place[1], strike ? field : undefined)
  }
  private readonly keys = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !this.strip || event.defaultPrevented) return
    event.preventDefault()
    event.stopPropagation()
    this.home()
  }
  private get current(): Page | undefined {
    const { strip, settings: s } = this
    if (!strip || strip === 'Presets' || strip === 'Views') return undefined
    const pages = isGroup(strip) ? pagesOf(strip, s) : channelPages
    return pages.find(({ name }) => name === this.page) ?? pages[0]
  }
  private get cells(): readonly Cell[] { return this.current?.cells ?? [] }

  private get preset() { return recipes.findIndex(({ matches }) => matches(this.settings)) }
  private load(index: number) {
    const recipe = recipes[(index + recipes.length) % recipes.length]!
    this.tune(recipe.resolve(this.stored))
    emit(this, 'recipe-applied', recipe.name)
    this.sample()
  }
  /** Hear a preset from its first note. */
  private readonly sample = () => emit(this, 'begin-voice', undefined)
  /** The one switch. It clears whatever keeps the bass from being heard and
   * plays the first note. From silence it also turns the other sounds off,
   * so the water does not cover it. */
  private readonly power = () => {
    const { stored: s } = this
    if (!this.status) {
      this.tune({ audioPanFord: 0, audioMixPanFordSolo: 0 })
      emit(this, 'clear-tail', undefined)
      return
    }
    this.tune({
      audioPanFord: s.audioPanFord || audible,
      audioMixPanFordMute: 0,
      ...(s.audioPanFord && busAudible(s, 'PanFord') ? {} : { audioMixPanFordSolo: 1 }),
      ...(s.audioMixPanFordDry > -60 ? {} : { audioMixPanFordDry: 0 }),
      ...(s.audioLevel ? {} : { audioLevel: defaults.audioLevel }),
      ...(Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= .5 ? { audioTapeASolo: 0, audioTapeBSolo: 0 } : {}),
    })
    emit(this, 'wake-voice', 'PanFord')
  }
  private waiting = 0
  /** A sounding note follows Root by itself. In a gap, play one that does. */
  private readonly hearRoot = (event: Event) => {
    if ((event as CustomEvent<Partial<Settings>>).detail.audioPanFordRoot === undefined || this.waiting) return
    // The new pitch reaches the voice with the next picture.
    this.waiting = window.setTimeout(() => {
      this.waiting = 0
      if (this.isConnected && !this.status && !(this.readVoice?.() as PanFordReading | undefined)?.sounding) this.playNote(0, .9)
    }, 40)
  }
  private readonly playback = () => {
    if (!this.playing && this.settings.audioPanFord > 0) emit(this, 'wake-voice', 'PanFord')
    else emit(this, 'toggle-playback', undefined)
  }

  private cell(cell: Cell, place: number) {
    const { settings: s, stored, picked } = this, { key, label } = cell, text = reading(key, s), at = Math.round(s[key])
    if (cell.kind === 'face') return html`<div class="cell c${place}">
      <setting-face .param=${key} .label=${label} .value=${s[key]} .base=${stored[key]} .text=${text} .paint=${cell.paint}
        .axis=${cell.axis ?? 'y'} ?round=${cell.round} ?picked=${picked === key}></setting-face>
      <div class="read" ?data-picked=${picked === key}><span>${label}</span>
        <precise-value .param=${key} .label=${label} .value=${stored[key]} .text=${text}></precise-value></div>
    </div>`
    const hint = controls[key][0]
    return html`<div class="cell choice c${place}"><span class="tag">${label}</span>
      ${cell.kind === 'wheel' ? html`<choice-wheel .options=${cell.options} .value=${at} .label=${label} .hint=${hint} .setting=${key} ?picked=${picked === key}
          @choose=${(e: CustomEvent<number>) => { this.tune({ [key]: e.detail }); this.use(key) }}></choice-wheel>`
        : this.rail(cell, at)}</div>`
  }
  private rail(cell: Extract<Cell, { kind: 'keys' }>, at: number) {
    const { key, values } = cell, mark = Math.max(0, values.indexOf(at))
    const names = cell.options.map((label, i) => ({ id: String(values[i]), label, ...(i === mark ? { setting: key } : {}) }))
    return html`<key-rack .keys=${names} .chosen=${String(at)} .label=${cell.label} ?data-picked=${this.picked === key}
      @pick=${(e: CustomEvent<string>) => {
        const value = Number(e.detail)
        if (value === at) return this.pick(key)
        this.tune({ [key]: value })
        if (this.strip) this.use(key)
      }}></key-rack>`
  }
  private heading(group: Group) {
    const open = this.strip === group
    return html`<button type="button" class="group h${groups.indexOf(group)}" data-opens=${group} aria-expanded=${open}
      @click=${() => this.open(group)}>${open ? icon('left', 16) : nothing}${group}${open ? nothing : icon('right', 16)}</button>`
  }

  /** What moves the setting in hand, or the names of the lines. */
  private patch() {
    const { picked, settings: s } = this
    if (!picked) return html`<button type="button" class="legend patch" aria-label="Choose a line" @click=${() => this.show('Views')}>
      ${views.slice(1, 4).map(([name, line]) => html`<span data-line=${line!}>${name}</span>`)}</button>`
    const entry = picked === 'audioPanFordEntry', strike = picked === 'audioPanFordStrike'
    const label = strike ? 'Strike' : this.cells.find(({ key }) => key === picked)?.label ?? controls[picked][0]
    return html`<mapping-line class="patch" .param=${picked} .label=${controls[picked][0]} .heading=${label} .sources=${s} .value=${s[picked]}
      .mask=${s.routes[picked] ?? 0} .amounts=${s.routeAmounts?.[picked]} .ranges=${s.routeRanges?.[picked]} .pinned=${!!this.pins?.includes(picked)}
      @amount-open=${(e: CustomEvent<boolean>) => { this.mapping = e.detail }}>
      ${entry || strike ? html`<button type="button" class="key wide" aria-pressed=${strike} data-setting="audioPanFordStrike"
        data-tip="Let a kick, a splash or an LFO play a note." @click=${() => { this.picked = strike ? 'audioPanFordEntry' : 'audioPanFordStrike' }}>Strike</button>` : nothing}</mapping-line>`
  }
  private trigger() {
    const note = reading('audioPanFordRoot', this.settings).replace(/\d+$/, '')
    return html`<button type="button" class="trigger" ?disabled=${!!this.status} aria-label=${`Play a low ${note}`}
      data-tip="Play one note now. The phrase carries on." @click=${() => this.playNote(0, 1)}>${pulse}<span>Low ${note}</span></button>`
  }

  private closed() {
    const s = this.settings, spring = s.audioPanFordTail >= .5
    const [depth, drift, decay] = [pagesOf('Synthesis', s)[0]!.cells[1]!, pagesOf('Movement', s)[0]!.cells[2]!, pagesOf('Tail', s)[0]!.cells[2]!]
    return html`${groups.map(group => this.heading(group))}
      <div class="cell keys c0">${this.rail(phraseKeys, s.audioPanFordBars)}
        <button type="button" class="line" data-tip="Root and figure" @click=${() => this.show('Generator', '', 'audioPanFordRoot')}>
          ${reading('audioPanFordRoot', s)} · ${figureOf(s).name}</button></div>
      ${this.cell(depth, 1)}${this.trigger()}${this.cell(drift, 2)}
      <div class="cell tail c3">
        <div><button type="button" class="line" aria-label=${`Tail body: ${tails[spring ? 1 : 0]}`} @click=${() => this.show('Tail', '', 'audioPanFordTail')}>${tails[spring ? 1 : 0]}${icon('right', 15)}</button>
          <precise-value param="audioPanFordTailDecay" label="Decay" .value=${this.stored.audioPanFordTailDecay} .text=${reading('audioPanFordTailDecay', s)}></precise-value></div>
        ${decay.kind === 'face' ? html`<setting-face param="audioPanFordTailDecay" label="Decay" axis="x" .value=${s.audioPanFordTailDecay}
          .base=${this.stored.audioPanFordTailDecay} .text=${reading('audioPanFordTailDecay', s)} .paint=${decay.paint}></setting-face>` : nothing}
      </div>`
  }
  private opened(group: Group) {
    const index = groups.indexOf(group), s = this.settings
    const more = pagesOf(group, s)[1], on = this.current === more || this.page === more?.name
    return html`${this.heading(group)}
      ${more ? html`<button type="button" class="tab h${[1, 0, 3, 2][index]}" aria-pressed=${on} @click=${() => this.turn(more.name)}>
        ${on ? icon('left', 15) : nothing}${more.name}${on ? nothing : icon('right', 15)}</button>` : nothing}
      ${group === 'Tail' ? html`<button type="button" class="tab clear" ?disabled=${!this.running}
        data-tip="Let every ringing tail fall silent now. Settings stay as they are." @click=${() => emit(this, 'clear-tail', undefined)}>Clear</button>` : nothing}
      ${this.patch()}
      ${this.mapping ? nothing : html`${this.cells.slice(0, 2).map((cell, i) => this.cell(cell, i))}${this.trigger()}${this.cells.slice(2).map((cell, i) => this.cell(cell, i + 2))}`}`
  }
  private back(name: string) {
    return html`<button type="button" class="group back" aria-expanded="true" @click=${this.home}>${icon('left', 16)}${name}</button>`
  }
  private mixer() {
    const s = this.settings, sends = this.page === 'Sends'
    const lamp = (key: 'audioMixPanFordMute' | 'audioMixPanFordSolo', name: string) => html`<button type="button" class="key big" data-setting=${key}
      aria-pressed=${s[key] >= .5} @click=${() => this.tune({ [key]: s[key] >= .5 ? 0 : 1 })}>${name}</button>`
    return html`<nav>${this.back('Mixer')}
        <button type="button" class="tab" aria-pressed=${sends} @click=${() => this.turn('Sends')}>${sends ? icon('left', 15) : nothing}Sends${sends ? nothing : icon('right', 15)}</button></nav>
      ${this.patch()}
      ${this.mapping ? nothing : html`${this.cells.map((cell, i) => this.cell(cell, i))}
        ${sends ? html`<p class="cell c2 wide">Send A goes to the echo and Send B to the room. The returns sit in the Mixer.</p>`
          : html`<div class="cell pair c2">${lamp('audioMixPanFordMute', 'Mute')}${lamp('audioMixPanFordSolo', 'Solo')}</div>`}
        <div class="cell c3"><button type="button" class="key big" data-tip="Equalizer, effects and every other channel."
          @click=${() => emit(this, 'open-mixer', 'audioMixPanFordDry')}>Open Mixer</button></div>`}`
  }
  private prints: { silent: boolean; presets: readonly StripPreset[] } | undefined
  private presets() {
    const { preset } = this, touring = this.page === 'Tour', silent = this.stored.audioPanFord <= 0
    if (this.prints?.silent !== silent) {
      this.prints = { silent, presets: recipes.map(({ name, resolve }, i) => ({ name, number: i + 1, patch: resolve(this.stored) })) }
    }
    return html`<nav>${this.back('Presets')}
        ${tour ? html`<button type="button" class="tab" aria-pressed=${touring} @click=${() => this.turn('Tour')}>${touring ? icon('left', 15) : nothing}Tour${touring ? nothing : icon('right', 15)}</button>` : nothing}</nav>
      <p class="info">${touring ? journey : recipes[preset]?.description ?? 'Your own settings'}</p>
      ${touring && tour ? html`<choice-list class="body" look="grid" label="Tour" .choices=${[{ id: tour.name, label: `Play ${tour.name}`, art: crossing(),
          help: 'Leave this scene and play the tour. The tail runs on through a hard cut.' }]} @choose=${() => emit(this, 'play-tour', tour)}></choice-list>`
        : html`<preset-strip class="body" label="PAN•FORD preset" .presets=${this.prints.presets} .settings=${this.settings} .paint=${paintPreset}
          @recipe-applied=${this.sample}></preset-strip>`}`
  }
  private lineViews() {
    const s = this.settings
    return html`<nav>${this.back('Views')}</nav><p class="info">${views[this.view]![0]}</p>
      <choice-list class="body" look="grid" label="Lines" .selected=${views[this.view]![0]}
        .choices=${views.map(([name, line]) => ({ id: name, label: name, art: print((pen, width, height) => line === 'water' ? ripples(pen, width, height)
          : curve(pen, s, s.audioPanFordBars * 240 / s.audioTempo, width, height, line)) }))}
        @choose=${(e: CustomEvent<string>) => {
          const at = views.findIndex(([name]) => name === e.detail)
          if (at === this.view) this.home()
          else this.view = at
        }}></choice-list>`
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    // Beats and seconds share a place, and Returns goes with the spring.
    if (this.picked && this.picked !== 'audioPanFordStrike' && this.current && !this.cells.some(({ key }) => key === this.picked)) {
      this.picked = undefined
      this.mapping = false
    }
  }
  protected override render() {
    const s = this.settings, { strip, preset, status } = this
    const opener = (name: 'Views' | 'Mixer', label: string, face: unknown) => html`<button type="button" class="square" data-opens=${name}
      aria-label=${label} aria-expanded=${strip === name} data-tip=${label} @click=${() => this.open(name)}>${face}</button>`
    return html`<article aria-label="PAN•FORD bass and drone generator" data-strip=${strip ?? 'Home'} ?data-mapping=${this.mapping}>
      <header>
        <div class="name"><h2>${wordmark}</h2><p>Bass &amp; drone<span> generator</span></p></div>
        <maker-plate></maker-plate>
        <div class="bank" role="group" aria-label="PAN•FORD preset">
          <button type="button" class="turn" aria-label="Previous preset" @click=${() => this.load(preset < 0 ? -1 : preset - 1)}>${icon('left', 16)}</button>
          <button type="button" class="chosen" data-opens="Presets" aria-expanded=${strip === 'Presets'} aria-label=${`Choose preset: ${recipes[preset]?.name ?? 'Your own'}`}
            @click=${() => this.open('Presets')}><i>${preset < 0 ? '––' : `0${preset + 1}`}</i><b>${recipes[preset]?.name ?? 'Your own'}</b>${icon('down', 16)}</button>
          <button type="button" class="turn" aria-label="Next preset" @click=${() => this.load(preset + 1)}>${icon('right', 16)}</button>
        </div>
        <div class="led"><span aria-hidden="true">L<br>R</span><stereo-meter compact bus="PanFord" label="PAN•FORD" .reader=${this.running ? this.meterLevels : undefined}></stereo-meter></div>
        ${opener('Views', 'Lines on the glass', html`<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M2 12h3c2.5 0 2.5-7 5-7s2 14 5 14c2 0 2-7 4-7h3"/></svg>`)}
        ${opener('Mixer', 'Level and sends', icon('sliders', 22))}
      </header>
      <div class="rim"><phrase-glass .settings=${s} .base=${this.stored} .running=${!!this.running} .playing=${this.playing} .readVoice=${this.readVoice}
        .watchVideo=${this.watchVideo} .camera=${this.camera} .status=${status} .picked=${this.picked} .only=${views[this.view]![1]} ?alone=${s.audioMixPanFordSolo >= .5} @switch-playback=${this.playback}
        @open-water=${this.home}></phrase-glass></div>
      <section class="strip" aria-label=${strip ?? 'Controls'} ?data-open=${!!strip}>
        ${!strip ? this.closed() : isGroup(strip) ? this.opened(strip) : strip === 'Mixer' ? this.mixer() : strip === 'Presets' ? this.presets() : this.lineViews()}
      </section>
    </article>`
  }
}
customElements.define('pan-ford-studio', PanFordStudio)

type Paint = (pen: CanvasRenderingContext2D, width: number, height: number) => void
/** A small still for a key. */
function print(paint: Paint, width = 150, height = 44) {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d')
  canvas.width = 2 * width
  canvas.height = 2 * height
  canvas.style.width = 'var(--print, 150px)'
  pen?.scale(2, 2)
  if (pen) paint(pen, width, height)
  return canvas
}
let crossed: HTMLCanvasElement | undefined
function crossing() {
  crossed ??= print(handoff)
  return crossed
}
function curve(pen: CanvasRenderingContext2D, s: Settings, seconds: number, width: number, height: number, only?: TraceName) {
  drawCurves(pen, phraseCurves(s, seconds, { count: 200, wet: s.audioPanFordEcho === 100 || only === 'tail' }),
    { left: 3, right: width - 3, middle: height * .62, tall: height * .5 }, { only, weave: false, thin: .7 })
}
function paintPreset(canvas: HTMLCanvasElement, patch: Partial<Settings>) {
  const pen = canvas.getContext('2d'), s = { ...defaults, ...patch, audioPanFord: 100 }
  if (!pen) return
  canvas.width = 320
  canvas.height = 84
  pen.scale(2, 2)
  curve(pen, s, s.audioPanFordBars * 2.5, 160, 42)
}

/** One scene ends and its tail runs on into the next. */
function handoff(pen: CanvasRenderingContext2D, width: number, height: number) {
  const cut = width * .4, middle = height / 2
  pen.lineWidth = 2
  for (const [from, to, y, color] of [[6, cut - 4, height - 8, '#ffac62'], [cut + 4, width - 6, height - 8, '#a3ffe4']] as const) {
    pen.beginPath()
    pen.moveTo(from, y)
    pen.lineTo(to, y)
    pen.strokeStyle = color
    pen.stroke()
  }
  pen.fillStyle = '#ffac62'
  for (let i = 0; i < 30; i++) {
    const x = cut - width * .06 + i * width * .02, tall = (middle - 8) * .93 ** i
    pen.globalAlpha = 1 - i * .028
    pen.fillRect(x, middle - 4 - tall, 2, 2 * tall)
  }
  pen.globalAlpha = 1
}
function ripples(pen: CanvasRenderingContext2D, width: number, height: number) {
  pen.lineWidth = 1.3
  for (const [i, color] of ['#a3edda', '#7ebbb3', '#5a8788'].entries()) {
    pen.beginPath()
    for (let x = 0; x <= width; x++) pen.lineTo(x, height * (.27 + i * .22) + 2.4 * Math.sin(x * .13 + i * .55))
    pen.strokeStyle = color
    pen.stroke()
  }
}
