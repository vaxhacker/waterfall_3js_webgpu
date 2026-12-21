import { requiredElements } from './required-element'
import { html, LitElement, nothing, svg, type PropertyValues } from 'lit'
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

const percent = (w: number) => w > 0 && w < .001 ? '<0.1%' : w > .999 && w < 1 ? '>99.9%' : `${(100 * w).toFixed(1)}%`
const sampleHint = 'No syrup in this scene. The preview shows a maple sample. Choosing a syrup preset replaces the blend.'
const directions = 'Drag across for final B share or up for more marbling. Shift and ↑ or ↓ change marbling. The bias stays in place.'
const ropes = 'Drag across the lip to change the number of syrup ropes.'
const reading = (name: string, value: string) => html`<div><dt>${name}</dt><dd>${value}</dd></div>`

// Separate the printed scale from the live needles. Flight drag spans
// a wide range, so its gauge advances logarithmically.
const ticks = Array.from({ length: 21 }, (_, i) =>
  svg`<path d=${i % 5 ? 'M60 10v4' : 'M60 10v8'} transform=${`rotate(${i * 7 - 70} 60 60)`}/>`)
function gauge(value: number, labels: readonly string[]) {
  const angle = Math.min(1, Math.max(0, value)) * 140 - 70
  return svg`<svg viewBox="0 0 120 65" aria-hidden="true">
    <path d="M8 43A55 55 0 0 1 112 43" fill="none" stroke="#673617"/>
    <g stroke="currentColor" stroke-width="1.5">${ticks}</g>
    ${labels.map((label, i) => {
      const a = (i - 2) * Math.PI * 35 / 180
      return svg`<text text-anchor="middle" x=${60 + 38 * Math.sin(a)} y=${64 - 38 * Math.cos(a)}>${label}</text>`
    })}
    <path d="M58 60L60 11 62 60Z" fill="#b03d17" transform=${`rotate(${angle} 60 60)`}/>
    <circle cx="60" cy="60" r="4" fill="#62351a" stroke="#c08338"/>
  </svg>`
}

