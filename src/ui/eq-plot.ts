import { inputDispatcher } from '../controls/input-dispatcher'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { hasGain, hasQ, toneCurve, type EQScope, type TonePoint } from '../sim/equalizer'
import type { MeterId, SpectrumReader } from '../sim/mixer'
import { channelBands, toneFields } from '../sim/strip-eq'
import { snap } from './press-drag'
import { emit } from './events'
import { SceneGesture } from './scene-gesture'
import { shareSpectrum, SignalTraces } from './signal-traces'
import { watchMeter } from './window-stack'
import style from './styles/eq-plot.css'

// 20 Hz to 20 kHz spans three decades. 720 equal steps give 240 per decade, with
// both endpoints included. The centre sits at √(20 × 20000) ≈ 632.46 Hz.
export const plotFrequencies = Array.from({ length: 721 }, (_, i) => 20 * 1000 ** (i / 720))
const limit = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n))
const x = (hz: number) => 4 + (92 * Math.log10(hz / 20)) / 3
const y = (gain: number) => 50 - limit(gain, -18, 18) * 2.4
// For a filter without gain, doubling Q adds 4.5 display units. At 2.4% of the
// plot per unit this lifts the handle 10.8% regardless of its starting Q, until
// the display clamps.
const position = (point: TonePoint) => (hasGain(point.type) ? point.gain : 4.5 * Math.log2(point.q))
const fixed = (n: number) => n.toFixed(2)
const scale = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]
const notes = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const ticks = scale.map((hz) => 'M' + fixed(x(hz)) + ' 3V97').join('')
export type PointEdit = { index: number; hz: number; gain: number; q?: number }
type Drag = { id: number; index: number; u: number; v: number; point: TonePoint; absolute: boolean }
type Dial = readonly [string, number, number, number, ...unknown[]]
type PointDials = { hz: Dial; gain: Dial; q: Dial }
const stripDials = channelBands.map(({ name }) => ({
  hz: toneFields[`${name}Hz`], gain: toneFields[name], q: toneFields.MidQ,
}))

// Leave the untouched axis alone, including exact values between steps.
function moved(from: number, to: number, [, min, max, step]: Dial) {
  return from === to ? from : snap(to, min, max, step)
}

/** One editing surface for channels, output and input. The live display
 * updates an independent HiDPI canvas without rerendering the sliders or the curve. */
