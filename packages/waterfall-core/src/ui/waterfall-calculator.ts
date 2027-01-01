import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { fallSpeed, freeSpeed } from '@waterfallsim/studio/encyclopedia/models/falling'
import { calculate, cases, fields, measurements, methods, section, type Method, type Quantity, type Result, type Survey } from '@waterfallsim/studio/encyclopedia/models/waterfall'
import { studies as s } from '@waterfallsim/studio/encyclopedia/water-sources'
import { roundMarks } from '@waterfallsim/studio/ui/reference/graph-plot'
import '@waterfallsim/studio/ui/reference/choice-box'
import '@waterfallsim/studio/ui/reference/fall-profile'
import '@waterfallsim/studio/ui/reference/graph-plot'
import '@waterfallsim/studio/ui/reference/quantity-field'
import '@waterfallsim/studio/ui/reference/tool-key'
import '@waterfallsim/studio/ui/reference/track-bar'
import '@waterfallsim/studio/ui/reference/value-list'
import styles from './styles/waterfall-calculator.css'

export interface WaterfallExample {
  label: string
  note: string
  survey: Survey
}

const number = (n: number) => Number(n.toPrecision(4)).toLocaleString('en-US', { maximumSignificantDigits: 4 })
const say = (n: number, unit: string) => `${number(n)} ${unit}`.trim()
const speed = (n: number) => say(n, 'm/s')
const meters = (n: number) => say(n, 'm')
const reading = (label: string, n: number, unit = '') => ({ label, value: say(n, unit) })
const power = (mw: number) => mw >= 1 ? say(mw, 'MW') : mw >= 0.001 ? say(mw * 1000, 'kW') : say(mw * 1e6, 'W')
const methodOptions = Object.entries(methods).map(([id, label]) => ({ id, label }))
const sources = [s.stream, s.critical, s.endDepth, s.flight, s.nappe, s.air, s.roughness, s.jets, s.impact, s.drops, s.power,
  { title: 'Surface tension of ordinary water, 2014 revision', publisher: 'IAPWS', url: 'https://iapws.org/public/documents/CH-L9/Surf-H2O-2014.pdf' },
  { title: 'The 1950 Niagara Treaty', publisher: 'International Joint Commission', url: 'https://www.ijc.org/en/nbc/watershed/faq/2' },
  { title: 'Niagara Falls facts and history', publisher: 'Niagara Falls Tourism', url: 'https://www.niagarafallstourism.com/sites/default/files/2024-06/general-_facts_and_history_2023.pdf' },
]

/** One worksheet for the book toolbar and the worked examples in articles.
 * All state belongs to this instance. No scene settings or animation loop. */
export class WaterfallCalculator extends LitElement {
  static override styles = styles
  static override properties = {
    initial: { attribute: false },
    data: { state: true },
    example: { state: true },
    at: { state: true },
  }
  declare initial?: WaterfallExample
  declare private data: Survey
  declare private example: WaterfallExample
  declare private at: number

