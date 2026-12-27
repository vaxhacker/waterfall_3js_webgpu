import { html, type PropertyDeclarations, type PropertyValues } from 'lit'
import { busAudible, noSignal, type MeterReader } from '../sim/mixer'
import { fireSound, fireTakes } from '../sim/fire-sound'
import { FireHistory } from './fire-history'
import { badge, panes } from './fire-glass'
import { HeldSettings } from './held-value'
import { InstrumentPanel } from './instrument-panel'
import './stereo-meter'
import styles from './styles/fire-studio.css'

const programs = {
  ...fireTakes,
  'Gas lantern': { audioFlame: 33, audioTimber: 0, audioEmbers: 0, audioFireRate: .55, audioFireWidth: 0 },
  'Split oak': { audioFlame: 8, audioTimber: 78, audioEmbers: 12, audioFireRate: 1.3, audioFireWidth: 16 },
  'Spark shower': { audioFlame: 5, audioTimber: 0, audioEmbers: 75, audioFireRate: 2.35, audioFireWidth: 96 },
} satisfies Record<string, typeof fireSound.defaults>

const fields = Object.keys(fireSound.controls) as (keyof typeof fireSound.controls)[]
const recipes = Object.entries(programs).map(([name, patch]) => ({
  name, patch, description: fields.map(key => {
    const [label, , , , unit] = fireSound.controls[key]
    return `${label} ${patch[key]}${unit}`
  }).join(' · '),
}))

const meterTip = 'Dry FireSound peaks after effects, pan and dry gain. Sends and Master are separate.'
const trailTip = 'Three seconds of dry peaks. Left is above the line and right is below. Gaps can be silence or missed readings.'
const levels = ['audioFlame', 'audioTimber', 'audioEmbers'] as const
const strokes = Array.from({ length: 15 }, (_, i) => `M${(i - 7) * 20} 4v12`).join('')
const ticks = Array.from({ length: 11 }, (_, i) => html`<i style=${`bottom:${i * 10}%`}></i>`)

/** The three panes are the FireSound strip’s source faders. They never light a
 * scene fire, open an audio context or start a second event clock. */
