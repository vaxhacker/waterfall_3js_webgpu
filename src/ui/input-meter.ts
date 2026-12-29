import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { html, LitElement, nothing, svg, type PropertyValues } from 'lit'
import type { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { signalMeter, signalPercent } from '@waterfallsim/studio/ui/signal-meter'
import styles from './styles/input-meter.css'
import '@waterfallsim/studio/ui/chain-lane'

// The −120 dB text floor corresponds to amplitude 10⁻⁶. The bars span only −90 to
// 0 dB, so a −96 dB input still prints a number with an empty bar. Halfway along a
// bar is −45 dB, about 0.56% amplitude.
const db = (v: number) => v > 1e-6 ? amplitudeDb(v) : -120
const reading = (value: number) => value <= -120 ? '−∞' : String(Math.round(value))
const position = (level: number) => Math.max(0, Math.min(100, ((level + 90) / 90) * 100))

/** A passive, compact scope. Meter updates render this component alone,
 * never the connection form or the window. */
export class InputMeter extends LitElement {
  static override properties = {
    passive: { type: Boolean }, chain: { attribute: false }, settings: { attribute: false }, session: { attribute: false },
    paused: { type: Boolean }, bands: { type: Boolean }, compression: { type: Boolean }, folded: { type: Boolean },
  }
  static override styles = [...foundation, styles]
  declare passive: boolean
  declare chain: Sidechain
  declare settings: Settings
  declare session?: unknown
  declare paused: boolean
  declare folded: boolean
  declare bands: boolean
  declare compression: boolean
  private hold = 0
  private rms = 0
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly trail = new Float32Array(52)
  private phase = 0
  private release: (() => void) | undefined

  constructor() {
    super()
    new VisibleMeter(this, 50, () => !this.folded && !!(this.chain?.mode || this.chain?.test), () => this.read())
  }
  private visibility = () => { if (document.hidden) this.stop() }
  override connectedCallback() {
    super.connectedCallback()
    document.addEventListener('visibilitychange', this.visibility)
  }
  override disconnectedCallback() {
    document.removeEventListener('visibilitychange', this.visibility)
    this.stop()
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (this.folded || changes.has('session') || (changes.has('bands') && !this.bands)) this.stop()
    if (changes.has('session')) {
      this.trail.fill(0)
      this.hold = this.rms = 0
    }
  }
  private stop() {
    if (!this.passive) this.chain?.releaseMeter()
    this.release?.()
    this.release = undefined
  }
  private read() {
    const c = this.chain
    // A passive copy follows the existing detector. It must never open a
    // second audio tap, advance a test or retire the editor’s meter.
    if (!this.passive) {
      if (this.bands && !this.release && c.mode && (!c.test || c.mode === 'Water')) this.release = c.watchLanes()
      const raw = c.incoming
      this.rms = raw?.rms ?? 0
      this.hold = Math.max(this.hold, raw?.peak ?? 0)
      c.test?.sample(this.settings, performance.now() / 1000)
    }
    this.trail.copyWithin(0, 1)
    this.trail[this.trail.length - 1] = (c.test ?? c).level
    this.phase += 0.05
    this.requestUpdate()
  }
  private spray(value: number) {
    const time = this.reduced.matches ? 0 : this.phase
    return html`<svg viewBox="0 0 150 76" role="img" aria-label="Silent spray preview">
      <path class="pool" d="M6 66 Q48 65 67 67 T144 66"/>
      ${Array.from({ length: 40 }, (_, i) => {
        const age = (i * 0.618 + time * 1.4) % 1
        const speed = 0.35 + 0.65 * ((17 * i) % 29) / 29
        const offset = (i % 2 ? 1 : -1) * (0.25 + 0.75 * Math.cos(2.3 * i) ** 2)
        const x = 75 + offset * (4 + 63 * age * Math.sqrt(value))
        // The path 4a(1−a) peaks halfway through a hop. Quadrupling the level
        // doubles the added spread in x and quadruples the added height.
        const y = 65 - (3 + 57 * value) * speed * 4 * age * (1 - age)
        return svg`<circle cx=${x} cy=${y} r=${0.8 + speed} opacity=${0.25 + value * 0.75}/>`
      })}
    </svg>`
  }
  private status(raw: number, processed: number, floor: number, level: number) {
    const c = this.chain
    if (c.suspended) return 'Input clock suspended'
    if (this.paused && (!c.test || c.testing === 'Water')) return 'Paused · detector held'
    if (raw < -100) return 'No signal · check the source'
    if (this.hold >= 1 && c.testing !== 'Water' && (c.testing || c.mode !== 'Water')) return 'Peak at full scale · lower source level'
    if (processed < this.settings.chainGate) return 'Below floor · check trim and cuts'
    if (processed < floor && !level) return 'Below trigger threshold'
    if (level >= 0.995) return 'Detector full · lower input trim'
    if (!this.settings.chainDepth) return 'Depth zero · Glue can still respond'
    return c.test ? 'Silent test · isolated spray' : 'Detector receiving signal'
  }
  protected override render() {
    const c = this.chain
    if (!c) return nothing
    const s = this.settings, test = c.test, source = test ?? c
    const raw = db(this.rms), processed = db(source.input)
    const threshold = s.chainAdsr ? Math.max(s.chainGate, s.chainThreshold) : s.chainGate
    const water = (c.testing ?? c.mode) === 'Water'
    const motion = source.level * s.chainDepth
    const trace = Array.from(this.trail, (n,i) => i * 3 + ',' + (33 - 30 * n)).join(' ')
    const phase = s.chainAdsr ? source.stage : 'Follow'
    // Followers mutate in place. Give the nested Lit meter a new input
    // each tick so its bars track the levels even on a stable connection.
    const bands = { mode: c.testing ?? c.mode, lanes: source.lanes, pickup: test ? undefined : c.pickup }
    const idle = !c.mode && !test
    const status = idle ? 'Ready for input · silent analysis' : this.status(raw, processed, threshold, source.level)
    return html`<div class="screen" aria-live="off">
      <div class="meters">
        ${this.passive ? nothing : html`<div class="row">
          <span>${water ? 'Energy' : 'Incoming'}</span><span class="level">
            <meter aria-label="${water ? 'Incoming energy' : 'Incoming level in dBFS'}" min="-90" max="0" .value=${raw}></meter>
            <i class="peak" style=${'left:' + position(db(this.hold)) + '%'}></i>
          </span><span>${water ? Math.round(100 * this.rms) + '%' : reading(raw) + ' dB'}</span>
        </div>`}
        <div class="row">
          <span>Detector</span><span class="level">
            <meter aria-label="Detector input in dB" id="input" min="-90" max="0" .value=${processed}></meter>
            <i style=${'left:' + position(threshold) + '%'}></i>
          </span><span>${reading(processed)} dB</span>
        </div>
        <div class="row">
          <span>Envelope</span>${signalMeter('Sidechain level', source.level, 'signal')}
          <span>${signalPercent(source.level)}</span>
        </div>
        ${this.compression ? html`<div class="row reduction">
          <span>Reduction</span><meter aria-label="Input gain reduction" min="0" max="30" .value=${source.reduction}></meter>
          <span>${source.reduction.toFixed(1)} dB</span>
        </div>` : nothing}
        <div class="stats">
          ${this.passive ? nothing : html`<button ?disabled=${idle} aria-label="Reset peak hold" aria-description="Clear the highest incoming level measured since the last reset or source change." @click=${() => { this.hold = 0; this.requestUpdate() }}>
            Peak ${water ? Math.round(100 * this.hold) + '%' : reading(db(this.hold)) + ' dB'} ↺
          </button>`}
          <span>${s.chainAdsr ? 'Trigger' : 'Floor'} ${threshold} dB</span>
          <span>${phase} · Motion ${motion > 0 ? '+' : ''}${motion.toFixed(1)}%</span>
        </div>
      </div>
      <div class="trace">
        ${test ? this.spray(source.level) : html`<svg viewBox="0 0 154 36" preserveAspectRatio="none" aria-hidden="true">
          <path class="guides" d="M0 3H154 M0 18H154 M0 33H154"/>
          <polyline points=${trace}/>
        </svg>`}
        <span>${test ? 'Spray preview' : 'Envelope · 2.6 s'}</span>
      </div>
      ${this.passive ? nothing : html`<span class="status">${status}</span>`}
      ${this.bands && !idle && (!this.passive || source.lanes) ? html`<chain-meters .chain=${bands}
        .adsr=${!!s.chainAdsr}></chain-meters>` : nothing}
    </div>`
  }
}
customElements.define('input-meter', InputMeter)
