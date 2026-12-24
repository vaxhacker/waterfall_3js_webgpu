import mathStyles from './styles/math.css'
import { foundation } from './foundation'
import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import { equations, topics, type Reading, type Topic } from '../sim/equations'
import type { Parameter, Settings } from '../sim/settings'
import { formulaLine } from './formula-line'
import './live-plot'
import { mathFigures, type MathFrame } from './math-figures'
import { ReadingHistory } from './reading-trace'
import { emit } from './fields'
import './size-grip'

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
/** Where the scene is in time, and what is loose in it. */
export interface MathMoment {
  readonly time: number
  readonly signalTime?: number
  readonly targetDistance?: number
  readonly audioTick?: number | undefined
  readonly particles: number
  readonly skips: number
}

function formatReading({ label, formula, value }: Reading) {
  const digits =
    label === 'Capillary weight' ? 5 : ['N', 'n'].includes(formula) || formula.startsWith('floor(') ? 0 : 3
  const text = Math.abs(value) >= 1e7 ? value.toExponential(3) : value.toFixed(digits)
  return Number(text) === 0 ? (0).toFixed(digits) : text
}

/** MATHS: the formulas behind the scene, as figures and readings. It works out
 * nothing for the scene, and changes it only by a drag or a slider. */
export class LiveMath extends LitElement {
  static override properties = {
    topic: { state: true },
    settings: { attribute: false },
    base: { attribute: false },
    paused: { type: Boolean },
    moment: { attribute: false },
    preview: { type: Boolean, reflect: true },
  }
  declare topic: Tab
  /** A picture for the Apps menu. */
  declare preview: boolean
  constructor() {
    super()
    this.topic = 'Overview'
    this.preview = this.paused = false
    this.moment = { time: 0, particles: 0, skips: 0 }
  }
  declare settings: Settings
  declare base?: Settings
  declare paused: boolean
  declare moment: MathMoment
  private sampledAt = -Infinity
  private seconds = 0
  private table!: ReturnType<typeof equations>
  private frame!: MathFrame
  private readonly history = new ReadingHistory()
  static override styles = [...foundation, mathStyles]

  protected override willUpdate(changes: PropertyValues<this>) {
    // Sample the instruments on wall time. The plot still follows every simulation update.
    const now = performance.now()
    const { time, signalTime, targetDistance, audioTick, particles, skips } = this.moment
    if (
      this.paused ||
      changes.has('topic') ||
      changes.has('base') ||
      time < this.seconds ||
      now - this.sampledAt >= 125
    ) {
      this.sampledAt = now
      this.seconds = time
      this.table = equations(this.settings, time, particles, skips, signalTime, audioTick, targetDistance)
      this.history.add(time, topics.flatMap((topic) =>
        this.table[topic].map((row) => [topic + row.label, row.value] as const)))
    }
    this.frame = { s: this.settings, base: this.base ?? this.settings, t: time, signal: signalTime ?? time }
  }

  private activate(topic: Tab) {
    if (topic === this.topic) return
    this.topic = topic
    this.renderRoot.querySelector('[role=tabpanel]')?.scrollTo(0, 0)
    const button = this.renderRoot.querySelectorAll('nav button')[tabs.indexOf(topic)] as HTMLButtonElement
    button.focus({ preventScroll: true })
    button.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  private navigate(e: KeyboardEvent) {
    const i = tabs.indexOf(this.topic)
    // Up and down follow the rows, however many tabs fit in one.
    const buttons = [...this.renderRoot.querySelectorAll<HTMLElement>('nav button')]
    const across = buttons.filter((button) => button.offsetTop === buttons[0]!.offsetTop).length
    const step = across === tabs.length ? 1 : across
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
      ${keys.map((key) => html`<flow-slider .amounts=${s.routeAmounts[key]} .ranges=${s.routeRanges[key]} .sources=${s} .mask=${s.routes[key] ?? 0} .param=${key} .value=${s[key]}></flow-slider>`)}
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
    return html`<nav role="tablist" aria-label="Equation topics" @keydown=${this.navigate}>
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
      <footer><span>Scene time <b>${this.seconds.toFixed(3)} s</b></span>${this.preview ? nothing : html`<size-grip></size-grip>`}</footer>`
  }
}
customElements.define('live-math', LiveMath)
