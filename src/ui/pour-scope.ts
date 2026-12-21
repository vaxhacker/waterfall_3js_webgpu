import { requiredElements } from './required-element'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { live } from 'lit/directives/live.js'
import { iceThickness } from '../sim/environment'
import { shareOf } from '../sim/liquid-mix'
import type { Settings } from '../sim/settings'
import { emit } from './events'
import { color } from './pour-light'
import { mapleGrade, pourModel, shareSetting, type PourModel } from './pour-model'
import { PourPainter } from './pour-painter'
import { VisibleMeter } from './visible-meter'
import { liquidKeys, walkerKeys } from './liquid-programs'
import styles from './styles/pour-scope.css'

export const pourFields = [
  ...liquidKeys, ...walkerKeys, 'flow', 'temperature', 'gravity', 'freeze', 'iceGrowth', 'iceHours',
  'fallDirection', 'riverEnabled', 'riverLinked', 'riverWidth', 'riverDepth', 'riverSpeed',
  'reach', 'lip', 'fallStrength', 'waterfallShape', 'jetLaunch', 'jetAir', 'gasPressure', 'airTemp',
  'fallThickness', 'crestRefract', 'crestClarity',
] as (keyof Settings)[]

const percent = (w: number) => (100 * w).toFixed(1) + '%'
const sampleHint = 'No syrup in this scene. The preview shows a maple sample. Choosing a syrup preset replaces the blend.'
const directions = 'Drag across the pour to set the final B share. Ratio bias stays in place.'
const reading = (name: string, value: string) => html`<div><dt>${name}</dt><dd>${value}</dd></div>`

export class PourScope extends LitElement {
  static override properties = {
    source: { attribute: false },
    readTime: { attribute: false },
    running: { type: Boolean },
    walker: { type: Boolean },
  }
  static override styles = [styles]
  declare source: Settings
  declare readTime?: () => number
  declare running?: boolean
  declare walker?: boolean
  private model!: PourModel
  private painter?: PourPainter
  private phase = 0
  private last?: number
  private dirty = true
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly meter = new VisibleMeter(this, 33, () => {
    if (this.dirty) this.draw()
    if (!this.running || !this.readTime || this.reduced.matches) return false
    if (this.source.iceGrowth && this.source.airTemp > 0 && this.model.s.freeze) return true
    return !!(this.flows && (this.source.fallDirection || (this.model.separated && this.source.mixSpeed)))
  }, () => this.draw())
  private readonly size = new ResizeObserver(([entry]) => {
    if (!entry) return
    const canvas = entry.target as HTMLCanvasElement
    const rect = entry.contentRect
    if (!rect.width || !rect.height) return
    canvas.width = Math.round(rect.width * devicePixelRatio)
    canvas.height = Math.round(rect.height * devicePixelRatio)
    this.dirty = true
    if (this.meter.shown) this.draw()
  })
  private get flows() {
    return this.model.section.unitFlow > 0 && this.model.s.freeze < 100
  }
  private readonly changed = () => {
    this.dirty = true
    this.requestUpdate()
  }
  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.changed)
    if (this.painter) this.attach()
  }
  override disconnectedCallback() {
    this.size.disconnect()
    this.reduced.removeEventListener('change', this.changed)
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
    this.attach()
  }
  private attach() {
    const canvas = requiredElements(this.renderRoot)<HTMLCanvasElement>('canvas')
    this.painter ??= new PourPainter(canvas)
    this.size.observe(canvas)
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    const was = changed.get('source')
    return !was || changed.size !== 1 || !this.model || pourFields.some(key => was[key] !== this.source[key])
  }
  protected override willUpdate() {
    this.model = pourModel(this.source, !!this.walker, this.readTime?.() ?? 0)
    this.dirty = true
  }
  private draw() {
    if (!this.painter || !this.model) return
    const time = this.readTime?.() ?? 0
    if (!this.dirty && this.last === time) return
    if (!this.dirty && this.source.iceGrowth && this.model.s.freeze !== 500 * iceThickness(this.source, time)) {
      this.requestUpdate()
      return
    }
    // Integrate rather than multiplying a new speed by the age of a scene.
    const previous = this.last ?? time
    if (this.flows && !this.reduced.matches) {
      if (time < previous) this.phase = 0
      else this.phase += (time - previous) * this.source.fallDirection / this.model.flight
    }
    this.last = time
    this.painter.draw(this.model, !!this.walker, this.reduced.matches ? 0 : time, this.phase)
    this.dirty = false
  }

  // At ±4 stops a single screen step can round back to the same raw
  // setting. Give the arrow keys the smallest representable authoring step.
  private stepMix(e: KeyboardEvent) {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1
      : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
    if (!step) return
    e.preventDefault()
    e.stopPropagation()
    const raw = Math.round(this.source.liquidMix * 10) + step
    emit(this, 'tune', { liquidMix: Math.max(0, Math.min(1000, raw)) / 10 })
  }

  private mix(e: Event) {
    const next = (e.currentTarget as HTMLInputElement).valueAsNumber / 1000
    emit(this, 'tune', { liquidMix: shareSetting(next, this.source.mixBias) })
  }

  protected override render() {
    const { s, a, b, w, flight, sticky, radius, drag, reference, turns, maple } = this.model
    const status = reference ? 'Maple sample' : !this.flows ? 'Still sample' : ''
    const syrup = maple > 0 ? mapleGrade(s.syrupTransmission) + ' maple'
      : shareOf(s, 'Molasses') ? (shareOf(s, 'Honey') ? 'Honey & molasses' : 'Molasses') : 'Honey'
    return html`<div class="meter">
      ${this.walker ? html`<div class="caption">
        <b data-tip=${reference ? sampleHint : nothing}>${status || syrup}</b>
        <span data-tip=${reference ? sampleHint : nothing}>${reference ? 'Preview only' : percent(sticky) + ' syrup'}</span>
      </div>` : html`<div class="caption">
        <b>A · ${percent(1 - w)}</b><span>${status || flight.toFixed(2) + ' s flight'}</span><b>B · ${percent(w)}</b>
      </div>`}
      <div class="glass">
        <canvas aria-hidden="true"></canvas>
        ${this.walker ? nothing : html`
          <div class="balance" style=${'--a:' + color(a, 1.38) + ';--b:' + color(b, 1.38) + ';--share:' + percent(w)}></div>
          <input type="range" min="0" max="1000" step="1" .value=${live(String(Math.round(w * 1000)))}
            aria-label="Final B share" aria-valuetext=${percent(w)} aria-description=${directions}
            data-tip=${directions} @input=${this.mix} @keydown=${this.stepMix}>`}
      </div>
      <dl aria-live="off">${this.walker ? html`
        ${reading('Drag', drag.toFixed(2) + '×')}${reading('Flight', flight.toFixed(2) + ' s')}
        ${reading('Thread radius', percent(radius))}${reading('Coil', turns.toFixed(2) + ' Hz')}` : html`
        ${reading('Viscosity', s.viscosity.toFixed(2) + ' mPa·s')}${reading('Density', s.density.toFixed(1) + ' kg/m³')}
        ${reading('Tension', s.tension.toFixed(1) + ' mN/m')}${reading('Index', s.ior.toFixed(4))}`}
      </dl>
    </div>`
  }
}
customElements.define('pour-scope', PourScope)
