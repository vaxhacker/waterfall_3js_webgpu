import mathStyles from './styles/math.css'
import { foundation } from './foundation'
import { LitElement, html, svg, nothing, type PropertyValues } from 'lit'
import { equations, topics, swellAt, type Reading } from '../sim/equations'
import { controls, type Settings } from '../sim/settings'
import { emit } from './fields'
import { icon } from './icons'

const tabs = ['Overview', ...topics] as const
type Tab = (typeof tabs)[number]
const highlights = new Set([
  'Travel speed',
  'Gravity',
  'Flight time',
  'Discharge',
  'Normal reflectance',
  'Stone skips',
])
const waveControls = ['pi', 'waveK', 'phase', 'harmonic', 'chaos', 'damping', 'travel'] as const

function formatReading({ label, formula, value }: Reading) {
  const digits =
    label === 'Capillary weight' ? 5 : ['N', 'n'].includes(formula) || formula.startsWith('floor(') ? 0 : 3
  const text = Math.abs(value) >= 1e7 ? value.toExponential(3) : value.toFixed(digits)
  return Number(text) === 0 ? (0).toFixed(digits) : text
}

export class LiveMath extends LitElement {
  static override properties = {
    topic: { state: true },
    settings: { attribute: false },
    base: { attribute: false },
    paused: { type: Boolean },
    time: {},
    signalTime: {},
    targetDistance: {},
    audioTick: { attribute: false },
    particles: {},
    skips: {},
  }
  declare topic: Tab
  constructor() {
    super()
    this.topic = 'Overview'
  }
  declare settings: Settings
  declare base?: Settings
  declare paused: boolean
  declare time: number
  declare signalTime?: number
  declare targetDistance?: number
  declare audioTick?: number
  declare particles: number
  declare skips: number
  private sampledAt = -Infinity
  private seconds = 0
  private table!: ReturnType<typeof equations>
  static override styles = [...foundation, mathStyles]

  protected override willUpdate(changes: PropertyValues<this>) {
    // Sample the instruments on wall time. The plot still follows every simulation update.
    const now = performance.now()
    if (
      this.paused ||
      changes.has('topic') ||
      changes.has('base') ||
      this.time < this.seconds ||
      now - this.sampledAt >= 125
    ) {
      this.sampledAt = now
      this.seconds = this.time
      this.table = equations(this.settings, this.time, this.particles, this.skips, this.signalTime, this.audioTick, this.targetDistance)
    }
  }

  private activate(topic: Tab) {
    if (topic === this.topic) return
    this.topic = topic
    this.renderRoot.querySelector('[role=tabpanel]')?.scrollTo(0, 0)
    this.renderRoot.querySelector('section')?.scrollTo(0, 0)
    const button = this.renderRoot.querySelectorAll('nav button')[tabs.indexOf(topic)] as HTMLButtonElement
    button.focus({ preventScroll: true })
    button.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  private navigate(e: KeyboardEvent) {
    const i = tabs.indexOf(this.topic)
    const step = matchMedia('(max-height:690px)').matches ? 1 : 3
    const targets: Record<string, number> = {
      Home: 0,
      End: tabs.length - 1,
      ArrowLeft: i - 1,
      ArrowRight: i + 1,
      ArrowUp: i - step,
      ArrowDown: i + step,
    }
    const target = targets[e.key]
    if (target === undefined) return
    e.preventDefault()
    this.activate(tabs[(target + tabs.length) % tabs.length]!)
  }
  private graph() {
    const s = this.settings
    // Use a stable bound, independent of the current phase of the waveform.
    const peak = (key: 'harmonic' | 'ripple' | 'swell') => (s.routes[key] ? controls[key][2] : s[key])
    const viscosity = s.routes.viscosity ? controls.viscosity[1] : s.viscosity
    const bound =
      ((((0.077 + 0.018 * peak('harmonic')) * peak('ripple')) / 100) * peak('swell')) /
      (1 + 0.61 * Math.log10(1 + viscosity))
    const extent = Math.max(0.12, Math.ceil(bound * 10) / 10)
    const wave = Array.from(
      { length: 121 },
      (_, i) => (i ? 'L' : 'M') + i * 2 + ' ' + (32 - (30 * swellAt(i / 10, this.time, s)) / extent),
    ).join(' ')
    return html`<figure>
      <figcaption>
        Surface swell <span class="scale">z = 0 · ±${Math.round(extent * 100)} cm</span>
      </figcaption>
      ${svg`<svg viewBox="0 0 240 64" preserveAspectRatio="none" role="img" aria-label="Swell along twelve metres of the pool">
        <defs><linearGradient id="fill" x2="0" y2="1"><stop stop-color="var(--aqua)" stop-opacity=".32"/><stop offset="1" stop-color="var(--aqua)" stop-opacity=".02"/></linearGradient></defs>
        <path d="M0 32h240" stroke="#ffffff40" stroke-dasharray="2 2"/>
        <path d=${wave + ' L240 64 H0 Z'} fill="url(#fill)"/>
        <path d=${wave} stroke="var(--aqua)" stroke-width="1.5" vector-effect="non-scaling-stroke" fill="none"/>
      </svg>`}
    </figure>`
  }
  private tuning() {
    const s = this.settings
    return html`<details>
      <summary>Tune waves</summary>
      <p>θ = π′/π · (kx − ωt + φ + m sin ψ)</p>
      <p>π′ changes the cycles of swells, sway and distortions. Projection stays fixed.</p>
      ${waveControls.map((key) => html`<flow-slider .amounts=${s.routeAmounts[key]} .ranges=${s.routeRanges[key]} .sources=${s} .mask=${s.routes[key] ?? 0} .param=${key} .value=${s[key]}></flow-slider>`)}
      <button @click=${() => emit(this, 'tune', { pi: Math.PI })}>Restore π</button>
    </details>`
  }
  protected override render() {
    const overview = this.topic === 'Overview'
    const rows =
      this.topic === 'Overview'
        ? Object.values(this.table)
            .flat()
            .filter((r) => highlights.has(r.label))
        : this.table[this.topic]
    return html`<section class="glass">
      <header>
        <h2>${icon('math', 18)}Live equations</h2>
        <b>${this.seconds.toFixed(3)} s</b>
      </header>
      <nav role="tablist" aria-label="Equation topics" @keydown=${this.navigate}>
        ${tabs.map(
          (tab, i) =>
            html`<button
              role="tab"
              aria-selected=${tab === this.topic}
              tabindex=${tab === this.topic ? 0 : -1}
              id="topic-${i}"
              aria-controls="readings"
              @click=${() => this.activate(tab)}
            >
              ${tab}
            </button>`,
        )}
      </nav>
      <div role="tabpanel" tabindex="0" id="readings" aria-labelledby="topic-${tabs.indexOf(this.topic)}">
        ${overview || this.topic === 'Waves' ? this.graph() : nothing}
        ${this.topic === 'Waves' ? this.tuning() : nothing}
        <dl class=${overview ? 'summary' : ''}>
          ${rows.map(
            (row) =>
              html`<div>
                <dt>${row.label}</dt>
                <dd class="reading"><b>${formatReading(row)}</b> <span>${row.unit}</span></dd>
                ${overview ? nothing : html`<dd class="formula">${row.formula}</dd>`}
              </div>`,
          )}
        </dl>
        ${overview ? html`<p>Open Waves to tune π, phase and damping.</p>` : nothing}
      </div>
    </section>`
  }
}
customElements.define('live-math', LiveMath)
