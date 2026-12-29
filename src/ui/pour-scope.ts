import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { html, LitElement, nothing, svg, type PropertyValues } from 'lit'
import { live } from 'lit/directives/live.js'
import { iceThickness } from '@waterfallsim/studio/scene/environment'
import { iceAge } from '@waterfallsim/studio/scene/ice-cone'
import { riverFlow } from '@waterfallsim/studio/scene/discharge'
import { worksFrame } from '@waterfallsim/studio/scene/headworks'
import { worksRunning } from '@waterfallsim/studio/scene/headworks-design'
import { blendVolume, fraction, shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { HeldSettings } from '@waterfallsim/studio/ui/held-value'
import { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'
import { color } from '@waterfallsim/studio/ui/pour-light'
import labStyles from './styles/pour-beaker.css'
import { mapleGrade, pourModel, releaseChanged, shareSetting, type PourModel } from '@waterfallsim/studio/ui/pour-model'
import { PourPainter } from '@waterfallsim/studio/ui/pour-painter'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { liquidGate, liquidKeys, walkerKeys } from '@waterfallsim/studio/ui/liquid-programs'
import styles from './styles/pour-scope.css'

const pourFields = [
  ...liquidKeys, ...walkerKeys, 'tension', 'magmaViscosity', 'metalTension',
  'flow', 'temperature', 'gravity', 'freeze', 'iceGrowth', 'iceHours',
  'fallDirection', 'riverEnabled', 'riverLinked', 'riverWidth', 'riverDepth', 'riverSpeed',
  'reach', 'lip', 'fallStrength', 'waterfallShape', 'jetLaunch', 'jetAir', 'gasPressure', 'airTemp',
  'fallThickness', 'crestRefract', 'crestClarity', 'worksEnabled',
] as (keyof Settings)[]

export function pourChanged(before: Settings, after: Settings) {
  if (pourFields.some(key => before[key] !== after[key])) return true
  // A design preview computes discharge from its dials. A running
  // reservoir is mutable, so the visible meters also follow its release.
  return worksRunning(after) && (worksFrame(before) !== worksFrame(after) || riverFlow(before) !== riverFlow(after))
}

const percent = (w: number) => w > 0 && w < .001 ? '<0.1%' : w > .999 && w < 1 ? '>99.9%' : `${(100 * w).toFixed(1)}%`
const sampleHint = 'No syrup in this scene. The preview shows a maple sample. Choosing a syrup preset replaces the blend.'
const directions = 'Drag across to split the 100 mL base after bias. Drag up for more marbling, or hold Shift and use ↑ or ↓.'
const ropesHint = 'Drag across the lip to change the number of syrup ropes.'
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
    scene: { attribute: false },
    readTime: { attribute: false },
    running: { type: Boolean },
    walker: { type: Boolean },
    axis: { state: true },
  }
  static override styles = [styles, labStyles]
  declare source: Settings
  declare authored?: Settings
  declare scene?: object | undefined
  declare private axis: 'share' | 'marbling' | undefined
  private grab?: { id: number; x: number; y: number; share: number; pattern: number; held: boolean }
  private readonly gestures = new SceneGesture(this)
  private readonly held = new HeldSettings(this, this.gestures)
  declare readTime?: () => number
  declare running?: boolean
  declare walker?: boolean
  private model!: PourModel
  private painter?: PourPainter
  private phase = 0
  private last?: number
  private sampledAt = -Infinity
  private dirty = true
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly meter = new VisibleMeter(this, 33, () => {
    if (this.dirty) this.draw()
    if (!this.running) return false
    if (this.model?.monitorGate) return true
    if (!this.readTime || this.reduced.matches) return false
    if (this.source.iceGrowth && this.source.airTemp > 0 && this.model.s.freeze) return true
    if (this.source.iceGrowth && this.source.airTemp < 0 && this.model.s.freeze < 100) return true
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
  private get base() {
    return this.authored ?? this.source
  }
  private get blended() {
    return !liquidGate('mixPattern', this.base)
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
    return !was || changed.size !== 1 || !this.model || pourChanged(was, this.source)
  }
  protected override willUpdate() {
    this.model = pourModel(this.source, !!this.walker, this.readTime?.() ?? 0)
    this.dirty = true
  }
  private draw() {
    if (!this.painter || !this.model) return
    const time = this.readTime?.() ?? 0
    if (!this.dirty && releaseChanged(this.model)) {
      // Only the canvas changes while the beaker keeps flowing. Crossing
      // zero, growing ice or Walker's radius gauge also need new readouts.
      if (this.walker || this.source.iceGrowth || !this.model.flow || !riverFlow(this.model.s)) {
        this.requestUpdate()
        return
      }
      this.model = pourModel(this.source, false, time)
      this.dirty = true
    }
    if (!this.dirty && this.last === time) return
    // A routed edit already painted the beaker synchronously. Leave
    // the next motion-only tick to the clock if no newer sample arrives.
    if (!this.walker) {
      const now = performance.now()
      if (this.dirty) this.sampledAt = now
      else if (now - this.sampledAt < 30) return
    }
    if (!this.dirty && this.source.iceGrowth && Math.abs(iceAge(this.model.s) - 5 * iceThickness(this.source, time)) > 1e-9) {
      this.requestUpdate()
      return
    }
    if (!this.dirty && (!this.flows || this.reduced.matches)) return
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
  // so a fingertip can catch the handle without a value jump.
  private take(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0 || e.ctrlKey || this.grab) return
    e.preventDefault()
    const input = e.currentTarget as HTMLInputElement
    const box = input.getBoundingClientRect()
    if (box.width <= 40 || box.height <= 40) return
    input.focus({ preventScroll: true })
    this.gestures.capture(e, () => this.release(e))
    const share = fraction(this.base)
    const held = Math.abs(e.clientX - box.left - 20 - share * (box.width - 40)) < 23
    this.grab = { id: e.pointerId, x: e.clientX, y: e.clientY, share,
      pattern: this.base.mixPattern, held }
  }
  private move(e: PointerEvent) {
    const grab = this.grab
    if (!grab || grab.id !== e.pointerId) return
    const dx = e.clientX - grab.x, dy = e.clientY - grab.y
    if (!this.axis && Math.max(Math.abs(dx), Math.abs(dy)) < 3) return
    const box = (e.currentTarget as HTMLInputElement).getBoundingClientRect()
    if (box.width <= 40 || box.height <= 40) return
    this.axis ??= Math.abs(dx) >= Math.abs(dy) ? 'share' : 'marbling'
    if (this.axis === 'marbling' && !this.blended) return
    // Capture belongs to the visit from pointerdown. Only the axis that
    // won the drag takes priority over its own automation.
    const key = this.axis === 'share' ? 'liquidMix' : 'mixPattern'
    if (!this.held.owns(key, e.pointerId) && !this.held.press(e, key, this.base[key])) return
    if (this.axis === 'marbling') this.pattern(grab.pattern - dy / (box.height - 40))
    else this.share(grab.held ? grab.share + dx / (box.width - 40) : (e.clientX - box.left - 20) / (box.width - 40))
  }
  private drop(e: PointerEvent) {
    if (!this.grab || e.pointerId !== this.grab.id) return
    if (!this.axis && !this.grab.held) {
      const box = (e.currentTarget as HTMLInputElement).getBoundingClientRect()
      if (box.width > 40) this.share((e.clientX - box.left - 20) / (box.width - 40))
    }
    this.release(e)
  }
  private release(e?: PointerEvent) {
    if (e && this.grab?.id !== e.pointerId) return
    delete this.grab
    this.axis = undefined
  }
  private share(w: number) {
    this.write('liquidMix', shareSetting(w, this.base.mixBias))
  }
  private pattern(p: number) {
    this.write('mixPattern', Math.max(0, Math.min(100, Math.round(100 * p))) / 100)
  }
  private write(key: 'liquidMix' | 'mixPattern', value: number) {
    this.held.move(key, value)
    if (value !== this.base[key]) emit(this, 'tune', { [key]: value })
  }
  // At ±4 stops a single screen step can round back to the same raw
  // setting. Give the arrow keys the smallest representable authoring step.
  private stepMix(e: KeyboardEvent) {
    const vertical = e.key === 'ArrowUp' || e.key === 'ArrowDown'
    const key = e.shiftKey && vertical ? 'mixPattern' : 'liquidMix'
    if (this.grab || (key === 'mixPattern' && !this.blended)) {
      if (/^(Arrow|Page|Home$|End$)/.test(e.key)) e.preventDefault()
      return
    }
    if (!this.held.key(e, key, this.base[key])) return
    if (e.key === 'PageUp' || e.key === 'PageDown') return
    e.preventDefault()
    e.stopPropagation()
    if (e.key === 'Home' || e.key === 'End') {
      this.share(e.key === 'End' ? 1 : 0)
      return
    }
    const step = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : -1
    if (key === 'mixPattern') {
      this.pattern(this.base.mixPattern + step * .01)
      return
    }
    const raw = Math.round(this.base.liquidMix * 10) + step
    this.write('liquidMix', Math.max(0, Math.min(1000, raw)) / 10)
  }

  private mix(e: Event) {
    // Mobile range controls can send their own input during capture.
    // The two-axis grab has already resolved this pointer's intent.
    if (this.grab) return
    const next = (e.currentTarget as HTMLInputElement).valueAsNumber / 1000
    this.share(next)
  }

  private strands(e: Event) {
    const syrupWidth = (e.currentTarget as HTMLInputElement).valueAsNumber
    this.held.move('syrupWidth', syrupWidth)
    if (syrupWidth !== this.base.syrupWidth) emit(this, 'tune', { syrupWidth })
  }

  private dose(letter: 'C' | 'D') {
    const key = `mixDose${letter}` as const
    const value = this.held.value(key, this.base[key])
    const tint = color(letter === 'C' ? this.model.c : this.model.d, 1.7)
    const hint = `Drag up to add ${this.source[`liquid${letter}`]} from inlet ${letter}. The base stays at 100 mL.`
    return html`<label class=${'dose ' + letter} data-tip=${hint} style=${`--level:${value / 2}%;--fluid:${tint}`}>
      <strong>${letter}</strong><span>200</span>
      <span class="tube">
        <i></i>
        <input type="range" min="0" max="200" step=".1" aria-orientation="vertical"
          aria-label=${'Beaker dose ' + letter} aria-description=${hint} aria-valuetext=${value.toFixed(1) + ' mL'}
          .value=${live(String(value))}
          @pointerdown=${(event: PointerEvent) => this.held.press(event, key, value)} @keydown=${inputDispatcher.focused((event: KeyboardEvent) => this.held.key(event, key, value))}
          @input=${(event: Event) => {
            const next = (event.currentTarget as HTMLInputElement).valueAsNumber
            this.held.move(key, next)
            if (next !== this.base[key]) emit(this, 'tune', { [key]: next })
          }}>
      </span>
      <b>${Number(value.toFixed(1))}</b><span>mL</span>
    </label>`
  }

  protected override render() {
    const { s, w, flight, sticky, radius, drag, reference, turns, maple, volume } = this.model
    const ropes = this.held.value('syrupWidth', this.base.syrupWidth)
    const status = reference ? 'Maple sample' : !this.flows ? 'Still sample' : ''
    const share = fraction(this.base), batch = blendVolume(this.base)
    const ratio = batch === 100 ? percent(share) : `${percent(share)} of the base, ${percent(100 * share / batch)} of the batch`
    const syrup = maple > 0 ? mapleGrade(s.syrupTransmission) + ' maple'
      : shareOf(s, 'Molasses') ? (shareOf(s, 'Honey') ? 'Honey & molasses' : 'Molasses') : 'Honey'
    return html`<div class=${this.walker ? 'meter copper' : 'meter mix'}>
      ${this.walker ? html`<div class="caption">
        <b data-tip=${reference ? sampleHint : nothing}>${status || syrup}</b>
        <span data-tip=${reference ? sampleHint : nothing}>${reference ? 'Preview only' : percent(sticky) + ' syrup'}</span>
      </div>` : html`<div class="caption">
        <b>${volume.toFixed(1)} mL</b>
        <span>${status || '500 mL capacity'}</span>
        <b data-tip="Estimated sample mass from the blended density and total volume. Volumes add directly.">${(s.density * volume / 1000).toFixed(1)} g</b>
      </div>`}
      <div class="glass">
        <canvas aria-hidden="true"></canvas>
        ${this.walker ? html`
          <div class="reed" aria-hidden="true" style=${`--ropes:${(ropes - 1) / 11 * 100}%`}>
            <span>${ropes.toFixed(1)}</span>
          </div>
          <input type="range" min="1" max="12" step=".1" .value=${live(String(ropes))}
            aria-label="Ropes in sight glass" aria-valuetext=${ropes.toFixed(1) + ' ropes'}
            data-tip=${ropesHint} aria-description=${ropesHint}
            @pointerdown=${(e: PointerEvent) => this.held.press(e, 'syrupWidth', ropes)} @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.held.key(e, 'syrupWidth', ropes))}
            @input=${this.strands}>` : html`
          <div aria-hidden="true" class="balance" data-axis=${this.axis ?? nothing} ?data-mixing=${this.blended}
            style=${`--share:${share * 100}%;--pattern:${100 - 100 * this.base.mixPattern}%`}>
            <i></i><span></span>
            <svg viewBox="0 0 40 40" fill="none" stroke-linejoin="round" stroke-linecap="round">
              <path class="x" d="M3 20L9 15M3 20L9 25M3 20H37M37 20L31 15M37 20L31 25"/>
              <path class="y" d="M20 3L15 9M20 3L25 9M20 3V37M20 37L15 31M20 37L25 31"/>
            </svg>
          </div>
          <input type="range" min="0" max="1000" step="1" .value=${live(String(Math.round(share * 1000)))}
            aria-label="Final B share" aria-valuetext=${ratio} aria-description=${directions}
            data-tip=${directions} @input=${this.mix} @keydown=${inputDispatcher.focused(this.stepMix)}
            @pointerdown=${this.take} @pointermove=${this.move} @pointerup=${this.drop}
            @pointercancel=${this.release} @lostpointercapture=${this.release}>
          ${this.dose('C')}${this.dose('D')}`}
      </div>
      ${this.walker ? html`<div class="gauges" aria-hidden="true">
        ${gauge(Math.log(drag) / Math.log(81), ['1', '3', '9', '27', '81'])}
        ${gauge(radius, ['0', '25', '50', '75', '100'])}
      </div>` : html`<div class="axes">
        <span>↔ B ${(w * 100).toFixed(1)} mL</span>
        <span>↕ Marbling ${this.model.distinct ? Math.round(s.mixPattern * 100) + '%' : 'off'}</span>
      </div>`}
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
