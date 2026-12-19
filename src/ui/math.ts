import { LitElement, css, html, svg } from 'lit'
import { fallTime, fresnel, waveSpeed, solverSteps, STEP, POOL } from '../sim/dynamics'
import { detail, liquids, type Settings } from '../sim/settings'
import { shared } from './shared'

export class LiveMath extends LitElement {
  static override properties = { settings: { attribute: false }, time: {}, particles: {}, skips: {} }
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
    const grid = [128, 256, 512][detail.indexOf(s.quality)]!
    const speed = waveSpeed(s)
    const dt = STEP / solverSteps(s, grid)
    const flight = fallTime(s)
    const wave = Array.from({ length: 121 }, (_, i) => {
      const phase = (i / 10) * 2.55 - this.time * s.travel * 0.74 * Math.sqrt(s.gravity * 2.55)
      return (
        (i === 0 ? 'M' : 'L') +
        i * 2 +
        ' ' +
        (28 - (((12 * s.ripple) / 100) * Math.sin(phase)) / (1 + Math.log10(1 + s.viscosity) * 0.61))
      )
    }).join(' ')
    return html`<section class="glass">
      <header>
        <h2>Live equations</h2>
        <b>${this.time.toFixed(3)} s</b>
      </header>
      <p>Primary swell · η = A sin(kx − ωt)</p>
      ${svg`<svg viewBox="0 0 240 56"><path d="M0 28h240" stroke="#ffffff28"/><path d=${wave} stroke="var(--aqua)" stroke-width="1.6" fill="none"/></svg>`}
      <div>c = √(gh) · travel <b>${speed.toFixed(2)} m/s</b></div>
      <div>c Δt / Δx <b>${((speed * dt * grid) / POOL).toFixed(3)}</b></div>
      <div>Wave grid <b>${grid} × ${grid}</b></div>
      <p>Fall time with viscosity correction</p>
      <div>√(2H/g) · (1 + 0.12 log₁₀(1+μ))</div>
      <div>H = 6.4 m <b>${flight.toFixed(2)} s</b></div>
      <p>Normal reflectance · 1 m red transmission</p>
      <div>F₀ = ((n−1)/(n+1))² <b>${(100 * fresnel(s.ior)).toFixed(2)}%</b></div>
      <div>
        T = exp(−σᵣd)
        <b
          >${(100 * Math.exp(-s.absorption * (2.05 - Math.min(0.66, liquids[s.liquid].tint[0]) * 0.83))).toFixed(1)}%</b
        >
      </div>
      <p>Interactive bodies</p>
      <div>Drops + objects <b>${this.particles}</b></div>
      <div>Stone skips <b>${this.skips}</b></div>
    </section>`
  }
}
customElements.define('live-math', LiveMath)
