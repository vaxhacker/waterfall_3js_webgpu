import { html, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import {
  curveAnchors,
  effectiveCurve,
  exposedLight,
  fitBend,
  grayResponse,
  highlightChroma,
  printDials,
  printKeys,
  printLooks,
  type CurveAnchor,
} from '../../../simulation/picture/color/print-curve'
import type { Settings } from '../../../simulation/settings/settings'
import { SettingsPanel } from '../../settings/fields'
import '../../settings/preset-picker'
import shared from './color-controls.css'
import styles from './print-curve.css'

const start = -6
const extent = 14
const samples = Array.from({ length: 113 }, (_, i) => start + i / 8)
const x = (ev: number) => ((ev - start) * 100) / extent
const y = (light: number) => 100 - 100 * light
const ticks = [-6, -4, -2, 0, 2, 4, 6, 8]
const sign = (ev: number) => (ev > 0 ? '+' + ev : ev === 0 ? '0 EV' : String(ev))
const line = (value: (ev: number) => number) =>
  samples.map((ev) => x(ev).toFixed(2) + ',' + y(value(ev)).toFixed(3)).join(' ')
const standard = line((ev) => grayResponse(printDials.defaults, ev))
const anchors = Object.keys(curveAnchors) as CurveAnchor[]

/** Show the response to a neutral step wedge. The dashed preview and its
 * draggable nodes show the full curve even when the live mix is very low. */
export class PrintCurve extends SettingsPanel {
  static override properties = { base: { attribute: false } }
  declare base?: Settings
  static override styles = [...SettingsPanel.styles, shared, styles]
  private drag?: { id: number; key: CurveAnchor; pad: HTMLElement; offset: number }
  private adjust(key: CurveAnchor, value: number) {
    const [, min, max] = printDials.controls[key]
    const level = Math.max(min, Math.min(max, Number(value.toFixed(2))))
    this.tune({ ...(this.settings.toneMix ? {} : { toneMix: 100 }), [key]: level })
  }
  private down(e: PointerEvent, key: CurveAnchor) {
    if (this.drag || e.button !== 0 || !e.isPrimary) return
    const pad = e.currentTarget as HTMLElement
    const { top, height } = pad.getBoundingClientRect()
    this.drag = { id: e.pointerId, key, pad, offset: e.clientY - top - height / 2 }
    pad.setPointerCapture(e.pointerId)
    pad.focus({ preventScroll: true })
  }
  private move(e: PointerEvent) {
    if (!this.drag || this.drag.id !== e.pointerId) return
    const { key, offset, pad } = this.drag
    const { y, height } = pad.parentElement!.getBoundingClientRect()
    this.adjust(key, fitBend(this.settings, key, 1 - (e.clientY - offset - y) / height))
  }
  private end(e: PointerEvent) {
    if (this.drag?.id === e.pointerId) delete this.drag
  }
  private keyboard(e: KeyboardEvent, key: CurveAnchor) {
    const [, min, max, step] = printDials.controls[key]
    const value = this.settings[key]
    const unit = step * (e.shiftKey ? 10 : 1)
    const levels: Record<string, number> = {
      ArrowUp: value + unit,
      ArrowRight: value + unit,
      ArrowDown: value - unit,
      ArrowLeft: value - unit,
      Home: min,
      End: max,
    }
    const next = levels[e.key]
    if (next === undefined) return
    e.preventDefault()
    e.stopPropagation()
    this.adjust(key, next)
  }
  private node(key: CurveAnchor) {
    const s = this.settings
    const ev = curveAnchors[key]
    const level = exposedLight(s, 0.18 * 2 ** ev)
    const [name, min, max, , unit] = printDials.controls[key]
    const hint = `${name} at ${ev?sign(ev)+' EV':'middle gray'}. Drag up for more light. Editing a point at zero curve mix enables the curve.`
    return html`<button type="button" class="knot" role="slider" aria-orientation="vertical"
      aria-label=${'Curve point · ' + name} aria-valuemin=${min} aria-valuemax=${max}
      aria-valuenow=${s[key]} aria-valuetext=${s[key] + unit + ' · ' + (level * 100).toFixed(1) + '% output light'}
      data-tip=${hint} aria-description=${hint}
      style=${`left:${x(ev)}%;top:${y(level)}%`}
      @pointerdown=${(e: PointerEvent) => this.down(e, key)} @pointermove=${this.move}
      @lostpointercapture=${this.end} @pointercancel=${this.end} @pointerup=${this.end}
      @keydown=${(e: KeyboardEvent) => this.keyboard(e, key)}></button>`
  }
  private plot() {
    const s = this.settings
    const toneMix = effectiveCurve(s)
    const live = { ...printDials.defaults }
    for (const key of printKeys) live[key] = s[key]
    live.toneMix = toneMix
    return html`<div class="chart">
      <div class="legend">
        <span class="live">Output · ${toneMix.toFixed(1)}%</span>
        <span>Standard</span>
        <span class="full">Full curve</span>
      </div>
      <div class="plot">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Display light versus exposure in stops above 18 percent gray">
          ${ticks.map((ev) => svg`<line x1=${x(ev)} x2=${x(ev)} y1="0" y2="100" class=${ev ? '' : 'origin'}/>`)}
          ${[0, 25, 50, 75, 100].map((level) => svg`<line x1="0" x2="100" y1=${level} y2=${level}/>`)}
          <polyline class="standard" points=${standard}/>
          <polyline class="full" points=${line((ev) => exposedLight(s, 0.18 * 2 ** ev))}/>
          <polyline class="live" points=${line((ev) => grayResponse(live, ev))}/>
        </svg>
        ${anchors.map((key) => this.node(key))}
        ${[0, 50, 100].map((p) => html`<span class="ylabel" style=${'bottom:' + p + '%'}>${p}%</span>`)}
        ${ticks.map((ev) => html`<span class="xlabel" style=${'left:' + x(ev) + '%'}>${sign(ev)}</span>`)}
      </div>
      <div class="bleach" data-tip="Full-curve color retention from minus six to plus eight stops. The marker is where the color begins fading toward white." role="img"
        aria-label=${'Highlight color fades above ' + s.toneWhite + ' stops'}>
        ${samples.map((ev) => html`<i style=${'opacity:' + highlightChroma(s, ev).toFixed(3)}></i>`)}
        <b style=${'left:' + x(s.toneWhite) + '%'}></b>
      </div>
    </div>`
  }
  protected override render() {
    const s = this.settings
    return html`<div class="tone-setup">
      <preset-picker instant subject="Tone curve" .settings=${this.base ?? s} .recipes=${printLooks}></preset-picker>
      <button @click=${() => this.tune(printDials.defaults)} data-tip="Return to the standard print and reset the curve alone.">Reset tone</button>
    </div>
    ${guard([s.gradeMix, s.gradeBypass, ...printKeys.map((key) => s[key])], () => this.plot())}
    ${this.slider('toneMix')}
    <div class="fields">${this.slider('toneGrey')}${this.slider('toneSlope')}
      ${this.slider('toneFloor')}${this.slider('toneToe')}${this.slider('toneShoulder')}
      ${this.slider('toneWhite')}${this.slider('toneBleach')}</div>`
  }
}
customElements.define('print-curve', PrintCurve)