  constructor() {
    super()
    this.start(cases.channel)
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('initial')) this.start(this.initial ?? cases.channel)
  }
  private start(example: WaterfallExample) {
    this.example = example
    this.data = example.survey
    this.at = 50
  }
  private input(key: Quantity) {
    const [label, unit, min, max] = measurements[key]
    return html`<quantity-field .label=${label} .unit=${unit} .min=${min} .max=${max} .value=${this.data[key]}
      @adjust=${(event: CustomEvent<number>) => { this.data = { ...this.data, [key]: event.detail } }}></quantity-field>`
  }
  private controls() {
    const examples: WaterfallExample[] = Object.values(cases)
    if (this.initial && !examples.includes(this.initial)) examples.unshift(this.initial)
    return html`<div class="inputs">
      <div class="examples">
        <choice-box label="Starting example" .value=${String(examples.indexOf(this.example))}
          .options=${examples.map(({ label }, i) => ({ id: String(i), label }))}
          @choose=${(e: CustomEvent<string>) => this.start(examples[Number(e.detail)] ?? cases.channel)}></choice-box>
        <tool-key label="Reset" hint="Restore the starting example" @click=${() => this.start(this.example)}></tool-key>
      </div>
      <p>${this.example.note}</p>
      <choice-box label="Calculate from" .options=${methodOptions} .value=${this.data.method}
        @choose=${(e: CustomEvent<Method>) => { this.data = { ...this.data, method: e.detail } }}></choice-box>
      <div class="fields">${repeat(fields(this.data.method), key => key, key => this.input(key))}</div>
      <p>Use a single uninterrupted drop. Measure the wet width across the current, excluding gaps. Angles run down from horizontal.</p>
    </div>`
  }
  private profile(result: Result) {
    const { start, end, power: mw } = result
    const p = section(start, end.drop * this.at / 100)
    return html`<div class="main">
      <div class="top" role="status" aria-label="Waterfall results">
        ${[reading('Flight', end.t, 's'), reading('Entry speed', end.speed, 'm/s'), { label: 'Gross power', value: power(mw) }]
          .map(item => html`<div><span>${item.label}</span><strong>${item.value}</strong></div>`)}
      </div>
      ${result.warnings.map(message => html`<p class="warning">${message}</p>`)}
      <fall-profile .result=${result} .fraction=${this.at / 100}></fall-profile>
      <p>Equal scales. White dots mark tenths of the flight time. The line shows the path of the sheet’s center.</p>
      <track-bar label="Distance below the lip" .min=${0} .max=${100} .step=${1}
        .ticks=${[{ at: 0 }, { at: 50 }, { at: 100 }]} .value=${this.at} .text=${meters(p.drop)}
        @adjust=${(event: CustomEvent<number>) => { this.at = event.detail }}></track-bar>
      <div class="probe">
        <value-list .readings=${[reading('Time', p.t, 's'), reading('Outward', p.x, 'm')]}></value-list>
        <value-list .readings=${[reading('Speed', p.speed, 'm/s'), reading('Liquid thickness', p.thickness * 1000, 'mm')]}></value-list>
      </div>
    </div>`
  }
  private analysis(r: Result) {
    const { start, end, droplet, low, high } = r
    const { diameter, height, spread } = this.data
    const xs = Array.from({ length: 101 }, (_, i) => height * i / 100)
    const range = (label: string, a: number, b: number, unit: string) => ({ label, value: `${number(a)}–${say(b, unit)}` })
    return html`<section class="readings">
      <div>
        <h3>At the lip</h3>
        <value-list .readings=${[
          reading('Discharge', start.flow, 'm³/s'), reading('Per meter of crest', start.q, 'm²/s'),
          reading('Launch speed', start.speed, 'm/s'), reading('Liquid thickness', start.b * 1000, 'mm'),
          ...(start.free ? [reading('Critical depth', start.critical, 'm'), reading('Brink Froude number', r.froude)] : []),
          reading('Reynolds number', start.reynolds), reading('Weber number', start.weber),
        ]}></value-list>
        <p>${start.free ? 'Smooth, nearly level rectangular channel. Subcritical approach and a freely ventilated sheet required.' : 'Launch thickness is measured across the jet, perpendicular to its motion.'}</p>
      </div>
      <div>
        <h3>At the pool</h3>
        <value-list .readings=${[
          reading('Throw', end.x, 'm'), reading('Angle below horizontal', r.inclination, '°'),
          reading('Liquid thickness', end.thickness * 1000, 'mm'), reading('With assumed air', r.envelope * 1000, 'mm'),
          reading('Water mass per second', r.mass, 'kg/s'), reading('Vertical momentum flux', r.normalForce / 1000, 'kN'),
          reading('Maximum warming', r.temperature, '°C'),
        ]}></value-list>
        <p>Intact sheet with no drag. Air changes the estimated envelope only. The power and warming figures use the vertical drop alone.</p>
      </div>
      <div>
        <h3>Below the surface</h3>
        <value-list .readings=${[reading('Jet core length', r.core, 'm'), reading('Center speed at bed depth', r.center, 'm/s')]}></value-list>
        <p>Compare a vertical, unaerated slot jet in still water. The estimate ignores deflection at the bed, breakup, recirculation and scour.</p>
      </div>
      <div>
        <h3>Flow range · ±${number(spread)}%</h3>
        <value-list .readings=${[
          range('Discharge', low.start.flow, high.start.flow, 'm³/s'),
          range('Entry thickness', low.end.thickness * 1000, high.end.thickness * 1000, 'mm'),
          range('Power', low.power * 1000, high.power * 1000, 'kW'),
        ]}></value-list>
        <p>Vary discharge alone around its nominal value. ${start.free ? 'Recalculate the brink for each flow.' : 'Keep the launch velocity fixed.'} This is a sensitivity check.</p>
      </div>
    </section>
    <section class="comparison">
      <div>
        <h3>One drop beside the sheet</h3>
        <p>Release a ${say(diameter, 'mm')} drop from rest in still air at the lip. Compare its downward speed with the sheet’s at the same height. They reach that height at different times.</p>
        <value-list .readings=${[
          reading('Drop flight', droplet.t, 's'), reading('Drop at entry', droplet.speed, 'm/s'),
          reading('Terminal speed', droplet.terminal, 'm/s'), reading('Sheet, vertical component', end.vy, 'm/s'),
        ]}></value-list>
        <p>Falling air in a curtain can carry drops faster. The isolated drop keeps its diameter throughout.</p>
      </div>
      <graph-plot label="Downward speed" x-name="Drop (m)" y-name="Speed (m/s)" .xs=${xs} .at=${this.at}
        .traces=${[{ name: 'Sheet', values: xs.map(d => Math.hypot(start.uy, freeSpeed(d))) }, { name: 'Drop', values: xs.map(d => fallSpeed(d, diameter)) }]}
        .top=${end.vy * 1.05} .xMarks=${roundMarks(height)} .yMarks=${roundMarks(end.vy)}
        .sayX=${meters} .sayY=${speed} @probe=${(event: CustomEvent<number>) => { this.at = event.detail }}></graph-plot>
    </section>`
  }
  private methods() {
    return html`<details>
      <summary>Equations, assumptions and sources</summary>
      <div class="notes">
        <h3>Supply and release</h3>
        <p>Use SI units with g = 9.81 m/s². Approximate fresh water at room temperature by ρ = 1,000 kg/m³, dynamic viscosity μ = 0.001 Pa·s and surface tension σ = 0.073 N/m. For discharge Q and wet width W, q = Q/W.</p>
        <p>For a free overfall, critical depth d<sub>c</sub> = ∛(q²/g), brink depth b = 0.715 d<sub>c</sub> and level launch speed u = q/b. Invert with Q = W√(g(b/0.715)³). Use slope ≤ 0.0025, W ≥ 3 d<sub>c</sub> and drop H > 0.6 d<sub>c</sub>. The brink Froude ratio u/√(gb) describes the chosen rule. The critical section is upstream.</p>
        <p>With a known speed, b = q/u. For launch angle θ, uₓ = u cos θ and uᵧ = u sin θ. Given a measured throw X, t = √(2(H − X tan θ)/g) and u = X/(t cos θ). Both require an unobstructed trajectory.</p>
        <h3>Sheet and spray</h3>
        <p>At distance z below the lip, vᵧ = √(uᵧ² + 2gz), t = 2z/(vᵧ + uᵧ), x = uₓt and v = √(uₓ² + vᵧ²). Liquid thickness is q/v at fixed width. With air fraction C, divide by 1 − C for a uniform mixture moving at the same speed. Real edges have varying void fractions and velocities.</p>
        <p>At release, Re = ρub/μ compares inertia with viscosity. We = ρu²b/σ compares inertia with surface tension. For the laboratory example Carrillo et al. report Re = 94,202 and We = 2,940. Rounded properties and input data give 96,000 and about 2,959 here. Neither number sets a universal breakup height.</p>
        <p>Use the Atlas terminal speed w = 9.65 − 10.3 exp(−0.6D) with diameter D in mm. Constant quadratic drag gives speed w√(1 − exp(−2gz/w²)) and time (w/g) acosh(exp(gz/w²)). This is a still-air, near-sea-level comparison.</p>
        <h3>Energy and the pool</h3>
        <p>Gross power ρgQH is the potential energy lost per second. Complete conversion to heat in the water gives ΔT = gH/4,186. The incoming vertical momentum per second ρQvᵧ is a force scale. A real impact depends on how the water turns and on fluctuations in pressure.</p>
        <p>The ideal slot jet retains its entry speed for 5.2 liquid thicknesses. Beyond that, multiply the speed by √(core length / pool depth). Natural falls often entrain air and lose coherence earlier. These calculations cannot establish bed stability or safe conditions.</p>
        <h3>Research and data</h3>
        <ol>${sources.map(source => html`<li><a href=${source.url} target="_blank" rel="noreferrer">${source.title}</a> · ${source.publisher}</li>`)}</ol>
      </div>
    </details>`
  }
  protected override render() {
    let result: Result | undefined
    let message = ''
    try {
      result = calculate(this.data)
    } catch (e) {
      if (!(e instanceof RangeError)) throw e
      message = e.message
    }
    return html`<div class="sheet">
      <div class="body">
        <div class="work">
          ${this.controls()}
          ${result ? this.profile(result) : html`<p role="alert" class="warning">${message}</p>`}
        </div>
        ${result ? this.analysis(result) : nothing}
        ${this.methods()}
      </div>
    </div>`
  }
}
customElements.define('waterfall-calculator', WaterfallCalculator)
