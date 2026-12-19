import { LitElement, css, html, svg, nothing, type PropertyValues } from 'lit'
import { equations, topics, swellAt, type Reading } from '../sim/equations'
import { controls, type Settings } from '../sim/settings'
import { emit } from './fields'
import { shared } from './shared'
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
  declare particles: number
  declare skips: number
  private sampledAt = -Infinity
  private seconds = 0
  private table!: ReturnType<typeof equations>
  static override styles = [
    shared,
    css`
      section {
        height: 100%;
        display: grid;
        grid-template-rows: auto auto minmax(0, 1fr);
        overflow: hidden;
        background-color: hsl(var(--tint) 5% / 0.33);
      }
      header {
        display: flex;
        align-items: center;
        padding: 16px 16px 12px;
      }
      h2 {
        font-size: 16px;
      }
      b,
      .reading,
      .scale {
        font:
          500 12px/1.4 ui-monospace,
          monospace;
        font-variant-numeric: tabular-nums;
        color: var(--aqua);
        white-space: nowrap;
      }
      header b {
        width: 12ch;
        text-align: right;
      }
      nav {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 3px;
        padding: 0 12px 12px;
        border-bottom: 1px solid #ffffff1f;
      }
      nav button {
        font-size: 12px;
        line-height: 1.15;
        min-height: 31px;
        background: #ffffff07;
        color: #d2e0e2;
        border-radius: 6px;
      }
      nav button[aria-selected='true'] {
        color: var(--aqua);
        font-weight: 600;
        background: color-mix(in srgb, var(--aqua) 15%, transparent);
        box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--aqua) 36%, transparent);
      }
      [role='tabpanel'] {
        overflow: auto;
        overscroll-behavior: contain;
        overflow-anchor: none;
        scrollbar-width: thin;
        scrollbar-gutter: stable;
        scrollbar-color: #cbf1ef47 transparent;
        padding: 4px 9px 14px 16px;
      }
      [role='tabpanel']:focus-visible {
        outline-offset: -3px;
      }
      dl,
      dd {
        margin: 0;
      }
      dl > div {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 134px;
        gap: 4px;
        padding: 11px 0;
        align-items: baseline;
        border-bottom: 1px solid #ffffff18;
      }
      dt {
        font-size: 13px;
        font-weight: 500;
      }
      .formula {
        grid-column: 1/-1;
        color: #bccfd1;
        font:
          12px/1.5 ui-monospace,
          monospace;
        overflow-wrap: anywhere;
      }
      .reading {
        text-align: right;
        font-size: 13px;
      }
      .reading span {
        font-size: 11px;
        color: #c0d3d4;
      }
      .summary {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 6px;
      }
      .summary > div {
        display: block;
        background: #00151847;
        padding: 10px 10px;
        border-radius: 9px;
        border: 1px solid #ffffff10;
      }
      .summary dt {
        font-size: 12px;
        color: #ccdbdc;
        white-space: nowrap;
      }
      .summary .reading {
        text-align: left;
        margin-top: 5px;
        font-size: 16px;
        display: flex;
        align-items: baseline;
        gap: 5px;
      }
      .summary b {
        width: 7ch;
        text-align: right;
        font-size: inherit;
      }
      figure {
        margin: 12px 0;
      }
      figcaption {
        display: flex;
        justify-content: space-between;
        font-size: 12px;
        margin-bottom: 8px;
      }
      .scale {
        font-size: 11px;
        color: #b9cccc;
      }
      figure svg {
        display: block;
        height: 78px;
        width: 100%;
        background:
          repeating-linear-gradient(90deg, #ffffff0c 0 1px, transparent 1px 5%),
          repeating-linear-gradient(0deg, #ffffff0c 0 1px, transparent 1px 25%), #00151e47;
        border-radius: 7px;
      }
      p {
        font-size: 12px;
        line-height: 1.5;
        color: #bbcecf;
        margin: 12px 0 0;
      }
      details {
        padding: 10px 12px;
        background: #0002;
        border-radius: 8px;
      }
      summary {
        color: var(--aqua);
        cursor: pointer;
        font-size: 13px;
      }
      flow-slider {
        margin: 12px 0;
      }
      details button {
        color: var(--aqua);
        padding: 4px 8px;
        background: #ffffff0d;
      }
      @media (max-height: 690px) {
        header {
          padding-block: 10px;
        }
        nav {
          display: flex;
          overflow-x: auto;
          scrollbar-width: thin;
          overscroll-behavior: contain;
          padding-bottom: 6px;
        }
        nav button {
          flex: none;
          padding: 6px 11px;
        }
      }
      @media (max-height: 425px) {
        section {
          display: block;
          overflow: auto;
          overscroll-behavior: contain;
        }
        [role='tabpanel'] {
          overflow: visible;
        }
      }
      @media (max-width: 355px) {
        nav button {
          font-size: 11px;
        }
        .summary > div {
          padding: 9px 6px;
        }
        .summary dt {
          font-size: 11px;
        }
        .summary .reading {
          font-size: 14px;
        }
      }
    `,
  ]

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
      this.table = equations(this.settings, this.time, this.particles, this.skips, this.signalTime)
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
      ${waveControls.map((key) => html`<flow-slider .mask=${s.routes[key] ?? 0} .param=${key} .value=${s[key]}></flow-slider>`)}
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
