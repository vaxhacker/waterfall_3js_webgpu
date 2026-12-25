import { html, nothing, type PropertyValues, type TemplateResult } from 'lit'
import type { WfReading } from '../sim/wf2080'
import { wf2080Card } from '../sim/wf2080-card'
import './sample-card'
import { barsOf, soundOf, wf2080, wfLayerKeys, wfSounds, type Wf2080Key } from '../sim/wf2080-design'
import { logarithmicDial } from '../sim/dials'
import { busAudible } from '../sim/mixer'
import { controls, defaults, type Settings } from '../sim/settings'
import { sliderLabel } from './catalog'
import './company-seal'
import { emit } from './events'
import { InstrumentPanel } from './instrument-panel'
import './maker-mark'
import { monitorStatus } from './monitor-status'
import { VisibleMeter } from './visible-meter'
import { layerRows, pageOf, paintWf2080, wfPages, wfScreen, type WfPage } from './wf2080-pages'
import styles from './styles/wf2080.css'

const faders = [
  { title: 'Tone', keys: [['audioWf2080Bright', 'Dark–Bright']] },
  { title: 'Swell', keys: [['audioWf2080Attack', 'Attack'], ['audioWf2080Release', 'Release'], ['audioWf2080Bloom', 'Bloom']] },
  { title: 'Motion', keys: [['audioWf2080Sweep', 'Sweep'], ['audioWf2080Speed', 'Speed'], ['audioWf2080Drift', 'Drift']] },
  { title: 'Space', keys: [['audioWf2080Ensemble', 'Ensemble'], ['audioWf2080Width', 'Width']] },
  { title: 'Chord', keys: [['audioWf2080Hold', 'Length']] },
] as const satisfies readonly { title: string; keys: readonly (readonly [Wf2080Key, string])[] }[]

const short: Partial<Record<Wf2080Key, string>> = {
  audioWf2080: 'Volume',
  ...Object.fromEntries(faders.flatMap(({ keys }): (readonly [Wf2080Key, string])[] => [...keys])),
  ...Object.fromEntries(wfLayerKeys.map((key, i) => [key, `Layer ${i + 1}`])),
  audioWf2080Bright: 'Bright',
}
const pictures: Record<WfPage, string> = {
  Tone: 'Show how dark or bright each layer is.',
  Swell: 'Show how notes swell and fade.',
  Motion: 'Show how the sound moves over a minute.',
  Chord: 'Show the chords and the one playing now.',
}

function fraction(key: Wf2080Key, value: number) {
  const [, min, max] = controls[key]
  return logarithmicDial(key) ? Math.log(value / min) / Math.log(max / min) : (value - min) / (max - min)
}

function ear(side: 'left' | 'right', sticker: TemplateResult) {
  return html`<div class="ear ${side}" aria-hidden="true">
    <i class="screw"></i><i class="screw"></i>${sticker}
  </div>`
}

