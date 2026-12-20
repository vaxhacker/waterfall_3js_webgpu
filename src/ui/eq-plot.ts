import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { hasGain, hasQ, toneCurve, type EQScope, type TonePoint } from '../sim/equalizer'
import type { MeterId, SpectrumReader } from '../sim/mixer'
import { emit } from './fields'
import style from './styles/eq-plot.css'

export const plotFrequencies = Array.from({ length: 361 }, (_, i) => 20 * 1000 ** (i / 360))
const limit = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n))
const x = (hz: number) => 4 + (92 * Math.log10(hz / 20)) / 3
const y = (gain: number) => 50 - limit(gain, -18, 18) * 2.4
const position = (point: TonePoint) => (hasGain(point.type) ? point.gain : 4.5 * Math.log2(point.q))
const fixed = (n: number) => n.toFixed(2)
const scale = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]
const notes = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const ticks = scale.map((hz) => 'M' + fixed(x(hz)) + ' 3V97').join('')
export type PointEdit = { index: number; hz: number; gain: number; q?: number }
type Drag = { id: number; index: number; u: number; v: number; point: TonePoint; absolute: boolean }

/** One editing surface for channels, output and input. The live display
 * draws into three SVG paths without rerendering the sliders or the curve. */
class EqPlot extends LitElement {
  static override properties = {
    points: { attribute: false },
    curve: { attribute: false },
    frequencies: { attribute: false },
    other: { attribute: false },
    selected: { type: Number },
    label: {},
    bus: {},
    bypass: { type: Boolean, reflect: true },
    sampleRate: { type: Number },
    spectrum: { attribute: false },
    scope: { attribute: false },
    pre: { type: Boolean },
    fft: { type: Boolean },
    wave: { type: Boolean },
    frozen: { type: Boolean },
    studio: { type: Boolean, reflect: true },
  }
  static override styles = style
  declare points: readonly TonePoint[]
  declare curve?: readonly number[]
  declare frequencies?: readonly number[]
  declare other?: readonly number[]
  declare selected: number
  declare label: string
  declare bypass?: boolean
  declare bus?: MeterId
  declare spectrum?: SpectrumReader
  declare sampleRate?: number
  declare scope?: EQScope
  declare fft?: boolean
  declare wave?: boolean
  declare pre?: boolean
  declare frozen?: boolean
  declare studio?: boolean
  private pointer: Drag | undefined
  private timer: number | undefined
  private visible = false
  private observer: IntersectionObserver | undefined
  private reader: ReturnType<EQScope['open']> | undefined
  private readonly bins = new Float32Array(180)
  private readonly left = new Float32Array(320)
  private readonly right = new Float32Array(320)
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  override connectedCallback() {
    super.connectedCallback()
    this.observer ??= new IntersectionObserver((entries) => {
      this.visible = !!entries.at(-1)?.isIntersecting
      this.follow()
    })
    this.observer.observe(this)
    document.addEventListener('visibilitychange', this.follow)
  }
  override disconnectedCallback() {
    this.observer?.disconnect()
    document.removeEventListener('visibilitychange', this.follow)
    this.pointer = undefined
    this.visible = false
    this.follow()
    super.disconnectedCallback()
  }
  protected override updated(changes: PropertyValues<this>) {
    if (changes.has('scope') || changes.has('bus') || changes.has('pre')) this.stop()
    this.follow()
  }
  private clear() {
    for (const line of this.renderRoot.querySelectorAll('.trace')) line.removeAttribute('d')
  }
  private stop(retain = false) {
    clearTimeout(this.timer)
    this.timer = undefined
    this.reader?.close()
    this.reader = undefined
    if (!retain) this.clear()
  }
  private follow = () => {
    const ready = this.isConnected && this.visible && !document.hidden
    const live = this.studio ? this.scope && (this.fft || this.wave) : this.spectrum && this.bus
    if (!ready || !live || this.frozen) {
      const retain = this.isConnected && live && this.frozen
      if (this.timer !== undefined) this.stop(!!retain)
      else if (!retain) this.clear()
      return
    }
    if (this.timer === undefined) {
      this.reader = this.scope?.open(!!this.pre)
      this.draw()
    }
  }
  private draw = () => {
    const fft = !this.studio || this.fft
    const wave = this.wave
    const ok = this.reader
      ? this.reader.read(
          fft ? this.bins : undefined,
          wave ? this.left : undefined,
          wave ? this.right : undefined,
        )
      : this.bus && this.spectrum?.(this.bus, this.bins)
    if (ok) {
      if (fft) {
        let d = 'M4 97'
        for (let i = 0; i < this.bins.length; i++)
          d += 'L' + fixed(4 + (92 * (i + 0.5)) / this.bins.length) + ' ' + fixed(97 - 94 * this.bins[i]!)
        this.renderRoot.querySelector('.spectrum')!.setAttribute('d', d + 'L96 97Z')
      }
      if (wave) {
        for (const [i, samples] of [this.left, this.right].entries()) {
          let d = ''
          for (let n = 0; n < samples.length; n++)
            d +=
              (n ? 'L' : 'M') +
              fixed(4 + (92 * n) / (samples.length - 1)) +
              ' ' +
              fixed(50 - 45 * limit(2 * samples[n]!, -1, 1))
          this.renderRoot.querySelector(i ? '.right' : '.left')!.setAttribute('d', d)
        }
      }
    } else this.clear()
    this.timer = window.setTimeout(this.draw, this.reduced.matches ? 180 : this.studio ? 50 : 80)
  }
  private updatePoint(index: number, hz: number, gain: number, q?: number) {
    const detail: PointEdit = {
      index,
      hz: limit(Math.round(hz), 20, 20000),
      gain: limit(Math.round(gain * 10) / 10, -18, 18),
    }
    if (q !== undefined)
      detail.q = limit(Math.round(q * 20) / 20, this.studio ? 0.15 : 0.2, this.studio ? 16 : 12)
    emit(this, 'edit-point', detail)
  }
  // Read the actual curve at the cursor, independently of the gain of
  // the nearest handle. A shelf, width or a dry blend can change this value.
  private inspect(u: number) {
    if (!this.curve || !this.frequencies) return
    const node = this.renderRoot.querySelector<HTMLElement>('.probe')!
    const hz = 20 * 1000 ** ((limit(u, 4, 96) - 4) / 92)
    const midi = Math.round(69 + 12 * Math.log2(hz / 440))
    const pitch = notes[midi % 12]! + (Math.floor(midi / 12) - 1)
    let start = 0,
      end = this.frequencies.length - 1
    while (start < end) {
      const mid = (start + end) >> 1
      if (this.frequencies[mid]! < hz) start = mid + 1
      else end = mid
    }
    const n = start && hz - this.frequencies[start - 1]! < this.frequencies[start]! - hz ? start - 1 : start
    const db = this.curve[n]!
    const gain = db < -90 ? '−∞' : (db >= 0.05 ? '+' : '') + db.toFixed(1)
    node.textContent = Math.round(hz) + ' Hz · ' + pitch + ' · ' + gain + ' dB'
    node.classList.toggle('near', u > 50)
    node.hidden = false
  }
  private uninspect() {
    const node = this.renderRoot.querySelector<HTMLElement>('.probe')
    if (node) node.hidden = true
  }
  private drag(event: PointerEvent) {
    const target = event.currentTarget as HTMLElement
    if (!event.isPrimary) return
    const rect = target.getBoundingClientRect()
    const u = (100 * (event.clientX - rect.left)) / rect.width
    if (this.studio) this.inspect(u)
    if (event.type !== 'pointerdown' && this.pointer?.id !== event.pointerId) return
    const v = (100 * (event.clientY - rect.top)) / rect.height
    if (event.type === 'pointerdown') {
      if (event.button !== 0) return
      let distance = event.pointerType === 'touch' ? 23 : 16
      let index = this.selected
      let absolute = true
      for (const [i, p] of this.points.entries()) {
        const d = Math.hypot(((u - x(p.hz)) * rect.width) / 100, ((v - y(position(p))) * rect.height) / 100)
        if (d < distance || (i === this.selected && d === distance)) {
          index = i
          distance = d
          absolute = false
        }
      }
      const point = this.points[index]!
      this.pointer = { id: event.pointerId, index, u, v, point, absolute }
      target.setPointerCapture(event.pointerId)
      emit(this, 'select-point', index)
      if (!absolute) return
    }
    const drag = this.pointer
    if (!drag || !target.hasPointerCapture(drag.id)) return
    const { index, point, absolute } = drag
    const fine = event.shiftKey ? 0.15 : 1
    const dx = (u - drag.u) * fine
    const dy = ((drag.v - v) * fine) / 2.4
    if (event.altKey && hasQ(point.type)) {
      this.updatePoint(index, point.hz, point.gain, point.q * 2 ** (dy / 4.5))
      return
    }
    const hz = absolute ? 20 * 1000 ** ((u - 4) / 92) : point.hz * 1000 ** (dx / 92)
    const height = absolute ? (50 - v) / 2.4 : position(point) + dy
    if (hasGain(point.type)) this.updatePoint(index, hz, height)
    else this.updatePoint(index, hz, point.gain, 2 ** (height / 4.5))
  }
  private nudge(event: KeyboardEvent, index: number) {
    const point = this.points[index]!
    const step = event.shiftKey ? 0.1 : 1
    const dx = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    const dy = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0
    if (!dx && !dy && event.key !== 'Home') return
    event.stopPropagation()
    event.preventDefault()
    const hz = event.shiftKey ? point.hz + dx : point.hz * 2 ** (dx / 12)
    if (hasQ(point.type) && (event.altKey || !hasGain(point.type))) {
      const q = event.key === 'Home' ? 1 : point.q + dy * (event.shiftKey ? 0.05 : 0.25)
      this.updatePoint(index, hz, point.gain, q)
    } else this.updatePoint(index, hz, event.key === 'Home' ? 0 : point.gain + dy * step)
  }
  protected override render() {
    const hz = this.frequencies ?? plotFrequencies
    const curve = this.curve ?? toneCurve(this.points, hz, this.sampleRate, this.bypass)
    const path = (db: readonly number[]) => db.map((g, i) => fixed(x(hz[i]!)) + ',' + fixed(y(g))).join(' ')
    const actual = path(curve)
    const selected = this.points[this.selected]!
    return html`<div class="surface"
      @pointerdown=${this.drag} @pointermove=${this.drag}
      @pointerleave=${this.uninspect}
      @lostpointercapture=${() => {
        this.pointer = undefined
        this.uninspect()
      }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none"
        role="img" aria-label=${this.label + ' response preview from 20 Hz to 20 kHz'}>
        <defs>
          <linearGradient id="spectrum" x2="0" y2="1">
            <stop stop-color="currentColor" stop-opacity=".53"/>
            <stop offset="1" stop-color="currentColor" stop-opacity=".05"/>
          </linearGradient>
        </defs>
        <path class="grid" d=${ticks + 'M4 21.2H96M4 35.6H96M4 64.4H96M4 78.8H96'}/>
        <path class="zero" d="M4 50H96"/>
        <path class="trace spectrum" fill="url(#spectrum)" ?hidden=${this.studio && !this.fft}/>
        <path class="trace left" ?hidden=${!this.wave}/>
        <path class="trace right" ?hidden=${!this.wave}/>
        <polygon points=${'4,50 ' + actual + ' 96,50'}/>
        <polyline class="other" points=${this.other ? path(this.other) : ''}/>
        <path class="guide" d=${'M' + x(selected.hz) + ' 3V97'}/>
        <polyline class="response" points=${actual}/>
      </svg>
      <span class="db top">+12</span><span class="db bottom">−12</span>
      <span class="probe" hidden aria-hidden="true"></span>
      ${this.points.map((point, index) => {
        const { label, hz, gain, q, type, active } = point
        const vertical = hasGain(type) ? 'gain' : 'Q'
        const desc =
          'Left and right move frequency. Up and down adjust ' +
          vertical +
          '. Shift for fine control. Home resets ' +
          vertical +
          '.' +
          (type === 'peaking' ? ' Alt and up or down adjust Q.' : '')
        const text =
          hz +
          ' Hz' +
          (hasGain(type) ? ' · ' + gain.toFixed(1) + ' dB' : '') +
          (hasQ(type) ? ' · Q ' + q.toFixed(2) : '')
        return html`<button type="button"
          style=${'left:' + x(hz) + '%;top:' + y(position(point)) + '%'}
          aria-label=${this.label + ' ' + label + ' · ' + text + (active === false ? ' · Off' : '')}
          aria-pressed=${index === this.selected}
          aria-description=${desc}
          class=${active === false ? 'off' : ''}
          @focus=${() => emit(this, 'select-point', index)}
          @click=${() => emit(this, 'select-point', index)}
          @keydown=${(event: KeyboardEvent) => this.nudge(event, index)}
          >${this.studio ? String.fromCharCode(65 + index) : nothing}</button>`
      })}
    </div>
    <div class="scale" aria-hidden="true">${scale.map(
      (hz, i) => html`<span
      class=${i % 3 === 2 || i === 0 ? 'major' : i % 3 === 1 ? 'minor' : 'end'}
      style=${'left:' + x(hz) + '%'}>${hz >= 1000 ? hz / 1000 + 'k' : hz}</span>`,
    )}</div>`
  }
}
customElements.define('eq-plot', EqPlot)
