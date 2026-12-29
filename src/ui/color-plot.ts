import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, svg, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { ScopeFeed } from '@waterfallsim/studio/ui/color-scope'
import { bandEnabled, bands, bandSampler, soloed, type Band, type GradeSettings } from '@waterfallsim/studio/scene/zones'
import { emit } from '@waterfallsim/studio/ui/events'
import { ColorDrag, colorHold } from '@waterfallsim/studio/ui/color-panel'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import '@waterfallsim/studio/ui/color-scope'
import styles from './styles/color-plot.css'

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
    // At 359.5° with width 2°, full feather and Q = 1, the nearest whole degrees
    // on both sides have weight 0.5. Sampling the center explicitly keeps the peak
    // at 1.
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
  id: Band
  edge: boolean
  side: number
  center: number
  gain: number
  width: number
  relative: boolean
  x: number
  y: number
}

/** Color band editor. Areas show the feather and Q of each band. The
 * white curve sums the active responses for the displayed parameter. */
export class ColorPlot extends LitElement {
  static override properties = {
    settings: { attribute: false },
    base: { attribute: false },
    scene: { attribute: false },
    selected: { type: Number },
    axis: {},
    feed: { attribute: false },
    sampleHue: { type: Number },
  }
  static override styles = [...foundation, styles, colorHold]
  declare settings: GradeSettings
  declare base?: GradeSettings
  declare scene?: object | undefined
  declare selected: Band | 0
  declare axis: Axis
  declare feed?: ScopeFeed
  declare sampleHue?: number
  private readonly drag = new ColorDrag<Drag>(this)
  get pointerEdit(): Drag | undefined { return this.drag.handle }
  private get saved() { return this.base ?? this.settings }
  private geometry?: ReturnType<typeof contours>

  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('axis') || (changes.has('selected') && this.drag.handle?.id !== this.selected)) this.drag.retire()
  }
  private setBand(event: PointerEvent | KeyboardEvent, id: Band, center?: number, value?: number) {
    const bound = scale(this.axis)
    const patch: Partial<GradeSettings> = {}
    const drag = event instanceof PointerEvent ? this.drag.current(event) : undefined
    if (center !== undefined) {
      const key = `eq${id}Center` as const
      const next = center === drag?.center ? center : tenth(limit(center, 0, 360))
      if (this.drag.change(event, key, this.saved[key], next, drag?.center)) patch[key] = next
    }
    if (value !== undefined) {
      const key = `eq${id}${this.axis}` as const
      const gain = limit(value, -bound, bound)
      const next = value === drag?.gain ? value : this.axis === 'Brightness' ? Math.round(100 * gain) / 100 : tenth(gain)
      if (this.drag.change(event, key, this.saved[key], next, drag?.gain)) patch[key] = next
    }
    if (Object.keys(patch).length) emit(this, 'tune', patch)
  }
  private width(event: PointerEvent | KeyboardEvent, id: Band, degrees: number) {
    const key = `eq${id}Width` as const
    const start = event instanceof PointerEvent ? this.drag.current(event)?.width : undefined
    const next = degrees === start ? degrees : tenth(limit(degrees, 2, 360))
    if (this.drag.change(event, key, this.saved[key], next, start)) emit(this, 'tune', { [key]: next })
  }
  private dragBand(e: PointerEvent) {
    if (e.type !== 'pointerdown' && !this.drag.current(e)) return
    const target = e.currentTarget as HTMLElement
    const r = target.getBoundingClientRect()
    if (!r.width || !r.height) return
    const hue = (360 * (e.clientX - r.left)) / r.width
    const value = (scale(this.axis) * (50 - (100 * (e.clientY - r.top)) / r.height)) / 35
    const s = this.saved
    if (e.type === 'pointerdown') {
      const handle = (e.target as HTMLElement).closest<HTMLElement>('button')
      const id = bands.find((i) => i === Number(handle?.dataset.band)) ?? (this.selected || 1)
      const side = Number(handle?.dataset.edge ?? 0)
      const center = s[`eq${id}Center`], gain = s[`eq${id}${this.axis}`], width = s[`eq${id}Width`]
      if (!this.drag.start(e, {
        id, center, gain, width, side, edge: !!side || e.altKey,
        relative: !!handle, x: hue, y: value,
      })) return
      emit(this, 'select-band', id)
      if (handle) return
    }
    const d = this.drag.current(e)
    if (!d) return
    if (d.edge) {
      const arc = Math.abs(((limit(hue, 0, 360) - d.center + 540) % 360) - 180)
      if (d.side) this.width(e, d.id, d.width + d.side * (hue - d.x) * 2)
      else if (d.relative) this.width(e, d.id, hue === d.x ? d.width : Math.abs(hue - d.x) * 2)
      else this.width(e, d.id, arc * 2)
    } else if (d.relative) {
      this.setBand(e, d.id, d.center + (hue - d.x), d.gain + (value - d.y))
    } else {
      this.setBand(e, d.id, hue, value)
    }
    if (e.type === 'pointerup') this.drag.end(e)
  }

  private nudge(e: KeyboardEvent, id: Band, edge = false) {
    const s = this.saved
    const dx = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    const dy = e.key === 'ArrowUp' ? 1 : e.key === 'ArrowDown' ? -1 : 0
    const grow = e.key === 'PageUp' ? 1 : e.key === 'PageDown' ? -1 : 0
    if (!dx && !dy && !grow && e.key !== 'Home') return
    e.preventDefault()
    e.stopPropagation()
    if (edge || grow) {
      this.width(e, id, e.key === 'Home' ? 90 : s[`eq${id}Width`] + (dx || dy || grow) * (e.shiftKey ? 0.1 : 2))
      return
    }
    const center = s[`eq${id}Center`]
    const step = this.axis === 'Brightness' ? 0.1 : 1
    const x = center + dx * (e.shiftKey ? 0.1 : 1)
    const gain = s[`eq${id}${this.axis}`] + dy * step * (e.shiftKey ? 0.1 : 1)
    if (dx) this.setBand(e, id, x < 0 ? x + 360 : x > 360 ? x - 360 : x)
    else this.setBand(e, id, undefined, e.key === 'Home' ? 0 : gain)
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
    // Two 50% mixes leave a quarter of the plotted excursion. A full +3 EV peak
    // then sits at y = 50 − 35/4 = 41.25. The chart shows dial response. The
    // shader applies EQ in stops and blends the result in light.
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
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.nudge(e, id))}>${id}</button>
      ${
        selected
          ? [-1, 1].map((sign) => {
              const offset = hue + sign * s[`eq${id}Width`] * 0.5
              const left = offset === 360 ? 100 : ((offset + 360) % 360) / 3.6
              return html`<button class="edge" type="button" data-band=${id} data-edge=${sign}
          aria-label=${`Band ${id} ${sign < 0 ? 'left' : 'right'} edge · width ${tenth(s[`eq${id}Width`])}°`}
          aria-description="Drag the edge or use arrows to change width. Shift adjusts finely. Home resets width."
          style=${`--hue:${color};left:${left}%`}
          @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.nudge(e, id, true))}></button>`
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
      <div class="surface" @pointerdown=${this.dragBand} @pointermove=${this.dragBand} @pointerup=${this.dragBand}
        @pointercancel=${this.drag.end} @lostpointercapture=${this.drag.end}>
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
