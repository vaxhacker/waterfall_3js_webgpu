import { channelBands, toneFields } from '@waterfallsim/studio/scene/strip-eq'
import { snap } from '@waterfallsim/studio/ui/press-drag'
import { eqFloorDb } from '@waterfallsim/sdk/audio/decibels'
import { plotFrequencies, plotX as x } from '@waterfallsim/sdk/audio/eq/plot'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, svg, LitElement, nothing, type PropertyValues } from 'lit'
import type { CollisionRegion } from '@waterfallsim/sdk/audio/eq-collision'
import { bandID, bands, eqBandGain, hasGain, slopeQ, toneCurve, type EQScope, type TonePoint } from '@waterfallsim/sdk/audio/eq/bands'
import type { MeterId, SpectrumReader } from '@waterfallsim/studio/scene/mixer'
import { emit } from '@waterfallsim/studio/ui/events'
import { formatDb } from '@waterfallsim/studio/ui/level-reading'
import { wheelStep } from '@waterfallsim/studio/ui/press-drag'
import { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'
import { shareSpectrum, SignalTraces } from '@waterfallsim/studio/ui/signal-traces'
import { meterDelay } from '@waterfallsim/studio/ui/visible-meter'
import { watchMeter } from '@waterfallsim/studio/ui/window-stack'
import style from './styles/eq-plot.css'

export const bandColors = ['#84cdf9', '#ffae77', '#78eadb', '#f6df76', '#d0a6ff', '#ffa8c4', '#c5e68d', '#b6bdfd']
const [minGain, maxGain, gainStep] = eqBandGain
const classicGain = [minGain, maxGain, .1] as const
const masteringGain = [minGain, maxGain, .04] as const
export const gainRange = (mastering?: boolean) => mastering ? masteringGain : classicGain
const classicSpan = 18
// A moving band goes past the gain dial, to 30 dB.
const maxSpan = 30
export const zoomSteps = [0, 3, 6, 12, classicSpan, maxGain, maxSpan]
// 20 Hz to 20 kHz spans three decades. 720 equal steps give 240 per decade, with
// both endpoints included. The centre sits at √(20 × 20000) ≈ 632.46 Hz.
export { plotFrequencies }
const limit = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n))
const y = (gain: number, span: number) => 50 - limit(gain, -span, span) * (43.2 / span)
const overtoneLimit = (hz: number) => limit(Math.floor(20000 / hz), 1, 10)
const huntKey = (key: string) => key === 'Control' || key === 'Meta'
const fixed = (n: number) => n.toFixed(2)
const scale = [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]
const notes = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const ticks = scale.map((hz) => 'M' + fixed(x(hz)) + ' 3V97').join('')

// Both lanes include the same 721 columns plus their exact band centers.
// Cache only the fixed grid, never a growing list of frequencies from drags.
let columns: ReadonlyMap<number, string> | undefined
function responseLine() {
  let last: { hz: readonly number[]; db: readonly number[]; span: number; points: string } | undefined
  return (hz: readonly number[], db: readonly number[], span: number) => {
    // Selection and live clash overlays leave the response unchanged.
    if (last && hz === last.hz && db === last.db && span === last.span) return last.points
    columns ??= new Map(plotFrequencies.map(at => [at, fixed(x(at)) + ','] as const))
    const grid = columns
    const points = db.map((gain, i) => {
      const at = hz[i]!
      return (grid.get(at) ?? fixed(x(at)) + ',') + fixed(y(gain, span))
    }).join(' ')
    last = { hz, db, span, points }
    return points
  }
}

