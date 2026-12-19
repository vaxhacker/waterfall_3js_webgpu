import { LitElement, css, html, svg, nothing } from 'lit'
import { equations, topics, swellAt } from '../sim/equations'
import type { Settings } from '../sim/settings'
import { emit } from './fields'
import { shared } from './shared'

export class LiveMath extends LitElement {
  static override properties = {
    topic: { state: true },
    settings: { attribute: false },
    time: {},
    particles: {},
    skips: {},
  }
  declare topic: string
  constructor() {
    super()
    this.topic = 'All equations'
  }
  declare settings: Settings
  declare time: number
  declare particles: number
  declare skips: number
  static override styles = [
    shared,
    css`
      section {
        padding: 16px 18px;
        overflow: auto;
        max-height: inherit;
        scrollbar-width: thin;
      }
      flow-slider {
        display: block;
        margin: 10px 0;
      }
      header,
      div {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
      }
      h2 {
        font-size: 15px;
      }
      div {
        font:
          12px/2.2 ui-monospace,
          monospace;
      }
      b {
        color: var(--aqua);
        font-weight: 500;
      }
      p {
        margin: 12px 0 5px;
        color: #b0c3c5;
        font-size: 12px;
      }
      select {
        background: #0a1c20;
        position: sticky;
        top: 0;
        z-index: 1;
        width: 100%;
        border-radius: 8px;
        padding: 8px;
        margin: 12px 0 4px;
      }
      h3 {
        font-size: 14px;
        margin: 18px 0 4px;
        color: var(--aqua);
      }
      dl {
        margin: 0;
      }
      dt {
        font-size: 12px;
        margin-top: 10px;
      }
      dd {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font: 12px/1.6 monospace;
        margin: 2px 0;
        color: #c6d7d9;
      }
      dd b {
        white-space: nowrap;
      }
      svg {
        height: 56px;
        width: 100%;
        background: repeating-linear-gradient(90deg, #ffffff0d 0 1px, transparent 1px 14px);
        border-block: 1px solid #ffffff17;
        margin-bottom: 4px;
      }
    `,
  ]
  protected override render() {
    const s = this.settings
    const table = equations(s, this.time, this.particles, this.skips)
    const wave = Array.from(
      { length: 121 },
      (_, i) => (i ? 'L' : 'M') + i * 2 + ' ' + (28 - 165 * swellAt(i / 10, this.time, s)),
    ).join(' ')
    return html`<section class="glass">
      <header>
        <h2>Live equations</h2>
        <b>${this.time.toFixed(3)} s</b>
      </header>
      <select
        aria-label="Equation topic"
        @change=${(e: Event) => {
          this.topic = (e.target as HTMLSelectElement).value
          this.renderRoot.querySelector('section')?.scrollTo(0, 0)
        }}
      >
        ${['All equations', ...topics].map((topic) => html`<option>${topic}</option>`)}
      </select>
      <p>Model values and analytic samples. The graph shows the four swell terms at z = 0.</p>
      ${svg`<svg viewBox="0 0 240 56"><path d="M0 28h240" stroke="#ffffff28"/><path d=${wave} stroke="var(--aqua)" stroke-width="1.6" fill="none"/></svg>`}
      <div>θ = π′/π · (kx − ωt + φ + m sin ψ)</div>
      <flow-slider .mask=${s.routes.pi ?? 0} param="pi" .value=${s.pi}></flow-slider>
      <button style="color:var(--aqua)" @click=${() => emit(this, 'tune', { pi: Math.PI })}>
        Restore π
      </button>
      <p>π′ changes the cycles of swells, sway and distortions. Projection stays fixed.</p>
      ${this.topic === 'All equations' || this.topic === 'Waves' ? (['waveK', 'phase', 'harmonic', 'chaos', 'damping', 'travel'] as const).map((key) => html`<flow-slider .mask=${s.routes[key] ?? 0} .param=${key} .value=${s[key]}></flow-slider>`) : nothing}
      ${topics
        .filter((topic) => this.topic === 'All equations' || this.topic === topic)
        .map(
          (topic) =>
            html`<h3>${topic}</h3>
              <dl>
                ${table[topic].map(
                  (row) =>
                    html`<dt>${row.label}</dt>
                      <dd>${row.formula}<b>${Number(row.value.toPrecision(4))} ${row.unit}</b></dd>`,
                )}
              </dl>`,
        )}
    </section>`
  }
}
customElements.define('live-math', LiveMath)