/** WF-2080: a rack synthesizer that plays a drone, strings or both. */
export class Wf2080Studio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    base: { attribute: false }, chosen: { state: true }, mapped: { state: true }, page: { state: true }, layer: { state: true }, phone: { state: true }, heard: { state: true }, waking: { state: true },
  }
  declare base?: Settings
  /** The last dial touched, which the Value wheel turns. Never Sound: a wheel
   * would run through the three in a blink. */
  private declare chosen: Wf2080Key
  /** The last control touched, Sound included, which the strip maps. */
  private declare mapped: Wf2080Key
  private declare page: WfPage
  private declare layer: number
  private declare phone: boolean
  /** What the voice reports, as one text that changes only with the picture. */
  private declare heard: string
  /** Pressed while the app's sound was off: lit until it runs. */
  private declare waking: boolean
  private wakeTimer = 0
  private startedAt = -Infinity
  private readonly fit = new ResizeObserver(([entry]) => {
    // Below this the VALUE wheel leaves the rack and the layer keys cover the screen.
    if (entry?.contentRect.width) this.phone = entry.contentRect.width < 618
  })

  constructor() {
    super()
    this.chosen = this.mapped = 'audioWf2080Bright'
    this.page = 'Tone'
    this.layer = 0
    this.phone = false
    this.heard = ''
    this.waking = false
    this.addEventListener('tune', event => this.switchOn((event as CustomEvent<Partial<Settings>>).detail, 'audioWf2080', 'audioMixWf2080Mute'))
    new VisibleMeter(this, 120, () => !!(this.running && this.settings.audioWf2080), () => { this.heard = this.report() })
  }
  private releaseCard?: () => void
  override connectedCallback() {
    super.connectedCallback()
    this.releaseCard = wf2080Card.watch(() => this.requestUpdate())
    if (this.hasUpdated) this.watchSize()
  }
  override disconnectedCallback() {
    this.releaseCard?.()
    this.fit.disconnect()
    clearTimeout(this.wakeTimer)
    this.waking = false
    super.disconnectedCallback()
  }
  protected override firstUpdated() { this.watchSize() }
  private watchSize() {
    const rack = this.renderRoot.querySelector('article')
    if (rack) this.fit.observe(rack)
  }
  private get voice() { return this.readVoice?.() as WfReading | undefined }
  private report() {
    const voice = this.voice
    return voice ? `${voice.state} ${voice.sound} ${voice.bar}` : ''
  }
  /** What keeps the WF-2080 from being heard, or nothing. */
  private get blocked() { return monitorStatus(this.settings, this.running || this.waking, 'Wf2080', 'Strip') }
  private get status() {
    const s = this.settings, { blocked } = this
    if (blocked) return blocked === 'Audio off or paused' ? 'Press a sound' : blocked
    if (!s.audioWf2080) return s.routes.audioWf2080 ? 'Volume at zero' : 'Press a sound'
    if (this.heard.startsWith('unavailable')) return 'No sound here'
    return ''
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    this.followVolume('audioWf2080', (this.base ?? this.settings).audioWf2080)
    if (this.running) this.waking = false
  }
  protected override updated() {
    const canvas = this.renderRoot.querySelector('canvas')
    if (!canvas) return
    const s = this.settings, keys = [...Object.keys(wf2080.defaults) as Wf2080Key[], 'audioRoot', 'audioTempo'] as const
    const bar = Number(this.heard.split(' ')[2] ?? 0), { page, layer, status, phone } = this
    const local = [2, 3].map(i => wf2080Card.playing(i - 2)?.name)
    const picture = [page, layer, status, phone, ...local, page === 'Chord' && bar, ...keys.map(key => s[key])].join()
    if (picture === this.painted) return
    this.painted = picture
    paintWf2080(canvas, { page, layer, status, bar, settings: s, sound: soundOf(s), local }, phone)
  }
  private painted = ''

  private choose(key: Wf2080Key) {
    this.chosen = this.mapped = key
    this.page = pageOf[key] ?? this.page
    const layer = wfLayerKeys.indexOf(key as (typeof wfLayerKeys)[number])
    if (layer >= 0) this.layer = layer
  }
  private readonly take = (event: Event) => {
    const spot = event.composedPath().find((el): el is HTMLElement => el instanceof HTMLElement && !!el.dataset.key)
    if (spot) this.choose(spot.dataset.key as Wf2080Key)
  }
  /** Play this sound now, whatever kept it from being heard, over the sounds
   * already there. Press the lit one again to switch it off. */
  private press(index: number, clicks: number) {
    // The browser can recognize a double click even if a long paint delayed its delivery.
    if (clicks > 1) return
    const s = this.settings, on = !this.blocked && s.audioWf2080 > 0
    this.mapped = 'audioWf2080Sound'
    if (on && Math.round(s.audioWf2080Sound) === index) {
      // Keep the short guard for two independent taps as well.
      if (performance.now() - this.startedAt > 600) {
        this.tune({ ...this.switchOff('audioWf2080', 'audioMixWf2080Mute'), audioMixWf2080Solo: 0 })
      }
      return
    }
    this.startedAt = performance.now()
    this.tune({
      audioWf2080Sound: index,
      ...this.bringBack('audioWf2080', 'audioMixWf2080Mute', wfSounds[index]!.name),
      ...(s.audioMixWf2080Mute ? { audioMixWf2080Mute: 0 } : {}),
      // With another strip on Solo, join it.
      ...(busAudible({ ...s, audioMixWf2080Mute: 0 }, 'Wf2080') ? {} : { audioMixWf2080Solo: 1 }),
      ...(s.audioMixWf2080Dry > -60 ? {} : { audioMixWf2080Dry: 0 }),
      ...(s.audioLevel ? {} : { audioLevel: defaults.audioLevel }),
      ...(Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= .5 ? { audioTapeASolo: 0, audioTapeBSolo: 0 } : {}),
    })
    if (this.running || this.waking) return
    this.waking = true
    clearTimeout(this.wakeTimer)
    this.wakeTimer = window.setTimeout(() => { this.waking = false }, 2000)
    emit(this, 'wake-voice', 'Wf2080')
  }
  /** Bars in a chord at a length of 1, where chords change. */
  private count(key: Wf2080Key) { return key === 'audioWf2080Hold' && soundOf(this.settings).bars || undefined }
  private words(key: Wf2080Key) {
    const s = this.settings
    if (key === 'audioWf2080Bright') {
      const value = Math.round(s[key])
      return value ? `${value < 0 ? 'Dark' : 'Bright'} ${Math.abs(value)}` : 'Middle'
    }
    if (key !== 'audioWf2080Hold') return
    const bars = barsOf(soundOf(s), s)
    return bars ? `${bars} bar${bars > 1 ? 's' : ''}` : 'Held'
  }

  private spot(key: Wf2080Key, label: string, kind: string, style = '', hint?: string) {
    return html`<div class=${kind} data-key=${key} style=${style || nothing} ?data-mapped=${!!this.settings.routes[key]}>
      <flow-slider .param=${key} .label=${label} .rotary=${kind.includes('knob')} .compact=${true} .direct=${true} .mask=${0}
        .text=${this.words(key)} .count=${this.count(key)} .hint=${hint}
        .value=${this.settings[key]}></flow-slider></div>`
  }
  private fader(key: Wf2080Key, label: string) {
    return html`<div class="fader" style=${`--at:${fraction(key, this.settings[key]).toFixed(4)}`}>
      <i class="slot"></i><i class="ticks"></i>${this.spot(key, label, 'reach')}<i class="cap"></i></div>`
  }
  private lit(label: string, on: boolean, press: () => void, name: string, tip: string) {
    return html`<button type="button" class="key" aria-pressed=${on} aria-label=${name} data-tip=${tip} @click=${press}><span>${label}</span><i></i></button>`
  }

  protected override render() {
    const { settings: s, chosen, mapped, page, layer, phone } = this, screen = wfScreen(phone), rows = layerRows(screen.height, screen.width)
    const playing = s.audioWf2080 && !this.blocked ? Math.round(s.audioWf2080Sound) : -1, name = sliderLabel(chosen), strip = sliderLabel(mapped), touched = short[chosen]!
    const part = (dots: number, of: number) => `${(100 * dots / of).toFixed(2)}%`
    const wave = (i: number) => wf2080Card.playing(i - 2)?.name ?? soundOf(s).layers[i]!.wave
    const sounds = html`<div class="sounds" role="group" aria-label="Sound" data-setting="audioWf2080Sound">${wfSounds.map(({ name, hint }, i) => html`<button type="button" class="sound"
          aria-pressed=${i === playing} data-tip=${hint} aria-description=${`${hint} Press again to turn it off.`} @click=${(e: MouseEvent) => this.press(i, e.detail)}>${name}</button>`)}</div>`
    return html`<article aria-label="WF-2080" ?data-phone=${phone} @focusin=${this.take} @pointerdown=${this.take} @tune=${this.take}>
      ${ear('left', html`<maker-mark class="sticker stripes"></maker-mark>`)}
      <section class="unit main">
        <header>
          <maker-mark></maker-mark>
          <h1 aria-label="Waterfall 2080 synthesizer module">
            <svg viewBox="4 3 232 36" aria-hidden="true"><g transform="skewX(-13) translate(11 0)"><path d="M3.5 5V34.5H36.5V5M20 13V34M50.5 37V8.5H74M50.5 22H70M80 22H92M99 8.5H122.5V21.5H102.5V34.5H127M135.5 8.5H156.5V34.5H135.5ZM168.5 8.5H187.5V34.5H168.5ZM168.5 21.5H187.5M199.5 8.5H219V34.5H199.5Z"/></g></svg>
            <span aria-hidden="true">Waterfall 2080 synthesizer module</span>
          </h1>
          <em>Drones ${phone ? html`<br>` : nothing}&amp; strings</em>
        </header>
        ${phone ? sounds : nothing}
        <div class="glass">
          <canvas role="img" aria-label=${`${soundOf(s).name}. ${this.status || `${page} page`}`} style=${`aspect-ratio:${screen.width}/${screen.height}`}></canvas>
          ${wfLayerKeys.map((key, i) => this.spot(key, `Layer ${i + 1} level`, 'layer',
            `left:${part(rows.from, screen.width)};top:${part(rows.top + i * rows.row, screen.height)};width:${part(rows.reach, screen.width)};height:${part(rows.row, screen.height)}`))}
        </div>
        <div class="pages" role="group" aria-label="Display pages">${wfPages.map((title, i) =>
          this.lit(`F${i + 1}`, title === page, () => { this.page = title }, `${title} page`, pictures[title]))}</div>
        <div class="volume">${this.spot('audioWf2080', 'Volume', 'knob')}<i class="dial-ticks" aria-hidden="true"></i></div>
        <i class="vents"></i>
        <div class="value">
          <span class="ink" aria-hidden="true">Value: ${touched}</span>
          ${this.spot(chosen, `Value · ${name}`, 'knob', '', `Turns the dial you touched last: ${touched}. Arrow keys move it one step.`)}
        </div>
        <fieldset class="layers">
          <legend>Layer</legend>
          ${wfLayerKeys.map((key, i) => html`<button type="button" class="pad" aria-label=${`Layer ${i + 1}, ${wave(i)}`}
            aria-pressed=${i === layer} data-tip=${`Pick layer ${i + 1}, ${wave(i)}. Value then sets how loud it is.`} @click=${() => this.choose(key)}>${i + 1}</button>`)}
        </fieldset>
      </section>
      ${ear('right', html`<company-seal class="sticker"></company-seal>`)}
      ${ear('left', html`<span class="sticker inspection">QC<small>Passed</small></span>`)}
      <section class="unit controls">
        ${phone ? nothing : sounds}
        ${faders.map(({ title, keys }) => html`<fieldset class="bank ${title.toLowerCase()}" style=${`--count:${keys.length}`}>
          <legend>${title}</legend>${keys.map(([key, label]) => this.fader(key, label))}</fieldset>`)}
        <div class="strip" role="group" aria-label=${`Mapping and pin for ${strip}`}><strong>${strip.replace(/^WF-2080 /, '')}</strong>${this.routing(mapped, strip)}</div>
      </section>
      ${ear('right', html`<maker-mark class="sticker blue"></maker-mark>`)}
    </article>
    <sample-card .card=${wf2080Card} purpose="Loop WAVs in layers 3 and 4"></sample-card>`
  }
}
customElements.define('wf2080-studio', Wf2080Studio)
