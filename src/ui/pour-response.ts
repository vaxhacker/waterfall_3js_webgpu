import { inputDispatcher } from '../controls/input-dispatcher'
import { html, LitElement, nothing, svg, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { live } from 'lit/directives/live.js'
import { iceThickness } from '../sim/environment'
import { iceAge } from '../sim/ice-cone'
import { LIP } from '../sim/nappe'
import type { Settings } from '../sim/settings'
import { emit } from './events'
import { HeldSettings } from './held-value'
import { SceneGesture } from './scene-gesture'
import { fallProfile, probeAt, resistanceCurve } from './pour-analysis'
import { color } from './pour-light'
import { pourModel, releaseChanged, type PourModel } from './pour-model'
import { pourChanged } from './pour-scope'
import { VisibleMeter } from './visible-meter'
import styles from './styles/pour-response.css'

const metric = (key: string, value: string, hint: string) =>
  html`<div data-tip=${hint}><dt>${key}</dt><dd>${value}</dd></div>`
const whole = (v: number) => v >= 1e5 || (v > 0 && v < .1)
  ? v.toExponential(2).replace('+', '') : String(+v.toPrecision(4))
const curveKeys = ['liquid', 'viscosity', 'magmaViscosity', 'liquidB', 'liquidC', 'liquidD',
  'mixDoseC', 'mixDoseD', 'mixDrag', 'mixBias'] as const
const chartHint = 'Drag across to set the B control before bias. C and D stay fixed. The dashed line removes ratio bias and extra drag.'
const probeHint = 'Drag down from the lip to read the falling sheet. Distance and drop use separate scales. Core and air widths are enlarged.'
const division = (label: string, at: number) => html`<span style=${`top:${at}%`}>${label}</span>`

function plot(s: Settings) {
  const series = resistanceCurve(s)
  // Fit whole decades to both responses. Dragging B only moves the
  // sample point. The underlying curves and their scale remain fixed.
  const values = series.flatMap(({ viscosity, reference }) => [viscosity, reference])
  const low = Math.floor(Math.log10(Math.min(...values)))
  const high = Math.max(low + 1, Math.ceil(Math.log10(Math.max(...values))))
  const logHeight = (value: number) => 96 - (Math.log10(value) - low) * 92 / (high - low)
  const ticks = high === low + 1 ? [1, 2, 5, 10].map(n => n * 10 ** low) :
    Array.from({ length: high - low + 1 }, (_, i) => 10 ** (low + i))
  const path = (key: 'viscosity' | 'reference') => 'M' + series.map(point =>
    `${point.share},${logHeight(point[key]).toFixed(3)}`).join(' ')
  const curve = path('viscosity')
  const grid = ticks.map(value => `M0 ${logHeight(value)}H100`).join('')
  const paths = svg`<path class="grid" d=${grid}/><path fill="#5efed616" d=${curve + 'V100H0Z'}/>
    <path class="reference" d=${path('reference')}/>
    <path class="line" d=${curve}/>`
  return { paths, labels: ticks.map(value => division(whole(value), logHeight(value))), logHeight }
}

export class PourResponse extends LitElement {
  static override properties = {
    source: { attribute: false }, readTime: { attribute: false }, running: { type: Boolean },
    authored: { attribute: false }, scene: { attribute: false }, drop: { state: true },
  }
  static override styles = [styles]
  declare source: Settings
  declare authored?: Settings
  declare scene?: object | undefined
  declare readTime?: () => number
  declare running?: boolean
  declare private drop: number
  private readonly held = new HeldSettings(this, new SceneGesture(this))
  private graph!: ReturnType<typeof plot>
  private sample!: PourModel
  private profile!: ReturnType<typeof fallProfile>
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private phase = 0
  private last: number | undefined
  private motion: SVGPathElement | null = null

  constructor() {
    super()
    this.drop = 4
    new VisibleMeter(this, 50, () => {
      if (!this.running || !this.sample) return false
      if (this.sample.monitorGate) return true
      if (!this.readTime || this.reduced.matches) return false
      const { airTemp, iceGrowth, fallDirection } = this.source
      const { freeze } = this.sample.s
      const thawing = airTemp > 0 && freeze > 0
      const growing = airTemp < 0 && freeze < 100
      return !!((this.flowing && fallDirection) || (iceGrowth && (thawing || growing)))
    }, () => this.move(), () => { this.last = undefined })
  }

  private readonly changed = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.changed)
  }
  override disconnectedCallback() {
    this.reduced.removeEventListener('change', this.changed)
    super.disconnectedCallback()
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    const before = changed.get('source')
    return !before || changed.size !== 1 || pourChanged(before, this.source)
  }
  protected override willUpdate(changed: PropertyValues) {
    if (changed.size === 1 && changed.has('drop') && this.sample) return
    const before = changed.get('source') as Settings | undefined
    if (!this.graph || (before && curveKeys.some(key => before[key] !== this.source[key]))) {
      this.graph = plot(this.source)
    }
    this.sample = pourModel(this.source, false, this.readTime?.() ?? 0)
    this.profile = fallProfile(this.sample)
  }
  protected override updated() {
    if (!!this.motion !== this.flowing) this.motion = this.renderRoot.querySelector('.motion')
    this.trace()
  }
  private get flowing() {
    return this.sample && this.sample.section.unitFlow > 0 && this.sample.s.freeze < 100
  }
  private move() {
    const time = this.readTime?.() ?? 0
    const resample = releaseChanged(this.sample) ||
      (this.source.iceGrowth && Math.abs(iceAge(this.sample.s) - 5 * iceThickness(this.source, time)) > 1e-9)
    if (resample) this.requestUpdate()
    if (this.reduced.matches || this.last === time) return
    if (this.last !== undefined && this.flowing) {
      this.phase = time < this.last ? 0 : (this.phase + (time - this.last) * this.source.fallDirection / this.sample.flight) % 1
      if (!resample) this.trace()
    }
    this.last = time
  }
  // Tracers accelerate with the actual flight clock. The chart paths,
  // readouts and controls are static between edits.
  private trace() {
    if (!this.motion) return
    let d = ''
    for (let i = 0; i < 7; i++) {
      const u = (this.phase + 1 + i / 7) % 1
      const v = Math.min(1, u + .042)
      const x = 100 * this.profile.end
      d += `M${x * u} ${100 * u * u}L${x * v} ${100 * v * v}`
    }
    this.motion.setAttribute('d', d)
  }

  private response(value: number) {
    // The marker and the curve describe the same live mixture. The range
    // edits the saved B setting even when the marker is moving.
    const share = this.source.liquidMix
    const y = this.graph.logHeight(this.sample.s.viscosity)
    return html`<section class="response" aria-label="Viscosity response">
      <h3>Viscosity <b>mPa·s · log</b></h3>
      <div class="chart" data-tip=${chartHint}>
        <div class="scale">${this.graph.labels}</div>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          ${this.graph.paths}
          <path class="guide" d=${`M0 ${y}H${share}V100`}/>
        </svg>
        <i class="marker" style=${`left:${share}%;top:${y}%`}></i>
        <input type="range" min="0" max="100" step="0.1" aria-label="B setting on viscosity curve"
          .value=${live(String(value))} aria-valuetext=${value.toFixed(1) + '% before bias'}
          aria-description=${chartHint} @pointerdown=${(event: PointerEvent) => this.held.press(event, 'liquidMix', value)}
          @keydown=${inputDispatcher.focused((event: KeyboardEvent) => this.held.key(event, 'liquidMix', value))}
          @input=${(event: Event) => {
            const liquidMix = (event.currentTarget as HTMLInputElement).valueAsNumber
            this.held.move('liquidMix', liquidMix)
            emit(this, 'tune', { liquidMix })
          }}>
        <div class="bottom"><span>0%</span><strong>↔ B ${share.toFixed(1)}%</strong><span>100%</span></div>
      </div>
      <div class="legend"><span>Blend</span><span>No bias or extra drag</span></div>
    </section>`
  }

  private waterfall() {
    const m = this.sample
    const p = probeAt(m, this.drop)
    const { span, core, envelope, line } = this.profile
    const y = p.drop * 100 / LIP
    const x = p.reach * 100 / span
    const flow = m.flow
    const state = !flow ? 'No flow' : m.s.freeze >= 100 ? 'Frozen' : `${flow.toFixed(2)} m³/s`
    const value = (text: string) => this.flowing ? text : '—'
    return html`<section class="waterfall" aria-label="Waterfall cross section">
      <div class="profile">
        <h3>Fall probe <b>${state}</b></h3>
        <div class="chart" data-tip=${probeHint}>
          <div class="scale">${[0, 1.6, 3.2, 4.8, 6.4].map(drop => division(`${drop} m`, 100 * drop / LIP))}</div>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            ${this.flowing ? svg`<path fill="#8aeaff59" d=${envelope}/>
              <path class="core" fill=${color(m.ink, 1.8)} d=${core}/>
              <path class="centre" d=${line}/><path class="motion"/>` : nothing}
            <path class="guide" d=${`M0 ${y}H100`}/>
          </svg>
          ${this.flowing ? html`<i class="marker" style=${`left:${x}%;top:${y}%`}></i>` : nothing}
          <i class="grip" style=${`top:${y}%`}>↕</i>
          <input type="range" ?disabled=${!this.flowing} min="0" max=${LIP} step=".01" aria-label="Probe drop below lip"
            aria-orientation="vertical" .value=${live(String(this.drop))} aria-valuetext=${p.drop.toFixed(2) + ' m below lip'}
            aria-description=${probeHint} @input=${(event: Event) => { this.drop = (event.currentTarget as HTMLInputElement).valueAsNumber }}>
          <div class="bottom"><span>0</span><strong>Reach</strong><span>${span} m</span></div>
        </div>
        <div class="legend">${value(`${m.flight.toFixed(2)} s flight · ${p.distance.toFixed(2)} m throw`)}</div>
      </div>
      <dl aria-live="off">
        ${metric('Drop', p.drop.toFixed(2) + ' m', 'Vertical distance from the lip.')}
        ${metric('Speed', value(p.speed.toFixed(2) + ' m/s'), 'Simulated speed along the falling sheet.')}
        ${metric('Core', value(whole(p.depth * 1000) + ' mm'), 'Liquid thickness from flow per metre divided by speed, excluding air.')}
        ${metric('Air', value((100 * p.voidFraction).toFixed(1) + '%'), 'Air as a share of the total sheet thickness.')}
        ${metric('Re', value(whole(p.reynolds)), 'Reynolds number · ρvh/μ. Compares inertia with viscosity using core thickness h and sheet speed v.')}
        ${metric('We', value(whole(p.weber)), 'Weber number · ρv²h/σ. Compares inertia with surface tension using core thickness h and sheet speed v.')}
      </dl>
    </section>`
  }
  protected override render() {
    const value = this.held.value('liquidMix', (this.authored ?? this.source).liquidMix)
    return html`${guard([this.source, this.graph, this.sample.s.viscosity, value], () => this.response(value))}${this.waterfall()}`
  }
}
customElements.define('pour-response', PourResponse)
