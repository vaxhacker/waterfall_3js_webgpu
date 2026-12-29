import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { tabIndexFor } from '@waterfallsim/studio/ui/tab-keys'
import mathStyles from './styles/math.css'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import { equations, topics, type Reading, type Topic } from '@waterfallsim/studio/scene/equations'
import { PaceClocks, type PatternShifts } from '@waterfallsim/studio/scene/pace-clocks'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { formulaLine } from '@waterfallsim/studio/ui/formula-line'
import '@waterfallsim/studio/ui/live-plot'
import { mathFigures, splashPace, type MathFrame } from '@waterfallsim/studio/ui/math-figures'
import { ReadingHistory } from '@waterfallsim/studio/ui/reading-trace'
import { emit } from '@waterfallsim/studio/ui/events'
import { icon } from '@waterfallsim/studio/ui/icons'

const tabs = ['Overview', ...topics] as const
type Tab = (typeof tabs)[number]
const highlights = new Set([
  'Travel speed',
  'Gravity',
  'Flight time',
  'Time down the rock',
  'Discharge',
  'Normal reflectance',
  'Stone skips',
])
interface Tuning { readonly name: string, readonly keys: readonly Parameter[], readonly about: readonly string[] }
const tunings: Partial<Record<Tab, Tuning>> = {
  Waves: {
    name: 'Tune waves',
    keys: ['pi', 'waveK', 'phase', 'harmonic', 'chaos', 'damping', 'travel'],
    about: [
      'θ = π′/π · (kx − ωt + φ + m sin ψ)',
      'π′ changes the cycles of swells, sway and distortions. Projection stays fixed.',
    ],
  },
  Combustion: { name: 'Tune the glow', keys: ['warmth', 'coreBoost', 'coalHeat'], about: [] },
  Space: {
    name: 'Tune the Julia set',
    keys: ['julia', 'juliaX', 'juliaY', 'orbitFold', 'orbitCubic'],
    about: ['Julia mix above 0 shows it in the lens.'],
  },
}
const storageKey = 'cascade.math.wide'
function readWide() {
  try {
    return localStorage.getItem(storageKey) === '1'
  } catch {
    return false
  }
}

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
    swell: { attribute: false },
    paces: { attribute: false },
    flights: { attribute: false },
    signalTime: {},
    targetDistance: {},
    audioTick: { attribute: false },
    particles: {},
    skips: {},
    wide: { type: Boolean, reflect: true },
  }
  declare topic: Tab
  /** Room for two figures side by side. Kept for the next visit. */
  declare wide: boolean
  constructor() {
    super()
    this.topic = 'Overview'
    this.wide = readWide()
  }
  declare settings: Settings
  declare base?: Settings
  declare paused: boolean
  declare time: number
  declare swell?: readonly number[]
  declare paces?: PatternShifts
  declare flights?: number
  declare signalTime?: number
  declare targetDistance?: number
  declare audioTick?: number
  declare particles: number
  declare skips: number
  private sampledAt = -Infinity
  private seconds = 0
  private table!: ReturnType<typeof equations>
  private frame!: MathFrame
  /** It follows once for each picture of the page. */
  private readonly splash = new PaceClocks(splashPace, 1)
  private readonly history = new ReadingHistory()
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
      this.table = equations(this.settings, this.time, this.particles, this.skips, this.signalTime, this.audioTick, this.targetDistance, this.swell, this.paces)
      this.history.add(this.time, topics.flatMap((topic) =>
        this.table[topic].map((row) => [topic + row.label, row.value] as const)))
    }
    this.splash.follow(this.settings, this.time)
    this.frame = {
      s: this.settings, base: this.base ?? this.settings, t: this.time, signal: this.signalTime ?? this.time,
      swell: this.swell, paces: this.paces, flights: this.flights, ...this.splash.apart(this.settings, this.time),
    }
  }
  private toggleWide() {
    this.wide = !this.wide
    try {
      localStorage.setItem(storageKey, this.wide ? '1' : '0')
    } catch {
      // Private windows refuse. The panel still changes until it closes.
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
    const step = matchMedia('(max-height:690px)').matches ? 1 : this.wide && matchMedia('(min-width:811px)').matches ? 7 : 3
    const target = tabIndexFor(e, i, tabs.length, step)
    if (target === undefined) return
    e.preventDefault()
    e.stopPropagation()
    this.activate(tabs[target]!)
  }
  private figures(from = 0, to?: number) {
    const { frame } = this
    const shown = mathFigures[this.topic].filter((figure) => figure.when?.(frame) ?? true).slice(from, to)
    // In pairs, one left over at the end takes the row.
    const pairs = shown.length - 1 - shown.findLastIndex(({ lead }) => lead)
    const whole = (i: number) => shown[i]!.lead || (pairs % 2 === 1 && i === shown.length - 1)
    return html`<div class="figures" @figure-drag=${this.dragged}>
      ${repeat(shown, ({ id }) => id, (figure, i) => html`<live-plot ?data-lead=${whole(i)} .figure=${figure} .frame=${frame}></live-plot>`)}
    </div>`
  }
  private dragged(event: CustomEvent<Partial<Settings>>) {
    event.stopPropagation()
    emit(this, 'tune', event.detail)
  }
  private tuning({ name, keys, about }: Tuning) {
    const s = this.settings
    return html`<details>
      <summary>${name}</summary>
      ${about.map((line) => html`<p>${line}</p>`)}
      ${keys.map((key) => html`<flow-slider .amounts=${s.routeAmounts[key]} .ranges=${s.routeRanges[key]} .sources=${s}
        .mask=${s.routes[key] ?? 0} .param=${key} .value=${this.base?.[key] ?? s[key]}
        .live=${this.base && this.base[key] !== s[key] ? s[key] : undefined}></flow-slider>`)}
      ${this.topic === 'Waves' ? html`<button @click=${() => emit(this, 'tune', { pi: Math.PI })}>Restore π</button>` : nothing}
    </details>`
  }
  private readings(rows: readonly (readonly [Topic, Reading])[], overview: boolean) {
    // The readings only change with a sample, so frames in between skip them.
    return guard([this.table, this.topic], () => html`<dl class=${overview ? 'summary' : ''}>
      ${rows.map(([topic, row]) => {
        const trace = html`<reading-trace ?rest=${overview} .values=${this.history.of(topic + row.label)}></reading-trace>`
        return html`<div>
          <dt>${row.label}</dt>
          <dd class="reading"><b>${formatReading(row)}</b> <span>${row.unit}</span></dd>
          ${overview ? html`<dd class="past">${trace}</dd>` : html`<dd class="formula">${formulaLine(row.formula)}</dd><dd class="past">${trace}</dd>`}
        </div>`
      })}
    </dl>`)
  }
  protected override render() {
    const overview = this.topic === 'Overview'
    const rows = (this.topic === 'Overview' ? topics : [this.topic]).flatMap((topic) =>
      this.table[topic].filter((row) => !overview || highlights.has(row.label)).map((row) => [topic, row] as const))
    const tuning = tunings[this.topic]
    return html`<section class="glass">
      <header>
        <h2>${icon('math', 18)}Live equations</h2>
        <b>${this.seconds.toFixed(3)} s</b>
        <button class="square wide" title=${this.wide ? 'Narrow view' : 'Wide view'} aria-label="Wide view" aria-expanded=${this.wide} @click=${this.toggleWide}>
          ${icon(this.wide ? 'collapse' : 'expand', 16)}
        </button>
      </header>
      <nav role="tablist" aria-label="Equation topics" @keydown=${inputDispatcher.focused(this.navigate)}>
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
        ${overview ? this.figures(0, 1) : this.figures()}
        ${tuning ? this.tuning(tuning) : nothing}
        ${this.readings(rows, overview)}
        ${overview ? this.figures(1) : nothing}
        ${overview ? html`<p>Open Waves to tune π, phase and damping.</p>` : nothing}
      </div>
    </section>`
  }
}
customElements.define('live-math', LiveMath)