export class FireStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties: PropertyDeclarations = { meterLevels: { attribute: false }, scene: { attribute: false } }
  declare meterLevels?: MeterReader
  declare scene?: object

  private grip?: { id: number, input: HTMLInputElement, key: keyof typeof panes, value: number, cancelled: boolean, released?: boolean }
  private readonly held = new HeldSettings(this)
  private readonly history = new FireHistory()
  private readonly peaks: MeterReader = id => {
    const reading = this.meterLevels?.(id) ?? noSignal
    this.history.sample(reading)
    return reading
  }

  override disconnectedCallback() {
    delete this.grip
    this.history.clear()
    super.disconnectedCallback()
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    // The old thumb can keep sending input until release. Neither it nor
    // Escape should write the previous scene's level into this one.
    if (changed.has('scene') && this.grip) {
      this.grip.cancelled = true
      this.held.end(this.grip.key)
    }
  }

  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('running') || changed.has('meterLevels')) this.history.clear()
  }

  private status() {
    const s = this.settings
    if (!this.running) return 'Audio off or paused'
    if (!this.outputs.destination) return this.outputs.muteReason()
    if (s.audioMixFireMute >= .5) return 'FireSound strip muted'
    if (!busAudible(s, 'Fire')) return 'Another strip soloed'
    if (!levels.some(key => s[key])) return 'Raise a layer'
    if (Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= .5) return 'Return soloed'
    if (s.audioMixFireDry <= -60) {
      return Math.max(s.audioMixFireTapeA, s.audioMixFireTapeB) <= -60
        ? 'Dry and sends off' : 'Dry off · check sends'
    }
    return this.meterLevels ? '' : 'Meter unavailable'
  }

  private begin(event: PointerEvent, key: keyof typeof panes) {
    if (!event.isPrimary || event.button !== 0) return
    const input = event.currentTarget as HTMLInputElement
    // Not the value an LFO has it at.
    this.grip = { id: event.pointerId, input, key, value: this.own[key], cancelled: false }
  }

  private end(event: Event) {
    const grip = this.grip
    if (!grip || grip.input !== event.currentTarget) return
    if (event instanceof PointerEvent && grip.id !== event.pointerId) return
    if (grip.released) {
      // A new key can arrive before the timer for the old thumb.
      if (event instanceof KeyboardEvent) delete this.grip
      return
    }
    if (event instanceof KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
    } else if (grip.cancelled) {
      // Firefox can send one final input after pointerup. Keep ignoring this
      // thumb through the release, without clearing a newer drag.
      grip.released = true
      setTimeout(() => { if (this.grip === grip) delete this.grip }, 0)
      return
    } else {
      delete this.grip
      if (event.type !== 'pointercancel') return
    }
    if (grip.cancelled) return
    if (this.own[grip.key] !== grip.value) this.tune({ [grip.key]: grip.value })
    this.held.end(grip.key)
    // The browser's native thumb can keep capturing input after Escape.
    // Ignore that pointer until release, even if it leaves the glass.
    grip.cancelled = true
  }

  private setLevel(key: keyof typeof panes, event: Event, shown: number) {
    const input = event.currentTarget as HTMLInputElement
    if (this.grip?.cancelled && this.grip.input === input) input.valueAsNumber = shown
    else {
      this.held.move(key, input.valueAsNumber)
      this.tune({ [key]: input.valueAsNumber })
    }
  }

  private layer(key: keyof typeof panes) {
    const [label, min, max, step, unit] = fireSound.controls[key]
    const value = this.held.value(key, this.settings[key])
    const text = Math.round(value) + unit
    const heat = (value - min) / (max - min)
    const tip = `${fireSound.advice[key]} Drag up on the glass to raise the level. Home silences this layer. Escape cancels a drag.`
    return html`<div class="layer">
      <label for=${key} data-tip=${tip}>${label}</label>
      <div class="glass-pane" style=${`--heat:${heat}`}>
        <svg viewBox="0 0 132 160" aria-hidden="true">${panes[key]}</svg>
        <div class="scale" aria-hidden="true">${ticks}<span class="index"></span></div>
        <input type="range" id=${key} data-setting=${key} min=${min} max=${max} step=${step}
          aria-label=${label} aria-description=${tip} aria-valuetext=${text} aria-orientation="vertical"
          .value=${String(value)}
          @pointerdown=${(e: PointerEvent) => { this.held.press(e, key, value); this.begin(e, key) }} @pointerup=${this.end} @pointercancel=${this.end}
          @lostpointercapture=${this.end} @blur=${this.end} @keydown=${(e: KeyboardEvent) => { this.held.key(e, key, value); this.end(e) }}
          @input=${(e: Event) => this.setLevel(key, e, value)} />
      </div>
      <precise-value .param=${key} .label=${label} .value=${value} .text=${text}></precise-value>
      ${this.routing(key)}
    </div>`
  }

  protected override render() {
    const s = this.settings
    const status = this.status()
    return html`<section class="case" aria-label="Fire sounds">
      <header>
        <h2>${badge}Fire<em>Sound</em></h2>
        <preset-picker instant compact subject="Fire sounds" .recipes=${recipes} .settings=${s}></preset-picker>
      </header>
      <div class="body">
        <div class="layers" role="group" aria-label="Fire layers">
          ${levels.map(key => this.layer(key))}
        </div>
        <div class="side pace">
          ${this.dial('audioFireRate', fireSound.controls.audioFireRate[0])}
          <svg viewBox="0 0 100 20" aria-hidden="true">
            <path d="M0 10H100"/>
            <path d=${strokes} transform=${`translate(50 0) scale(${1 / s.audioFireRate} 1)`} vector-effect="non-scaling-stroke"/>
          </svg>
          <span data-tip="Closer marks mean faster flutter and more frequent pops and sparks. The intervals vary.">All three layers</span>
        </div>
        <div class="side spread">
          ${this.dial('audioFireWidth', fireSound.controls.audioFireWidth[0])}
          <svg viewBox="0 0 100 20" aria-hidden="true">
            <path d="M1 10H99M1 6v8M99 6v8"/>
            <path d=${`M${50 - s.audioFireWidth * .45} 6h${s.audioFireWidth * .9}v8H${50 - s.audioFireWidth * .45}Z`} fill="currentColor"/>
            <path d="M50 1v18"/>
          </svg>
          <span>${s.audioTimber || s.audioEmbers ? 'Pops and sparks' : 'Add pops or sparks'}</span>
        </div>
      </div>
      <footer>
        <div class="guide">
          <span class="gesture">↕ Drag the glass to mix</span>
          <span class="status" role="status" ?data-ready=${!status}>${status || 'Audio running'}</span>
        </div>
        <div class="peaks" role="group" aria-label="FireSound dry peaks" aria-description=${meterTip} data-tip=${meterTip}>
          <b>Dry</b>
          <div class="trail" data-tip=${trailTip}>${this.history.view}</div>
          <span class="ears" aria-hidden="true">L<br/>R</span>
          <stereo-meter graduated bus="Fire" label="FireSound dry" .reader=${this.running && this.meterLevels ? this.peaks : undefined}></stereo-meter>
        </div>
      </footer>
    </section>`
  }
}
customElements.define('fire-studio', FireStudio)
