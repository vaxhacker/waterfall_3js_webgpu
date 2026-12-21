import { html, LitElement, nothing, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { readWorks, type WorksReadout } from '../sim/headworks'
import { gateRegime, maxDischarge, reservoirLimit, worksRunning } from '../sim/headworks-design'
import { controls, defaults, type Settings } from '../sim/settings'
import { emit } from './events'
import { crossSection, liftTrack } from './headworks-section'
import styles from './styles/headworks-display.css'
import { VisibleMeter } from './visible-meter'

const streams = ['supply', 'release', 'arrival', 'outlet'] as const
const metres = (height: number) => `${height.toFixed(2)} m`
function rate(q: number) {
  return q < 100 ? q.toFixed(2) : q < 1000 ? q.toFixed(1) : Math.round(q).toLocaleString('en')
}

function status(s: Settings, r: WorksReadout, running: boolean) {
  if (!s.worksEnabled) return 'Design preview'
  if (!worksRunning(s)) return 'Held · no forward flow'
  if (!running) return 'Paused'
  if (!r.active) return 'Starting'
  if (r.bypass > .001) return 'Bypass open'
  if (r.overflow > .001) return 'Pool overflow'
  if (Math.abs(r.gate - s.worksGate) > .005) return r.gate < s.worksGate ? 'Gate rising' : 'Gate lowering'
  if (r.spill > .001) return 'Spilling'
  return gateRegime(r.head, r.gate, s.worksCd)
}

/** Plot only simulation samples. A fixed horizontal domain lets transit lag
 * remain comparable after a pause or when the recorder has only just begun. */
function hydrograph(history: WorksReadout['history']) {
  const latest = history.at(-1)
  const start = (latest?.time ?? 0) - 60
  let ceiling = maxDischarge
  for (const p of history) if (p.outlet > ceiling) ceiling = Math.ceil(p.outlet / 12) * 12
  return html`<div class="plot">
    <div class="scale"><span>${ceiling}</span><span>${ceiling / 2}</span><span>0</span></div>
    <svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">
      <path class="grid" d="M0 0H300V100H0ZM0 50H300M75 0V100M150 0V100M225 0V100"/>
      ${latest && streams.map(key => svg`<polyline class=${key} points=${history.map(p =>
        `${((p.time - start) * 5).toFixed(1)},${(100 - p[key] * 100 / ceiling).toFixed(1)}`).join(' ')}/>`)}
    </svg>
    <div class="times"><span>−60 s</span><span>−30</span><span>Now</span></div>
  </div>`
}

function graph(s: Settings, r: WorksReadout, running: boolean) {
  const cell = (key: typeof streams[number] | 'sluice' | 'spill' | 'bypass' | 'overflow', name: string, tip: string) =>
    html`<div class=${key} data-tip=${tip}>
      <dt>${name}</dt><dd>${r.active ? rate(r[key]) : '—'}</dd>
    </div>`
  const idle = !s.worksEnabled ? 'Switch on to record flow' : !worksRunning(s) ? 'Set a forward fall to run' :
    !running ? 'Resume to record flow' : 'Waiting for flow data'
  return html`<section class="flows" aria-label="Flow in cubic metres per second">
    <h2>Flow <span>m³/s</span>
      <b class=${!r.active || !running ? 'idle' : r.bypass || r.overflow ? 'loss' : ''}>${status(s, r, running)}</b>
    </h2>
    <div class="recorder" role="img" aria-label="Discharge over the last 60 simulation seconds">
      ${guard([r.history.at(-1)], () => hydrograph(r.history))}
      ${r.history.length ? nothing : html`<span class="empty">${idle}</span>`}
    </div>
    <dl class="rates">
      ${cell('supply', 'Supply', 'Actual inflow after linked river speed, depth and width.')}
      ${cell('release', 'Release', 'Total discharge through the sluice and over the spillway.')}
      ${cell('arrival', 'Arrival', 'Water reaching the foot of the falls after the flight delay.')}
      ${cell('outlet', s.hardFloor ? 'Drain' : 'Outlet', s.hardFloor ? 'Direct flow to the hard floor.' : 'Discharge over the outlet sill.')}
      ${cell('sluice', 'Sluice', 'Flow under the measured gate opening.')}
      ${cell('spill', 'Spill', 'Flow across the parallel crest. It also reaches the waterfall.')}
      ${cell('bypass', 'Bypass', 'Excess at the reservoir limit leaves the system before the falls.')}
      ${cell('overflow', 'Overflow', 'Water leaving the basin over the banks.')}
    </dl>
  </section>`
}

function balance(r: WorksReadout, floor: boolean) {
  const residual = r.residual
  const error = Math.abs(residual) < .0005 ? '0.000' : residual.toFixed(3)
  const volume = (v: number) => r.active ? `${v.toFixed(1)} m³` : '—'
  return html`<dl class="inventory" aria-label="Water balance">
    <div><dt>Reservoir</dt><dd>${volume(r.storage)}</dd></div>
    <div><dt>In flight</dt><dd>${volume(r.airborne)}</dd></div>
    <div><dt>Pool</dt><dd>${floor ? 'Drain' : volume(r.basin)}</dd></div>
    <div data-tip="Initial water plus supply, less all outflows and water still in the system.">
      <dt>Balance error</dt><dd>${r.active ? `${error} m³` : '—'}</dd>
    </div>
  </dl>`
}

class HeadworksDisplay extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false },
    opening: { type: Number },
    running: { type: Boolean },
    preview: { type: Boolean },
  }
  declare settings: Settings
  declare opening: number
  declare running: boolean
  declare preview: boolean

  constructor() {
    super()
    new VisibleMeter(this, 80, () => !this.preview && this.running && worksRunning(this.settings))
  }

  private setGate(worksGate: number) {
    emit(this, 'tune', { worksGate })
  }

  protected override render() {
    const s = this.settings, r = readWorks(s)
    const tip = 'Drag the orange grip or use the arrow keys to set the gate. The blade follows at the selected travel speed. Double-click to reset.'
    return html`<section class="section" aria-label="Hydraulic section">
      <dl class="stages">
        <div data-tip="Water depth above the intake sill. Design preview uses the nominal head.">
          <dt>Head</dt><dd>${metres(r.head)}</dd>
        </div>
        <div data-tip="Actual clearance under the blade. Design preview shows the requested opening.">
          <dt>${r.active ? 'Measured' : 'Opening'}</dt><dd>${metres(r.gate)}</dd>
        </div>
        <div class="target" data-tip=${tip}>
          <dt>Target</dt><dd>${metres(s.worksGate)}</dd>
        </div>
        <div data-tip=${s.hardFloor ? 'Arrivals drain to the hard floor.' : 'Height above the normal pool level.'}>
          <dt>${s.hardFloor ? 'Hard floor' : 'Pool rise'}</dt>
          <dd>${s.hardFloor ? 'Drain' : metres(r.level)}</dd>
        </div>
      </dl>
      <div class="cutaway">
        ${crossSection(s, r)}
        <span class="crest" data-tip="The spillway runs beside the gate and opens when water rises above its crest.">
          Spillway<br>${s.worksSpill ? html`${metres(s.worksCrest)}<span> crest</span>` : 'Closed'}
        </span>
        <input type="range" aria-orientation="vertical" aria-label="Vertical gate target"
          min="0" max=${reservoirLimit} step=${controls.worksGate[3]} .value=${String(this.opening)}
          aria-valuetext=${metres(this.opening)} data-tip=${tip} aria-description=${tip}
          style=${liftTrack}
          @input=${(e: Event) => this.setGate((e.currentTarget as HTMLInputElement).valueAsNumber)}
          @dblclick=${() => this.setGate(defaults.worksGate)}>
      </div>
    </section>
    ${graph(s, r, this.running)}
    ${balance(r, s.hardFloor)}`
  }
}
customElements.define('headworks-display', HeadworksDisplay)