export type PointEdit = { index: number; hz: number; gain: number; q?: number }
type Drag = {
  id: number
  index: number
  u: number
  v: number
  point: TonePoint
  absolute: boolean
  vertical: boolean
  span: number
  temporary: boolean
  hunting: boolean
  anchor: number
}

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
export class EqPlot extends LitElement {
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
    clashes: { attribute: false },
    pre: { type: Boolean },
    fft: { type: Boolean },
    wave: { type: Boolean },
    waterfall: { type: Boolean },
    frozen: { type: Boolean },
    studio: { type: Boolean, reflect: true },
    mastering: { type: Boolean },
    scaled: { type: Number }, reach: { type: Number },
    zoomDb: { type: Number },
    frequencyLock: { type: Boolean },
    hunt: { type: Boolean },
    huntDisabled: { type: Boolean },
    snapOvertones: { type: Boolean },
  }
  static override styles = style
  declare scene?: object | undefined
  declare lane?: number
  declare editPoints?: () => readonly TonePoint[]
  declare points: readonly TonePoint[]
  declare dials?: readonly PointDials[]
  declare responseAt?: (hz: number) => number
  private cursor?: { u: number; harmonic: number } | undefined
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
  /** Where another channel fights for the same range, if one is compared. */
  declare clashes?: readonly CollisionRegion[] | undefined
  declare fft?: boolean
  declare wave?: boolean
  declare waterfall?: boolean
  declare pre?: boolean
  declare frozen?: boolean
  declare studio?: boolean
  declare mastering?: boolean
  /** The part of each gain that plays, and the furthest that a moving band goes, in dB. */
  declare scaled?: number
  declare reach?: number
  declare zoomDb?: number
  declare frequencyLock?: boolean
  declare hunt?: boolean
  declare huntDisabled?: boolean
  declare snapOvertones?: boolean
  private fundamental = 0
  private keyHunt = false
  private readonly gestures = new SceneGesture(this)
  private readonly nudging = new Set<string>()
  private pointer: Drag | undefined
  private timer: number | undefined
  private frame: number | undefined
  private lastDraw = -Infinity
  private delay = 0
  private readonly coverage = (visible: boolean, fraction: number) => {
    const delay = meterDelay(fraction)
    // A window crossing the plot changes only the display clock. Keep the
    // analyser attached while visible and leave a frozen trace untouched.
    if (visible && delay !== this.delay) this.cancelDraw()
    this.delay = delay
    this.visible = visible
    this.follow()
  }
  private visible = false
  private unwatch: (() => void) | undefined
  private reader: ReturnType<EQScope['open']> | undefined
  private traces: SignalTraces | undefined
  private readonly responseLine = responseLine()
  private readonly otherLine = responseLine()
  private beads: NodeListOf<HTMLElement> | undefined
  private drawnSpan = classicSpan
  private readonly bins = new Float32Array(512)
  private readonly left = new Float32Array(768)
  private readonly right = new Float32Array(768)
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  override connectedCallback() {
    super.connectedCallback()
    this.unwatch = watchMeter(this, this.coverage)
    document.addEventListener('visibilitychange', this.follow)
  }
  override disconnectedCallback() {
    this.unwatch?.()
    this.unwatch = undefined
    document.removeEventListener('visibilitychange', this.follow)
    this.gestures.retire()
    this.endKeyHunt()
    this.stopModifier?.()
    delete this.stopModifier
    this.pointer = undefined
    this.nudging.clear()
    this.cursor = undefined
    this.visible = false
    this.follow()
    this.traces?.disconnect()
    this.traces=undefined
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('dials') || changes.has('lane') || changes.has('scene') || changes.has('bus') || changes.has('mastering') ||
      ((this.pointer?.hunting || this.keyHunt) && (!this.canHunt || (changes.has('hunt') && !this.hunt)))) {
      this.gestures.retire()
      this.endKeyHunt()
      this.nudging.clear()
      this.pointer = undefined
      this.fundamental = 0
    }
    if (!this.hunt) this.fundamental = 0
    else if (changes.has('selected') || !this.fundamental) {
      // A latched hunt keeps the fundamental across successive touch drags.
      this.fundamental = this.pointer?.anchor ?? (this.editPoints?.() ?? this.points)[this.selected]!.hz
    }
  }
  protected override updated(changes: PropertyValues<this>) {
    if (changes.has('studio') || (changes.has('points') && this.beads?.length !== this.points.length))
      this.beads = undefined
    if (changes.has('scope') || changes.has('bus') || changes.has('pre') || changes.has('scene')) this.stop()
    if (changes.has('responseAt') && this.cursor) this.inspect(this.cursor.u, this.cursor.harmonic)
    this.follow()
  }
  private clear() {
    this.showMoves(false)
    this.traces?.paint()
    shareSpectrum(this.scope)
  }
  private cancelDraw() {
    clearTimeout(this.timer)
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.timer = this.frame = undefined
  }
  private stop(retain = false) {
    this.cancelDraw()
    this.reader?.close()
    this.reader = undefined
    if (!retain) this.clear()
  }
  private follow = () => {
    const ready = this.isConnected && this.visible && !document.hidden
    const live = this.studio ? this.scope && (this.fft || this.wave) : this.spectrum && this.bus
    if (!ready || !live || this.frozen) {
      const retain = this.isConnected && live && this.frozen
      if (this.frame !== undefined || this.timer !== undefined || this.reader) this.stop(!!retain)
      else if (!retain) this.clear()
      return
    }
    if (this.frame === undefined && this.timer === undefined) {
      this.reader ??= this.scope?.open(!!this.pre)
      this.draw()
    }
  }
  // Follow the compositor instead of starting another FFT on an unrelated
  // timer. Never catch up missed frames or sample a fast display above 60 Hz.
  private nextFrame = (now: number) => {
    if (now - this.lastDraw < 16) {
      this.frame = requestAnimationFrame(this.nextFrame)
      return
    }
    this.lastDraw = now
    this.frame = undefined
    this.draw()
  }
  private draw = () => {
    this.timer = undefined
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
      this.showMoves()
      this.traces ??= new SignalTraces(this.renderRoot.querySelector('canvas')!)
      shareSpectrum(this.scope, fft ? this.bins : undefined)
      this.traces.paint(
        fft ? this.bins : undefined,
        wave ? this.left : undefined,
        wave ? this.right : undefined,
        this.waterfall,
      )
    } else this.clear()
    if (this.studio && !this.reduced.matches && !this.delay) this.frame = requestAnimationFrame(this.nextFrame)
    else this.timer = window.setTimeout(this.draw, Math.max(this.delay, this.reduced.matches ? 180 : 80))
  }
  /** A bead rides from each point to where a moving band is right now. */
  private showMoves(running = true) {
    if (!this.studio) return
    const lane = this.lane ? 1 : 0
    const moves = running ? this.scope?.moves : undefined
    if (!this.beads && !moves?.size) return
    this.beads ??= this.renderRoot.querySelectorAll<HTMLElement>('[data-move]')
    const beads = this.beads
    for (let i = 0; i < beads.length; i++) {
      const bead = beads[i]!
      const move = moves?.get(bandID(lane, bands[i]!.id)), point = this.points[i]
      const hidden = !move || !point
      if (bead.hidden !== hidden) bead.hidden = hidden
      if (move && point) {
        bead.style.left = x(point.hz) + '%'
        // Use the scale of the visible curve, without scanning it every frame.
        bead.style.top = y(point.gain * (this.scaled ?? 1) + move[0], this.drawnSpan) + '%'
      }
    }
    if (!moves?.size) this.beads = undefined
  }
  private position(point: TonePoint) {
    if (hasGain(point.type)) return point.gain
    if (!this.canEditQ(point)) return 0
    const q = this.limitedQ(point) ? limit(point.q, .35, 1.41) : point.q
    return 4.5 * Math.log2(q)
  }
  private get span() {
    // Changing the scale mid-drag moves both the handle and its hit target.
    if (this.pointer) return this.pointer.span
    if (this.mastering && this.zoomDb) return this.zoomDb
    let extent = this.reach ?? 0
    for (const p of this.points) extent = Math.max(extent, Math.abs(this.position(p)))
    if (!this.mastering) return [classicSpan, maxGain].find(step => extent <= step) ?? maxSpan
    for (const response of [this.curve, this.other]) {
      if (!response) continue
      for (const db of response) extent = Math.max(extent, Math.abs(db))
    }
    return zoomSteps.find(step => step && extent <= step) ?? maxSpan
  }
  private canEditQ(point: TonePoint) {
    return slopeQ(point.shape ?? 0, !!this.mastering) !== 'fixed'
  }
  private limitedQ(point: TonePoint) {
    return slopeQ(point.shape ?? 0, !!this.mastering) === 'limited'
  }
  private get canHunt() {
    return this.mastering && this.scope && !this.bypass && !this.huntDisabled
  }
  private written(index: number) {
    return (this.editPoints?.() ?? this.points)[index]!
  }
  private updatePoint(index: number, hz: number, gain: number, q?: number) {
    const point = this.written(index)
    const dial = (this.dials ?? stripDials)[index]
    if (!dial) return
    const detail: PointEdit = { index, hz: moved(point.hz, hz, dial.hz), gain: moved(point.gain, gain, dial.gain) }
    if (q !== undefined) detail.q = moved(point.q, q, dial.q)
    emit(this, 'edit-point', detail)
  }
  // Validate against the written shape. A routed type may show a shelf
  // on the graph while the underlying bell still has a much wider Q range.
  private adjustQ(index: number, point: TonePoint, q: number, hz = point.hz) {
    if (!this.canEditQ(point)) return
    const narrow = this.limitedQ(point)
    this.updatePoint(index, hz, point.gain, narrow ? limit(q, .35, 1.41) : q)
  }
  private wheel(event: WheelEvent) {
    if (!this.mastering || this.pointer || event.metaKey) return
    const step = wheelStep(event)
    if (!step) return
    event.preventDefault()
    event.stopPropagation()
    if (event.target instanceof HTMLButtonElement) {
      const index = Number(event.target.dataset.band)
      const point = this.written(index)
      if (!this.canEditQ(point)) return
      emit(this, 'select-point', index)
      const start = this.limitedQ(point) ? limit(point.q, .35, 1.41) : point.q
      this.adjustQ(index, point, start + step / 100)
    } else {
      const next = zoomSteps[zoomSteps.indexOf(this.span) - Math.sign(step)]
      if (next) emit(this, 'zoom-eq', next)
    }
  }
  // Read the actual curve at the cursor, independently of the gain of
  // the nearest handle. A shelf, width or a dry blend can change this value.
  private inspect(u: number, harmonic = 0) {
    if (!this.responseAt) return
    const node = this.renderRoot.querySelector<HTMLElement>('.probe')
    if (!node?.firstElementChild) return
    this.cursor = { u, harmonic }
    // Evaluate the displayed frequency, including a notch between samples.
    const hz = Math.round(20 * 1000 ** ((limit(u, 4, 96) - 4) / 92))
    const midi = Math.round(69 + 12 * Math.log2(hz / 440))
    const pitch = notes[midi % 12]! + (Math.floor(midi / 12) - 1)
    const db = this.responseAt(hz)
    const prefix = db === eqFloorDb ? '≤' : Number.isFinite(db) && db >= .05 ? '+' : ''
    const gain = prefix + formatDb(db)
    const name = harmonic > 1 ? 'Overtone ' + (harmonic - 1) : harmonic ? 'Fundamental' : pitch
    node.firstElementChild.textContent = `${Math.round(hz)} Hz · ${name} · ${gain} dB`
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
      const modifier = event.ctrlKey || event.metaKey
      const shortcut = this.mastering && (event.button === 2 || (event.button === 0 && modifier))
      if (this.pointer || (shortcut ? !this.canHunt : event.button !== 0 || event.ctrlKey)) return
      if (shortcut) event.preventDefault()
      const span = this.span
      let distance = event.pointerType === 'touch' ? 23 : 16
      let index = this.selected
      let absolute = true
      for (const [i, p] of this.points.entries()) {
        const d = Math.hypot(((u - x(p.hz)) * rect.width) / 100, ((v - y(this.position(p), span)) * rect.height) / 100)
        if (d < distance || (i === this.selected && d === distance)) {
          index = i
          distance = d
          absolute = false
        }
      }
      // Hit-test the visible handle, then move from its written position.
      // A Q gesture must not commit a routed frequency.
      const point = this.written(index)
      const temporary = !!shortcut && (!this.hunt || this.keyHunt)
      const hunting = temporary || !!this.hunt
      const anchor = index === this.selected && this.fundamental ? this.fundamental : point.hz
      this.pointer = { id: event.pointerId, index, u, v, point, absolute, vertical: absolute, span, temporary, hunting, anchor }
      this.gestures.capture(event, () => this.end(event))
      emit(this, 'select-point', index)
      if (temporary) {
        // A focused key hunt hands release ownership to the captured pointer.
        this.keyHunt = false
        emit(this, 'hunt-band', index)
        if (modifier && !event.button && this.pointer) {
          this.stopModifier?.()
          this.stopModifier = inputDispatcher.register('release', this.releaseModifier)
        }
      }
      if (!absolute) return
    }
    const drag = this.pointer
    if (!drag || !target.hasPointerCapture(drag.id)) return
    const { index, point, absolute } = drag
    const fine = event.shiftKey && !this.mastering ? 0.15 : 1
    const dx = (u - drag.u) * fine
    const dy = ((drag.v - v) * fine * drag.span) / 43.2
    if (dy) drag.vertical = true
    const locked = this.frequencyLock || (this.mastering && event.altKey)
    // The 4% margins leave 92% across three decades, so horizontal
    // travel by dx changes frequency by a factor of 1000^(dx/92).
    const hz = locked ? this.written(index).hz : absolute ? 20 * 1000 ** ((u - 4) / 92) : point.hz * 1000 ** (dx / 92)
    const height = absolute ? ((50 - v) * drag.span) / 43.2 : this.position(point) + dy
    // Keep off-grid saved gains intact during horizontal-only edits.
    const grid = 1 / gainRange(this.mastering)[2]
    const gain = (absolute || dy) && hasGain(point.type) ? Math.round(height * grid) / grid : point.gain
    if (drag.hunting) {
      const harmonic = !locked && (event.shiftKey || this.snapOvertones)
        ? limit(Math.round(hz / drag.anchor), 1, overtoneLimit(drag.anchor)) : 0
      const targetHz = limit(Math.round(harmonic ? drag.anchor * harmonic : hz), 20, 20000)
      this.inspect(x(targetHz), harmonic)
      if (!locked || (drag.vertical && hasGain(point.type))) this.updatePoint(index, targetHz, gain)
      return
    }
    if (this.mastering ? event.shiftKey : event.altKey && this.canEditQ(point)) {
      const q = this.limitedQ(point) ? limit(point.q, .35, 1.41) : point.q
      const change = this.mastering ? dx / 18 : dy / 4.5
      const current = this.written(index)
      if (change || current.q !== point.q) this.adjustQ(index, point, q * 2 ** change, current.hz)
      return
    }
    if (!hasGain(point.type) && this.canEditQ(point) && drag.vertical)
      this.adjustQ(index, point, 2 ** (height / 4.5), hz)
    else if (!locked || (drag.vertical && hasGain(point.type))) this.updatePoint(index, hz, gain)
  }
  private stopModifier?: () => void
  private releaseModifier = (event: KeyboardEvent) => {
    if (this.pointer?.temporary && huntKey(event.key) && !event.ctrlKey && !event.metaKey) this.gestures.retire()
  }
  private endKeyHunt() {
    if (!this.keyHunt) return
    this.keyHunt = false
    emit(this, 'hunt-band', -1)
  }
  private end(event: PointerEvent) {
    if (this.pointer?.id === event.pointerId) this.finishDrag()
  }
  private finishDrag() {
    const temporary = this.pointer?.temporary
    this.pointer = undefined
    this.stopModifier?.()
    delete this.stopModifier
    if (temporary) emit(this, 'hunt-band', -1)
    if (!this.mastering || !this.zoomDb) this.requestUpdate()
    this.uninspect()
  }
  private nudge(event: KeyboardEvent, index: number) {
    if (huntKey(event.key)) {
      if (this.canHunt && !this.hunt && !this.pointer && !event.repeat) {
        this.keyHunt = true
        emit(this, 'hunt-band', index)
      }
      return
    }
    const step = event.shiftKey ? gainRange(this.mastering)[2] : 1
    const dx = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    const dy = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0
    if (!dx && !dy && event.key !== 'Home') return
    event.stopPropagation()
    event.preventDefault()
    if (this.pointer || (event.repeat && !this.nudging.has(event.key))) return
    this.nudging.add(event.key)
    const point = this.written(index)
    const locked = this.frequencyLock || (this.mastering && event.altKey)
    if (dx || (this.hunt && event.key === 'Home')) {
      if (locked) return
      const root = this.fundamental || point.hz
      const harmonic = limit(Math.round(point.hz / root) + dx, 1, overtoneLimit(root))
      const hz = event.key === 'Home' ? root
        : this.hunt && (event.shiftKey || this.snapOvertones) ? harmonic * root
        : event.shiftKey ? point.hz + dx : point.hz * 2 ** (dx / 12)
      this.updatePoint(index, hz, point.gain)
    } else if ((event.altKey && this.canEditQ(point)) || !hasGain(point.type)) {
      const start = this.limitedQ(point) ? limit(point.q, .35, 1.41) : point.q
      const fine = (this.dials ?? stripDials)[index]!.q[3]
      const q = event.key === 'Home' ? 1 : start + dy * (event.shiftKey ? fine : .25)
      this.adjustQ(index, point, q)
    } else {
      // An arrow moves from the saved value, even after switching engines.
      const precision = 1 / gainStep
      const gain = event.key === 'Home' ? 0 : Math.round((point.gain + dy * step) * precision) / precision
      this.updatePoint(index, point.hz, gain)
    }
  }
  protected override render() {
    const hz = this.frequencies ?? plotFrequencies
    const curve = this.curve ?? toneCurve(this.points, hz, this.sampleRate, this.bypass)
    const span = this.span
    this.drawnSpan = span
    const actual = this.responseLine(hz, curve, span)
    const selected = this.points[this.selected]!
    const tick = this.mastering ? span : span * 2 / 3
    const harmonic = this.hunt && this.fundamental ? Math.round(selected.hz / this.fundamental) : 0
    const snapped = harmonic >= 1 && harmonic <= 10 && Math.abs(selected.hz - this.fundamental * harmonic) <= .5
    const guides = this.hunt && this.fundamental && !this.frequencyLock
      ? Array.from({ length: overtoneLimit(this.fundamental) }, (_, i) =>
          'M' + fixed(x(this.fundamental * (i + 1))) + ' 3V97').join('')
      : ''
    return html`<div class="surface" ?data-mastering=${this.mastering} ?data-hunt=${this.hunt}
      @contextmenu=${(event: Event) => { if (this.mastering) event.preventDefault() }}
      @wheel=${this.wheel} @pointerdown=${this.drag} @pointermove=${this.drag}
      @pointerleave=${this.uninspect}
      @pointerup=${this.end} @pointercancel=${this.end} @lostpointercapture=${this.end}>
      <canvas aria-hidden="true"></canvas>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none"
        role="img" aria-label=${this.label + ' response preview from 20 Hz to 20 kHz'}>
        <path class="grid" d=${ticks + (this.mastering
          ? 'M4 6.8H96M4 28.4H96M4 71.6H96M4 93.2H96'
          : 'M4 21.2H96M4 35.6H96M4 64.4H96M4 78.8H96')}/>
        <path class="zero" d="M4 50H96"/>
        ${(this.clashes ?? []).map(({ from, to, amount }) => svg`<path class="clash" opacity=${amount.toFixed(2)}
          d=${'M' + fixed(x(from)) + ' 3V97H' + fixed(x(to)) + 'V3Z'}></path>`)}
        <polygon points=${'4,50 ' + actual + ' 96,50'}/>
        <polyline class="other" points=${this.other ? this.otherLine(hz, this.other, span) : ''}/>
        <path class="overtones" d=${guides}/>
        <path class="guide" d=${'M' + x(selected.hz) + ' 3V97'}/>
        <polyline class="response" points=${actual}/>
      </svg>
      <span class="db top">+${tick}</span><span class="db bottom">−${tick}</span>
      ${this.hunt ? html`<span class="harmonic" role="status">${Math.round(selected.hz)} Hz · ${this.frequencyLock
        ? 'Locked' : !snapped ? 'Hunt' : harmonic === 1 ? 'Fundamental' : 'Overtone ' + (harmonic - 1)}</span>` : nothing}
      ${this.studio ? html`<span class="db unity" aria-hidden="true">0</span>` : nothing}
      <span class="probe" hidden aria-hidden="true"><span></span></span>
      ${this.studio ? this.points.map((_, i) => html`<i class="move" data-move=${i} hidden aria-hidden="true"
        style=${'--band:' + bandColors[i]}></i>`) : nothing}
      ${this.points.map((point, index) => {
        const { label, hz, gain, q, type, active } = point
        const vertical = hasGain(type) ? 'gain' : 'Q'
        const horizontal = this.frequencyLock ? 'Frequency locked.' : 'Left and right move frequency.'
        const desc = this.hunt
          ? horizontal + ' Shift snaps to overtones. Home returns to the fundamental. Escape ends the hunt.' +
            (hasGain(type) ? ' Up and down adjust gain.' : '')
          : !hasGain(type) && !this.canEditQ(point) ? horizontal + ' Fixed Q.'
          : horizontal + ' Up and down adjust ' + vertical + '. Shift for fine control. Home resets ' + vertical + '.' +
            (hasGain(type) && this.canEditQ(point) ? ' Alt and up or down adjust Q.' : '')
        const text =
          hz +
          ' Hz' +
          (hasGain(type) ? ' · ' + gain.toFixed(this.mastering ? 2 : 1) + ' dB' : '') +
          (this.canEditQ(point) ? ' · Q ' + (this.limitedQ(point) ? limit(q, .35, 1.41) : q).toFixed(2) : '')
        return html`<button type="button" data-band=${index}
          style=${'left:' + x(hz) + '%;top:' + y(this.position(point), span) + '%' +
            (this.mastering ? ';--band:' + bandColors[index] : '')}
          aria-label=${this.label + ' ' + (this.studio?'band ' + (index+1):label) + ' · ' + text + (active === false ? ' · Off' : '')}
          aria-pressed=${index === this.selected}
          aria-description=${desc}
          class=${active === false ? 'off' : ''}
          @focus=${() => emit(this, 'select-point', index)}
          @click=${() => emit(this, 'select-point', index)}
          @keydown=${inputDispatcher.focused((event: KeyboardEvent) => this.nudge(event, index))}
          @keyup=${inputDispatcher.focused((event: KeyboardEvent) => {
            this.nudging.delete(event.key)
            if (huntKey(event.key) && !event.ctrlKey && !event.metaKey) this.endKeyHunt()
          })}
          @blur=${() => { this.nudging.clear(); this.endKeyHunt() }}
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