class EqPlot extends LitElement {
  static override properties = {
    scene: { attribute: false },
    lane: { attribute: false },
    editPoints: { attribute: false },
    points: { attribute: false },
    dials: { attribute: false },
    responseAt: { attribute: false },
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
  declare scene?: object | undefined
  declare lane?: number
  declare editPoints?: () => readonly TonePoint[]
  declare points: readonly TonePoint[]
  declare dials?: readonly PointDials[]
  declare responseAt?: (hz: number) => number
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
  private readonly gestures = new SceneGesture(this)
  private readonly nudging = new Set<string>()
  private pointer: Drag | undefined
  private cursor: number | undefined
  private timer: number | undefined
  private visible = false
  private unwatch: (() => void) | undefined
  private reader: ReturnType<EQScope['open']> | undefined
  private traces: SignalTraces | undefined
  private readonly bins = new Float32Array(512)
  private readonly left = new Float32Array(768)
  private readonly right = new Float32Array(768)
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  override connectedCallback() {
    super.connectedCallback()
    this.unwatch = watchMeter(this, visible => {
      this.visible = visible
      this.follow()
    })
    document.addEventListener('visibilitychange', this.follow)
  }
  override disconnectedCallback() {
    this.unwatch?.()
    this.unwatch = undefined
    document.removeEventListener('visibilitychange', this.follow)
    this.pointer = undefined
    this.cursor = undefined
    this.nudging.clear()
    this.visible = false
    this.follow()
    this.traces?.disconnect()
    this.traces=undefined
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('lane') || changes.has('scene') || changes.has('bus') || changes.has('dials')) {
      this.gestures.retire()
      this.nudging.clear()
      this.pointer = undefined
    }
  }
  protected override updated(changes: PropertyValues<this>) {
    if (changes.has('scope') || changes.has('bus') || changes.has('pre') || changes.has('scene')) this.stop()
    if (changes.has('responseAt') && this.cursor !== undefined) this.inspect(this.cursor)
    this.follow()
  }
  private clear() {
    this.traces?.paint()
    shareSpectrum(this.scope)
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
      this.traces ??= new SignalTraces(this.renderRoot.querySelector('canvas')!)
      shareSpectrum(this.scope, fft ? this.bins : undefined)
      this.traces.paint(fft ? this.bins : undefined, wave ? this.left : undefined, wave? this.right : undefined)
    } else this.clear()
    this.timer = window.setTimeout(this.draw, this.reduced.matches ? 180 : this.studio ? 32 : 80)
  }
  private updatePoint(index: number, point: TonePoint, hz: number, gain: number, q?: number) {
    const dial = (this.dials ?? stripDials)[index]
    if (!dial) return
    const detail: PointEdit = {
      index,
      hz: moved(point.hz, hz, dial.hz),
      gain: moved(point.gain, gain, dial.gain),
    }
    if (q !== undefined) detail.q = moved(point.q, q, dial.q)
    emit(this, 'edit-point', detail)
  }
  // Read the actual curve at the cursor, independently of the gain of
  // the nearest handle. A shelf, width or a dry blend can change this value.
  private inspect(u: number) {
    if (!this.responseAt) return
    const node = this.renderRoot.querySelector<HTMLElement>('.probe')
    if (!node?.firstElementChild) return
    this.cursor = u
    const hz = Math.round(20 * 1000 ** ((limit(u, 4, 96) - 4) / 92))
    // Each doubling adds an octave. 12 log₂(hz/440) counts semitones from A4, MIDI note 69.
    const midi = Math.round(69 + 12 * Math.log2(hz / 440))
    const pitch = notes[midi % 12]! + (Math.floor(midi / 12) - 1)
    const db = this.responseAt(hz)
    const gain = db <= -120 ? '−∞' : (db >= 0.05 ? '+' : '') + db.toFixed(1)
    node.firstElementChild.textContent = `${hz} Hz · ${pitch} · ${gain} dB`
    node.style.setProperty('--where', `${limit(u, 4, 96)}%`)
    node.classList.toggle('near', u > 50)
    node.hidden = false
  }
  private uninspect() {
    this.cursor = undefined
    const node = this.renderRoot.querySelector<HTMLElement>('.probe')
    if (node) node.hidden = true
  }
  private drag(event: PointerEvent) {
    const target = event.currentTarget as HTMLElement
    if (!event.isPrimary) return
    const rect = target.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const u = (100 * (event.clientX - rect.left)) / rect.width
    if (this.studio) this.inspect(u)
    if (event.type !== 'pointerdown' && this.pointer?.id !== event.pointerId) return
    const v = (100 * (event.clientY - rect.top)) / rect.height
    if (event.type === 'pointerdown') {
      if (event.button !== 0 || event.ctrlKey || this.pointer) return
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
      // Hit-test the visible handle, then move from its written position.
      // In particular, an Alt-drag of Q must not commit a routed frequency.
      const point = (this.editPoints?.() ?? this.points)[index]!
      this.pointer = { id: event.pointerId, index, u, v, point, absolute }
      this.gestures.capture(event, () => this.end(event))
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
      this.updatePoint(index, point, point.hz, point.gain, point.q * 2 ** (dy / 4.5))
      return
    }
    // The 4% margins leave 92% for the three decades. Subtracting two log
    // positions gives log of a ratio, so a relative drag multiplies the written
    // frequency by 1000^(dx/92).
    const hz = absolute ? 20 * 1000 ** ((u - 4) / 92) : point.hz * 1000 ** (dx / 92)
    const height = absolute ? (50 - v) / 2.4 : position(point) + dy
    if (hasGain(point.type)) this.updatePoint(index, point, hz, height)
    else this.updatePoint(index, point, hz, point.gain, dy || absolute ? 2 ** (height / 4.5) : point.q)
  }
  private end(event: PointerEvent) {
    if (this.pointer?.id !== event.pointerId) return
    this.pointer = undefined
    this.uninspect()
  }
  private nudge(event: KeyboardEvent, index: number) {
    const dx = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    const dy = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0
    if (!dx && !dy && event.key !== 'Home') return
    event.stopPropagation()
    event.preventDefault()
    if (this.pointer || (event.repeat && !this.nudging.has(event.key))) return
    this.nudging.add(event.key)
    const point = (this.editPoints?.() ?? this.points)[index]
    const dial = (this.dials ?? stripDials)[index]
    if (!point || !dial) return
    const hz = event.shiftKey ? point.hz + dx * dial.hz[3] : point.hz * 2 ** (dx / 12)
    if (hasQ(point.type) && (event.altKey || !hasGain(point.type))) {
      const q = event.key === 'Home' ? 1 : point.q + dy * dial.q[3] * (event.shiftKey ? 1 : 5)
      this.updatePoint(index, point, hz, point.gain, q)
    } else {
      const gain = event.key === 'Home' ? 0 : point.gain + dy * dial.gain[3] * (event.shiftKey ? 1 : 10)
      this.updatePoint(index, point, hz, gain)
    }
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
      @pointerup=${this.end} @pointercancel=${this.end} @lostpointercapture=${this.end}>
      <canvas aria-hidden="true"></canvas>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none"
        role="img" aria-label=${this.label + ' response preview from 20 Hz to 20 kHz'}>
        <path class="grid" d=${ticks + 'M4 21.2H96M4 35.6H96M4 64.4H96M4 78.8H96'}/>
        <path class="zero" d="M4 50H96"/>
        <polygon points=${'4,50 ' + actual + ' 96,50'}/>
        <polyline class="other" points=${this.other ? path(this.other) : ''}/>
        <path class="guide" d=${'M' + x(selected.hz) + ' 3V97'}/>
        <polyline class="response" points=${actual}/>
      </svg>
      <span class="db top">+12</span><span class="db bottom">−12</span>
      ${this.studio ? html`<span class="db unity" aria-hidden="true">0</span>` : nothing}
      <span class="probe" hidden aria-hidden="true"><span></span></span>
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
          aria-label=${this.label + ' ' + (this.studio?'band ' + (index+1):label) + ' · ' + text + (active === false ? ' · Off' : '')}
          aria-pressed=${index === this.selected}
          aria-description=${desc}
          class=${active === false ? 'off' : ''}
          @focus=${() => emit(this, 'select-point', index)}
          @click=${() => emit(this, 'select-point', index)}
          @keydown=${inputDispatcher.focused((event: KeyboardEvent) => this.nudge(event, index))}
          @keyup=${inputDispatcher.focused((event: KeyboardEvent) => this.nudging.delete(event.key))}
          @blur=${() => this.nudging.clear()}
          >${this.studio ? String(index + 1) : nothing}</button>`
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
