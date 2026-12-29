import { html, svg } from 'lit'
import { riptide, riptideBend, riptideOptions, riptidePresets, riptideRoutes, type RiptideKey } from '@waterfallsim/studio/scene/riptide-design'
import { MeteredInsert } from '@waterfallsim/studio/ui/insert-status'
import { choicePath } from '@waterfallsim/studio/ui/picture-choice'
import '@waterfallsim/studio/ui/studio-meter'
import { valveBank } from '@waterfallsim/studio/ui/valve-bank'
import chassis from './styles/valve-bank.css'
import panel from './styles/studio-inserts.css'

// Read the same branch membership as the audio processor. The diamond marks
// the nonlinear stage. The lower line avoids it entirely.
const routes = riptideRoutes.map(({ before, after, parallel }, i) => ({
  id: String(i), label: String(i + 1), name: riptideOptions.audioRipRoute[i]!,
  picture: html`<svg viewBox="0 0 88 42" aria-hidden="true" fill="currentColor" text-anchor="middle"
    font-family="monospace" font-size="14" font-weight="bold">
    <path fill="none" stroke="currentColor" stroke-width="1.5" d="M0 16H6M34 16H38M50 16H54M82 16H88"/>
    <path d="M37 16L44 8L51 16L44 24Z" fill="var(--drive)"/>
    ${before ? svg`<text x="20" y="21">${before}</text>` : svg`<path stroke="currentColor" d="M6 16H34"/>`}
    ${after ? svg`<text x="68" y="21">${after}</text>` : svg`<path stroke="currentColor" d="M54 16H82"/>`}
    ${parallel ? svg`<path fill="none" stroke="currentColor" d="M3 16V35H33M55 35H85V16"/>
      <text x="44" y="40" fill="var(--clean)">${parallel}</text>` : null}
  </svg>`,
}))

// Evaluate the same transfer functions as DSP. Rebuild the six plots
// only when the live contour changes, even under unrelated automation.
function curveChoices(shape: number) {
  return riptideOptions.audioRipCurve.map((name, i) => {
    const path = Array.from({ length: 49 }, (_, j) => {
      const y = riptideBend(i, (j - 24) / 10, shape / 100)
      return (j ? 'L' : 'M') + (j + 1) + ' ' + (14 - y * 12).toFixed(2)
    }).join('')
    return {
      id: String(i), name, label: ['Tanh', 'Atan', 'Hard', 'Cross', 'Bias', 'Blend'][i]!,
      picture: choicePath(path, '0 0 50 28'),
    }
  })
}

class RiptideDevice extends MeteredInsert<RiptideKey> {
  static override styles = [...super.styles, chassis, panel]
  protected readonly design = riptide
  protected get powerKey() { return 'audioRipBypass' as const }
  protected get unit() { return this.audio?.studioEffect?.(this.track, 'RIPTIDE') }
  protected override get mix() { return this.settings[this.keys.audioRipMix] }

  private shape = -1
  private curves: ReturnType<typeof curveChoices> = []

  private branch(id: 'A' | 'B' | 'C') {
    const ports = this.keys
    const route = riptideRoutes[Math.round(this.settings[ports.audioRipRoute])]!
    const field = `audioRip${id}Mode` as const
    const mode = Math.round(this.settings[ports[field]])
    const side = route.parallel.includes(id)
    return html`<section class="section" ?data-off=${!mode} ?data-clean=${side}>
      <h3>${id} · ${side ? 'Parallel' : route.before.includes(id) ? 'Pre' : 'Post'}</h3>
      ${this.indexed(ports[field], id + ' filter')}
      <div class="dials">
        ${this.knob(`audioRip${id}Hz`, 'Cutoff')}
        ${this.knob(`audioRip${id}Width`, mode === 2 || mode === 4 ? 'Width' : 'Resonance')}
        ${this.knob(`audioRip${id}Level`, 'Level')}
      </div>
    </section>`
  }

  protected override render() {
    const k = this.keys, s = this.settings
    const route = Math.round(s[k.audioRipRoute])
    if (this.shape !== s[k.audioRipShape]) {
      this.shape = s[k.audioRipShape]
      this.curves = curveChoices(this.shape)
    }
    const stock = Math.round(s[k.audioRipCircuit]) === 1
    return html`<section class="chassis rip">
      ${this.strip('RIPTIDE', riptidePresets)}
      <div class="screen">
        <div class="display">
          <div><strong>Multiband distortion</strong>
            <div class="readout">${riptideOptions.audioRipRoute[route]}</div>
            <small><b>◆</b> Drive · Lower path stays clean</small>
          </div>
          <studio-meter effect="RIPTIDE" .active=${this.active} .status=${this.status} .sample=${this.sample}></studio-meter>
        </div>
        <div class="routes">${this.pictures('audioRipRoute', routes)}</div>
      </div>
      <div class="drive">
        <div class="dials four">${this.knobs('audioRipFlatten', 'audioRipPreamp', 'audioRipThreshold', 'audioRipShape')}</div>
        <div class="curves">${this.pictures('audioRipCurve', this.curves)}</div>
      </div>
      <div class="filters">${this.branch('A')}${this.branch('B')}${this.branch('C')}</div>
      <section class="section">
        <h3>Drive circuit <small>${stock ? 'Studio 15 · magnetic stock' : 'Stock and bias apply to Studio 15'}</small></h3>
        <div class="dials four">
          ${this.indexed(k.audioRipCircuit, 'Circuit')}
          ${this.indexed(k.audioRipStock, 'Stock')}
          ${this.knob('audioRipBias')}${this.knob('audioRipFlux')}
        </div>
      </section>
      ${valveBank([{ label: 'DRIVE', model: s[k.audioRipValve], drive: s[k.audioRipGrid] }],
        s[k.audioRipCathode], s[k.audioRipSag], this.valveReader,
        this.indexed(k.audioRipValve, 'Valve'), ...this.knobs('audioRipGrid', 'audioRipCathode', 'audioRipSag'))}
      <div class="dials five">
        ${this.knobs('audioRipMix', 'audioRipTrim')}
        ${this.indexed(k.audioRipLimiter, 'Limiter')}${this.knob('audioRipCeiling')}
        ${this.indexed(k.audioRipMakeup, 'Makeup')}
      </div>
    </section>`
  }
}
customElements.define('riptide-device', RiptideDevice)
