import { html, LitElement, nothing, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { ScopeFeed } from './color-scope'
import { bandEnabled, bands, bandSampler, soloed, type Band, type GradeSettings } from '../../../simulation/picture/zones'
import { emit } from '../../controls/events'
import { foundation } from '../../controls/foundation'
import './color-scope'
import styles from './color-plot.css'

export const axes = ['Saturation', 'Shift', 'Vibrance', 'Brightness'] as const
export type Axis = (typeof axes)[number]
const limit = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
const tenth = (n: number) => Math.round(n * 10) / 10
const scale = (name: Axis) => (name === 'Brightness' ? 3 : name === 'Shift' ? 180 : 100)
const unit = (name: Axis) => (name === 'Brightness' ? ' EV' : name === 'Shift' ? '°' : '%')
const at = (v: number) => 50 - 35 * limit(v, -1, 1)
const tone = (h: number) => `hsl(${h} 93% 64%)`
const hueAxis = [0, 60, 120, 180, 240, 300, 360]
const grid = Array.from({ length: 361 }, (_, i) => i)
const labels = grid.map((h) => h.toFixed(4))

function contours(s: GradeSettings, shape: number[]) {
  // Include every peak and both shoulders even for a two-degree band
  // centered halfway between grid lines. The response follows the same
  // knots, including feathered edges that wrap around red.
  const points = new Set(grid)
  for (const id of bands) {
    const center = s[`eq${id}Center`]
    const radius = s[`eq${id}Width`] / 2
    const soft = radius * Math.max(0.00001, s[`eq${id}Feather`] / 100)
    points.add(center)
    for (let i = 0; i <= 6; i++) {
      const span = radius - (soft * i) / 6
      points.add((center + span) % 360)
      points.add((center - span + 360) % 360)
    }
  }
  const hues = [...points].sort((a, b) => a - b)
  const x = hues.map((h) => labels[h] ?? h.toFixed(4))
  // Share horizontal path commands across the eight bands. Keep the
  // intermediate vertices here so dash spacing on muted bands stays exact.
  const horizontal = x.map((h) => 'H' + h)
  const traces = bands.map((id) => {
    const sample = bandSampler(s, id)
    const weights = new Float32Array(hues.length)
    const path = ['M0 100']
    for (let i = 0; i < weights.length; i++) {
      weights[i] = sample(hues[i]!)
      if (i && weights[i] === weights[i - 1]) path.push(horizontal[i]!)
      else path.push('L' + x[i] + ' ' + (100 - 67 * weights[i]!).toFixed(2))
    }
    return { id, weights, path: path.join('') + 'L360 100Z' }
  })
  return { shape, x, traces }
}

interface Drag {
  pointer: number
  id: Band
  edge: boolean
  dx: number
  dy: number
}

/** Color band editor. Areas show the feather and Q of each band. The
 * white curve sums the active responses for the displayed parameter. */
export class ColorPlot extends LitElement {
  static override properties = {
    settings: { attribute: false },
    selected: { type: Number },
    axis: {},
    feed: { attribute: false },
    sampleHue: { type: Number },
  }
  static override styles = [...foundation, styles]
  declare settings: GradeSettings
  declare selected: Band | 0
  declare axis: Axis
  declare feed?: ScopeFeed
  declare sampleHue?: number
  private drag: Drag | undefined
  private geometry?: ReturnType<typeof contours>

  private setBand(id: Band, center?: number, value?: number) {
    const bound = scale(this.axis)
    const patch: Partial<GradeSettings> = {}
    if (center !== undefined) patch[`eq${id}Center`] = tenth(limit(center, 0, 360))
    if (value !== undefined) {
      const gain = limit(value, -bound, bound)
      patch[`eq${id}${this.axis}`] = this.axis === 'Brightness' ? Math.round(100 * gain) / 100 : tenth(gain)
    }
    emit(this, 'tune', patch)
  }
  private width(id: Band, degrees: number) {
    emit(this, 'tune', { [`eq${id}Width`]: tenth(limit(degrees, 2, 360)) })
  }
  private dragBand(e: PointerEvent) {
    if (e.type !== 'pointerdown' && !this.drag) return
    const target = e.currentTarget as HTMLElement
    const r = target.getBoundingClientRect()
    const hue = (360 * (e.clientX - r.left)) / r.width
    const value = (scale(this.axis) * (50 - (100 * (e.clientY - r.top)) / r.height)) / 35
    const s = this.settings
    if (e.type === 'pointerdown') {
      if (e.button !== 0 || !e.isPrimary) return
      const handle = (e.target as HTMLElement).closest<HTMLElement>('button')
      const id = bands.find((i) => i === Number(handle?.dataset.band)) ?? (this.selected || 1)
      const edge = !!handle?.hasAttribute('data-edge') || e.altKey
      this.drag = {
        pointer: e.pointerId,
        id,
        edge,
        dx: handle ? s[`eq${id}Center`] - hue : 0,
        dy: handle ? s[`eq${id}${this.axis}`] - value : 0,
      }
      target.setPointerCapture(e.pointerId)
      emit(this, 'select-band', id)
      if (handle) return
    }
    const d = this.drag
    if (!d || d.pointer !== e.pointerId || !target.hasPointerCapture(e.pointerId)) return
    if (d.edge) {
      const arc = Math.abs(((limit(hue, 0, 360) - s[`eq${d.id}Center`] + 540) % 360) - 180)
      this.width(d.id, arc * 2)
    } else {
      this.setBand(d.id, hue + d.dx, value + d.dy)
    }
  }

  private nudge(e: KeyboardEvent, id: Band, edge = false) {
    const s = this.settings
    const dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const dy = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0
    const grow = e.key === 'PageUp' ? 1 : e.key === 'PageDown' ? -1 : 0
    if (!dx && !dy && !grow && e.key !== 'Home') return
    e.preventDefault()
    e.stopPropagation()
    if (edge || grow) {
      this.width(id, e.key === 'Home' ? 90 : s[`eq${id}Width`] + (dx || dy || grow) * (e.shiftKey ? 0.1 : 2))
      return
    }
    const center = s[`eq${id}Center`]
    const step = this.axis === 'Brightness' ? 0.1 : 1
    const x = center + dx * (e.shiftKey ? 0.1 : 1)
    const gain = s[`eq${id}${this.axis}`] + dy * step * (e.shiftKey ? 0.1 : 1)
    if (dx) this.setBand(id, x < 0 ? x + 360 : x > 360 ? x - 360 : x)
    else this.setBand(id, undefined, e.key === 'Home' ? 0 : gain)
  }

  private curve() {
    const s = this.settings
    const solo = soloed(s)
    // A moving gain or amount updates only the summed trace. Keep the
    // static band paths and response weights until the shapes change.
    const shape = bands.flatMap((id) => [
      s[`eq${id}Center`],
      s[`eq${id}Width`],
      s[`eq${id}Feather`],
      s[`eq${id}Q`],
    ])
    const cached = this.geometry
    if (!cached || shape.some((value, i) => value !== cached.shape[i])) this.geometry = contours(s, shape)
    const { x, traces } = this.geometry!
    const mix = s.gradeBypass ? 0 : (s.eqMix * s.gradeMix) / 10000
    const sum = new Float32Array(x.length)
    const shapes = traces.map(({ id, weights, path }) => {
      const on = bandEnabled(s, id, solo)
      const amount = on ? s[`eq${id}Amount`] / 100 : 0
      const gain = s[`eq${id}${this.axis}`] / scale(this.axis)
      if (mix && gain && amount) {
        for (let i = 0; i < weights.length; i++) sum[i] = sum[i]! + weights[i]! * gain * amount
      }
      const cls = on ? (id === this.selected ? 'band active' : 'band') : 'band muted'
      return svg`<path class=${cls} style=${'color:' + tone(s[`eq${id}Center`])}
        d=${path}/>`
    })
    const response = []
    for (let i = 0; i < sum.length; i++) {
      // The solid sum only needs the endpoints of horizontal spans.
      if (sum[i] === sum[i - 1] && sum[i] === sum[i + 1]) continue
      response.push(x[i] + ',' + at(sum[i]! * mix).toFixed(2))
    }
    return svg`${shapes}<polyline class="response" points=${response.join(' ')}/>`
  }
  private handle(id: Band, solo: boolean) {
    const s = this.settings
    const hue = s[`eq${id}Center`]
    const gain = s[`eq${id}${this.axis}`]
    const enabled = bandEnabled(s, id, solo)
    const selected = id === this.selected
    const x = hue / 3.6
    const y = at(gain / scale(this.axis))
    const color = tone(hue)
    return html`<button
      type="button" data-band=${id} class=${enabled ? 'node' : 'node muted'}
      style=${`--hue:${color};left:${x}%;top:${y}%`}
      aria-pressed=${selected}
      aria-label=${`Band ${id} · ${tenth(hue)}° · ${this.axis} ${+gain.toFixed(2)}${unit(this.axis)}`}
      aria-description="Drag or use arrows to adjust hue and the selected parameter. Shift adjusts finely. Page Up and Page Down adjust width. Home resets the vertical value."
      @click=${() => emit(this, 'select-band', id)} @focus=${() => emit(this, 'select-band', id)}
      @keydown=${(e: KeyboardEvent) => this.nudge(e, id)}>${id}</button>
      ${
        selected
          ? [-1, 1].map((sign) => {
              const offset = hue + sign * s[`eq${id}Width`] * 0.5
              const left = offset === 360 ? 100 : ((offset + 360) % 360) / 3.6
              return html`<button class="edge" type="button" data-band=${id} data-edge
          aria-label=${`Band ${id} ${sign < 0 ? 'left' : 'right'} edge · width ${tenth(s[`eq${id}Width`])}°`}
          aria-description="Drag the edge or use arrows to change width. Shift adjusts finely. Home resets width."
          style=${`--hue:${color};left:${left}%`}
          @keydown=${(e: KeyboardEvent) => this.nudge(e, id, true)}></button>`
            })
          : nothing
      }`
  }

  protected override render() {
    const s = this.settings
    const solo = soloed(s)
    const dependencies = [
      this.selected,
      this.axis,
      s.eqMix,
      s.gradeMix,
      s.gradeBypass,
      ...bands.flatMap((i) => [
        s[`eq${i}Center`],
        s[`eq${i}Width`],
        s[`eq${i}Q`],
        s[`eq${i}Feather`],
        s[`eq${i}${this.axis}`],
        s[`eq${i}Amount`],
        +s[`eq${i}Solo`],
        +s[`eq${i}Bypass`],
      ]),
    ]
    const extent = scale(this.axis) + unit(this.axis)
    return html`<div class="display">
      <div class="legend">
        <span class="response-key"></span>${this.axis === 'Shift' ? 'Hue shift' : this.axis}
        <color-scope .feed=${this.feed}></color-scope>
      </div>
      <div class="surface" @pointerdown=${this.dragBand} @pointermove=${this.dragBand}
        @lostpointercapture=${() => {
          this.drag = undefined
        }}>
        <svg viewBox="0 0 360 100" preserveAspectRatio="none" class="plot"
          role="img" aria-label=${this.axis + ' response for eight overlapping hue bands'}>
          <path class="grid" d="M0 15H360M0 32.5H360M0 67.5H360M0 85H360"/>
          ${hueAxis.map((h) => svg`<path class="grid" d=${'M' + h + ' 0V100'}/>`)}
          <path class="zero" d="M0 50H360"/>
          ${guard(dependencies, () => this.curve())}
        </svg>
        <span class="maximum">+${extent}</span><span class="minimum">−${extent}</span>
        ${this.sampleHue === undefined ? nothing : html`<span class="sample" style=${'left:' + this.sampleHue / 3.6 + '%'}></span>`}
        ${bands.map((id) => this.handle(id, solo))}
      </div>
      <div class="ruler" aria-hidden="true">
        ${hueAxis.map((h) => html`<span style=${'left:' + h / 3.6 + '%'}>${h}°</span>`)}
      </div>
    </div>`
  }
}
customElements.define('color-plot', ColorPlot)