export class PourScope extends LitElement {
  static override properties = {
    source: { attribute: false },
    authored: { attribute: false },
    readTime: { attribute: false },
    running: { type: Boolean },
    walker: { type: Boolean },
    axis: { state: true },
  }
  static override styles = [styles]
  declare source: Settings
  declare authored?: Settings
  declare private axis: 'share' | 'marbling' | undefined
  private grab?: { id: number; x: number; y: number; share: number; pattern: number; held: boolean }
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
    return !!(this.flows && (this.source.fallDirection || (this.model.separated && this.source.mixSpeed) ||
      (!this.walker && this.model.oil && this.source.slickRate)))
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
  private get blended() {
    return this.model.w > 0 && this.model.w < 1 && this.source.liquid !== this.source.liquidB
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
    this.release()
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

  // Choose the dominant axis once per gesture. A grab keeps its offset
  // so a fingertip can catch the ring anywhere without a value jump.
  private take(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || this.grab) return
    e.preventDefault()
    const input = e.currentTarget as HTMLInputElement
    input.focus({ preventScroll: true })
    input.setPointerCapture(e.pointerId)
    const box = input.getBoundingClientRect()
    const share = this.model.w
    const held = Math.abs(e.clientX - box.left - 20 - share * (box.width - 40)) < 23
    this.grab = { id: e.pointerId, x: e.clientX, y: e.clientY, share,
      pattern: (this.authored ?? this.source).mixPattern, held }
  }
  private move(e: PointerEvent) {
    const grab = this.grab
    if (!grab || grab.id !== e.pointerId) return
    const dx = e.clientX - grab.x, dy = e.clientY - grab.y
    if (!this.axis && Math.max(Math.abs(dx), Math.abs(dy)) < 3) return
    this.axis ??= Math.abs(dx) >= Math.abs(dy) ? 'share' : 'marbling'
    if (this.axis === 'marbling' && !this.blended) return
    const box = (e.currentTarget as HTMLInputElement).getBoundingClientRect()
    if (this.axis === 'marbling') this.pattern(grab.pattern - dy / Math.max(1, box.height - 40))
    else this.share(grab.held ? grab.share + dx / (box.width - 40) : (e.clientX - box.left - 20) / (box.width - 40))
  }
  private drop(e: PointerEvent) {
    if (!this.grab || e.pointerId !== this.grab.id) return
    if (!this.axis && !this.grab.held) {
      const box = (e.currentTarget as HTMLInputElement).getBoundingClientRect()
      this.share((e.clientX - box.left - 20) / (box.width - 40))
    }
    this.release()
  }
  private release() {
    delete this.grab
    this.axis = undefined
  }
  private share(w: number) {
    const liquidMix = shareSetting(w, this.source.mixBias)
    if (liquidMix !== (this.authored ?? this.source).liquidMix) emit(this, 'tune', { liquidMix })
  }
  private pattern(p: number) {
    if (!this.blended) return
    const mixPattern = Math.max(0, Math.min(100, Math.round(100 * p))) / 100
    if (mixPattern !== (this.authored ?? this.source).mixPattern) emit(this, 'tune', { mixPattern })
  }
  // At ±4 stops a single screen step can round back to the same raw
  // setting. Give the arrow keys the smallest representable authoring step.
  private stepMix(e: KeyboardEvent) {
    if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault()
      e.stopPropagation()
      this.share(e.key === 'End' ? 1 : 0)
      return
    }
    const step = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1
      : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0
    if (!step) return
    e.preventDefault()
    e.stopPropagation()
    const base = this.authored ?? this.source
    if (e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      this.pattern(base.mixPattern + step * .01)
      return
    }
    const raw = Math.round(base.liquidMix * 10) + step
    emit(this, 'tune', { liquidMix: Math.max(0, Math.min(1000, raw)) / 10 })
  }

  private mix(e: Event) {
    const next = (e.currentTarget as HTMLInputElement).valueAsNumber / 1000
    this.share(next)
  }

  private strands(e: Event) {
    const syrupWidth = (e.currentTarget as HTMLInputElement).valueAsNumber
    if (syrupWidth !== (this.authored ?? this.source).syrupWidth) emit(this, 'tune', { syrupWidth })
  }

  protected override render() {
    const { s, a, b, w, flight, sticky, radius, drag, reference, turns, maple } = this.model
    const status = reference ? 'Maple sample' : !this.flows ? 'Still sample' : ''
    const syrup = maple > 0 ? mapleGrade(s.syrupTransmission) + ' maple'
      : shareOf(s, 'Molasses') ? (shareOf(s, 'Honey') ? 'Honey & molasses' : 'Molasses') : 'Honey'
    return html`<div class=${this.walker ? 'meter copper' : 'meter mix'}>
      ${this.walker ? html`<div class="caption">
        <b data-tip=${reference ? sampleHint : nothing}>${status || syrup}</b>
        <span data-tip=${reference ? sampleHint : nothing}>${reference ? 'Preview only' : percent(sticky) + ' syrup'}</span>
      </div>` : html`<div class="caption">
        <b>A · ${percent(1 - w)}</b>
        <span>${this.axis === 'marbling' && this.blended ? 'Marbling ' + Math.round(s.mixPattern * 100) + '%' : status || flight.toFixed(2) + ' s flight'}</span>
        <b>B · ${percent(w)}</b>
      </div>`}
      <div class="glass">
        <canvas aria-hidden="true"></canvas>
        ${this.walker ? html`
          <div class="reed" aria-hidden="true" style=${`--ropes:${(s.syrupWidth - 1) / 11 * 100}%`}>
            <span>${s.syrupWidth.toFixed(1)}</span>
          </div>
          <input type="range" min="1" max="12" step=".1" .value=${live(String(s.syrupWidth))}
            aria-label="Ropes in sight glass" aria-valuetext=${s.syrupWidth.toFixed(1) + ' ropes'}
            data-tip=${ropes} aria-description=${ropes} @input=${this.strands}>` : html`
          <div aria-hidden="true" class="balance" data-axis=${this.axis ?? nothing} ?data-mixing=${this.blended}
            style=${`--a:${color(a, 1.38)};--b:${color(b, 1.38)};--share:${percent(w)};--pattern:${percent(this.blended ? 1 - s.mixPattern : .5)}`}>
            <i></i><span></span>
            ${this.blended ? html`<em>Marbling</em>` : nothing}
            <svg viewBox="0 0 44 44" fill="none" stroke-linejoin="round" stroke-linecap="round">
              <circle cx="22" cy="22" r="9.5" stroke="#1c1011" stroke-width="6"></circle>
              <circle cx="22" cy="22" r="9.5" stroke="#fff1be" stroke-width="2.5"></circle>
              <path class="x" d="M8 17l-6 5 6 5ZM36 17l6 5-6 5Z"></path>
              <path class="y" d="M17 8l5-6 5 6ZM17 36l5 6 5-6Z"></path>
            </svg>
          </div>
          <input type="range" min="0" max="1000" step="1" .value=${live(String(Math.round(w * 1000)))}
            aria-label="Final B share" aria-valuetext=${percent(w)} aria-description=${directions}
            data-tip=${directions} @input=${this.mix} @keydown=${this.stepMix}
            @pointerdown=${this.take} @pointermove=${this.move} @pointerup=${this.drop}
            @pointercancel=${this.release} @lostpointercapture=${this.release}>`}
      </div>
      ${this.walker ? html`<div class="gauges" aria-hidden="true">
        ${gauge(Math.log(drag) / Math.log(81), ['1', '3', '9', '27', '81'])}
        ${gauge(radius, ['0', '25', '50', '75', '100'])}
      </div>` : nothing}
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
