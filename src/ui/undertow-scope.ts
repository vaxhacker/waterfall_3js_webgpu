import { html, LitElement, type PropertyValues, svg } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import type { KeyMap } from '@waterfallsim/studio/scene/insert-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { StripUnit, StripReading } from '@waterfallsim/studio/scene/strip-worklet'
import { towSplits, undertow, type UndertowKey } from '@waterfallsim/studio/scene/undertow-design'
import { ControlScene } from '@waterfallsim/studio/ui/control-scene'
import { HeldSettings } from '@waterfallsim/studio/ui/held-value'
import { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'
import { SignalWaterfall } from '@waterfallsim/studio/ui/signal-traces'
import { palettes, spectrumInk } from '@waterfallsim/studio/ui/spectrum-ink'
import { peakDb, VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import waterfall from './samples/undertow.inline.webp'
import glass from './styles/undertow-scope.css'

const backdrop = `--waterfall:url("${waterfall}")`
const splits = ['audioTowLow', 'audioTowMid', 'audioTowHigh'] as const
const marks = [20, 100, 500, 2000, 10000, 20000]
const x = (hz: number) => Math.log10(hz / 20) / 3
// Keep the 30 px level targets below the splits even at +12 dB.
const y = (db: number) => db >= -12 ? 63 - db * 1.5 : 81 - (db + 12) * .625
const level = (at: number) => at <= 81 ? (63 - at) / 1.5 : -12 - (at - 81) / .625

const ink = spectrumInk(palettes.Firefall)

function trace(ctx: CanvasRenderingContext2D, bins: Float32Array, width: number, output: boolean) {
  const dx = width / bins.length
  ctx.beginPath()
  for (let i = 0; i < bins.length; i++) ctx.lineTo((i + .5) * dx, 122 - 94 * bins[i]!)
  ctx.strokeStyle = output ? '#ff4139' : '#ffb395'
  ctx.lineWidth = output ? 2 : 1.7
  ctx.lineJoin = 'round'
  ctx.stroke()
  if (output) {
    ctx.lineTo(width, 122)
    ctx.lineTo(0, 122)
    ctx.fillStyle = '#f327212a'
    ctx.fill()
  }
}

// Leave room for the next handle when the bands meet at an end stop.
function centers(targets: number[], width: number, gap = 30) {
  let next = gap / 2
  return targets.map((target, i) => {
    const at = Math.min(width - gap / 2 - gap * (targets.length - 1 - i), Math.max(next, target))
    next = at + gap
    return at
  })
}

class UndertowScope extends LitElement {
  static override styles = glass
  static override properties = {
    active: { type: Boolean }, read: { attribute: false }, heard: { attribute: false },
    scene: { attribute: false }, live: { attribute: false }, base: { attribute: false }, ports: { attribute: false },
  }
  declare active: boolean
  declare scene?: object
  private edges: readonly number[] = []
  declare heard: readonly boolean[]
  declare ports: KeyMap
  declare base: Settings
  declare live: Settings
  declare edit: (key: UndertowKey, value?: number) => void
  declare read: () => { unit: StripUnit; reading: StripReading } | undefined
  private readonly input = new Float32Array(180)
  private readonly output = new Float32Array(180)
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly forced = matchMedia('(forced-colors: active)')
  private readonly meter = new VisibleMeter(this, this.reduced.matches ? 200 : 33,
    () => this.active, () => this.sample(), () => this.clear())
  private history: SignalWaterfall | undefined
  private source: StripUnit | undefined
  private levels: Float32Array | undefined
  private readonly edited = new Set<UndertowKey>()
  private readonly gestures = new SceneGesture(this)
  private readonly hands = new HeldSettings(this, this.gestures)
  private width = 540
  private readonly resize = new ResizeObserver(([entry]) => {
    if (entry && entry.contentRect.width > 0) {
      this.width = entry.contentRect.width
      this.paint()
      this.requestUpdate()
    }
  })
  constructor() {
    super()
    ControlScene.connect(this)
  }
  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    this.resize.disconnect()
    super.disconnectedCallback()
  }

  // Only the visible meter asks for audio. Moving a handle or receiving
  // a new desk snapshot never requests another pair of stereo transforms.
  private sample() {
    if (!this.active || !this.meter.shown) return
    const tap = this.read()
    if (!tap?.unit.spectrum(this.output, this.input)) {
      if (this.source) this.clear()
      return
    }
    if (this.source !== tap.unit) this.history = undefined
    this.source = tap.unit
    this.levels = tap.reading.values
    if (this.reduced.matches || this.forced.matches) this.history = undefined
    else {
      this.history ??= new SignalWaterfall(this.output.length, ink)
      this.history.push(this.output)
    }
    this.paint()
    this.paintBands()
  }

  private clear() {
    this.source = this.history = this.levels = undefined
    this.paint()
    this.paintBands()
  }

  private paint() {
    const canvas = this.renderRoot.querySelector('canvas')
    const ctx = canvas?.getContext('2d')
    if (!ctx || !canvas) return
    const w = this.width, scale = Math.min(2, window.devicePixelRatio || 1)
    const width = Math.round(w * scale), height = Math.round(124 * scale)
    if (canvas.width !== width) canvas.width = width
    if (canvas.height !== height) canvas.height = height
    ctx.setTransform(width / w, 0, 0, height / 124, 0, 0)
    ctx.clearRect(0, 0, w, 124)
    if (this.source) {
      if (this.history) {
        ctx.globalAlpha = .13
        ctx.drawImage(this.history.canvas, 0, 0, w, 124)
        ctx.globalAlpha = 1
      }
      trace(ctx, this.input, w, false)
      trace(ctx, this.output, w, true)
    }
  }

  private paintBands() {
    const values = this.levels
    for (const bar of this.renderRoot.querySelectorAll<SVGGElement>('[data-band]')) {
      const id = Number(bar.dataset.band)
      const hot = values ? 1 + (peakDb(values[id - 1]) + 60) / 12 : 2
      const opacity = !this.heard[id - 1] ? .15 : .5 + .5 * (values?.[id + 3] ?? 1)
      bar.firstElementChild!.setAttribute('stroke-width', String(hot))
      bar.firstElementChild!.setAttribute('opacity', String(opacity))
      bar.lastElementChild!.setAttribute('transform', 'scale(' + (values?.[id + 9] ?? 0) + ' 1)')
    }
  }

  // The desk can show the previous audio tick until after pointer release.
  // Keep the authored edit on that snapshot, then follow automation again.
  private displayed(key: UndertowKey) {
    const field = this.ports[key]
    return this.hands.value(field, this.edited.has(key) ? this.base[field] : this.live[field])
  }

  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('live') || changes.has('scene')) this.edited.clear()
    this.edges = towSplits({
      audioTowLow: this.displayed('audioTowLow'), audioTowMid: this.displayed('audioTowMid'),
      audioTowHigh: this.displayed('audioTowHigh'),
    })
  }

  protected override updated(changes: PropertyValues<this>) {
    if (changes.has('scene')) this.clear()
    else this.paintBands()
  }

  // The tags fan out when splits meet. Keep the drag target on the actual
  // crossover, with one shared line for coincident splits and separate tags.
  private divider(pos: number, hz: number, previous?: number) {
    if (hz === previous) return null
    const at = x(hz) * this.width
    // Later targets paint on top. Stop each halfway to the preceding line.
    const reach = previous === undefined ? 15 : Math.min(15, (at - x(previous) * this.width) / 2)
    return html`<span class="divider" aria-hidden="true"
      style=${`left:calc(50% + ${at - pos}px);--reach:${reach}px`}></span>`
  }

  private handle(key: UndertowKey, n: number, pos: number, top?: number) {
    const field = this.ports[key], split = top === undefined
    const [label, min, max, step, unit] = undertow.controls[key]
    const value = this.hands.value(field, this.base[field])
    const hz = this.edges[n + 1]!
    // When a neighbour has covered the saved split, the first edit
    // should reopen the band from the visible boundary.
    const from = split ? Math.max(value, this.edges[n]!) : value
    const caption = hz >= 1000 ? +(hz / 1000).toFixed(1) + 'k' : Math.round(hz)
    const apply = (next: number) => {
      const v = Math.max(min, Math.min(max, +next.toFixed(split ? 0 : 1)))
      if (v === this.hands.value(field, this.base[field])) return
      this.hands.move(field, v)
      this.edited.add(key)
      this.requestUpdate()
      this.edit(key, v)
    }
    const start = (e: PointerEvent) => {
      if (!this.hands.press(e, field, value)) return
      const target = e.currentTarget as HTMLElement
      target.setPointerCapture(e.pointerId)
      target.focus({ preventScroll: true })
      this.edit(key)
      const width = this.getBoundingClientRect().width || this.width
      const drag = (move: PointerEvent) => {
        if (!this.hands.owns(field, move.pointerId)) return
        const fine = move.shiftKey ? .1 : 1
        apply(split ? from * 1000 ** ((move.clientX - e.clientX) * fine / width)
          : level(y(value) + (move.clientY - e.clientY) * fine))
      }
      target.addEventListener('pointermove', drag)
      target.addEventListener('lostpointercapture', () => target.removeEventListener('pointermove', drag), { once: true })
    }
    // Relative positions follow the SVG on the first frame of a resize,
    // before the observer can re-space the handles at the new width.
    const left = 100 * pos / this.width
    return html`<div class=${split ? 'handle split' : 'handle'} role="slider" tabindex="0"
      style=${'left:' + left + '%;' + (split ? '' : 'top:' + top + 'px')} ?data-muted=${!split && !this.heard[n]}
      aria-orientation=${split ? 'horizontal' : 'vertical'} aria-label=${label}
      aria-valuemin=${min} aria-valuemax=${max} aria-valuenow=${value} aria-valuetext=${value + ' ' + unit}
      data-tip=${label + ' · ' + value + ' ' + unit}
      @pointerdown=${start} @focus=${() => this.edit(key)} @dblclick=${() => apply(undertow.defaults[key])}
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
        if (!this.hands.key(e, field, value) || e.defaultPrevented) return
        e.preventDefault()
        const up = e.key === 'ArrowUp' || e.key === 'ArrowRight' || e.key === 'PageUp'
        const amount = e.key.startsWith('Page') ? (split ? Math.max(10, from / 10) : 3) : step
        apply(e.key === 'Home' ? min : e.key === 'End' ? max : from + (up ? amount : -amount))
      })}>
      <b>${split ? caption : n + 1}</b>
      ${split ? this.divider(pos, hz, n ? this.edges[n] : undefined) : null}
    </div>`
  }

  protected override render() {
    const w = this.width
    const edges = this.edges.map(hz => x(hz) * w)
    const pins = centers(edges.slice(1, 4), w, 42)
    const bands = ([1, 2, 3, 4] as const).map(id => {
      const key = `audioTow${id}Level` as const
      return { id, key, start: edges[id - 1]!, end: edges[id]!, at: y(this.displayed(key)) }
    }).filter(b => b.start < b.end)
    const grips = centers(bands.map(b => (b.start + b.end) / 2), w)
    return html`<div class="plot" style=${backdrop} role="group" aria-label="Input and output spectrum">
      <canvas aria-hidden="true"></canvas>
      <svg viewBox=${'0 0 ' + w + ' 124'} preserveAspectRatio="none" aria-hidden="true">
        <g stroke="#ffd4b71e">
          ${marks.map(hz => svg`<path d=${'M' + x(hz) * w + ' 0v124'}/>`)}
          ${[45, 63, 81, 111].map(at => svg`<path d=${'M0 ' + at + 'H' + w}/>`)}
        </g>
        ${pins.map((pos, i) => svg`<path d=${'M' + pos + ' 17L' + edges[i + 1] + ' 31V124'}
          fill="none" stroke="#ffc190" stroke-dasharray="3 3"/>`)}
        ${bands.map(({ id, start, end, at }) => svg`<g data-band=${id} transform=${'translate(' + start + ' 0)'}>
          <path d=${'M0 ' + at + 'H' + (end - start)} stroke="#ff5146"/>
          <path d=${'M0 121H' + (end - start)} stroke="#ffd375" stroke-width="3"/>
        </g>`)}
      </svg>
      ${splits.map((key, i) => this.handle(key, i, pins[i]!))}
      ${repeat(bands, band => band.id, ({ id, key, at }, i) => this.handle(key, id - 1, grips[i]!, at))}
    </div>
    <div class="scale">${marks.filter(hz => w >= 340 || hz !== 10000).map(hz =>
      html`<span style=${'left:' + x(hz) * 100 + '%'}>${hz < 1000 ? hz : hz / 1000 + 'k'}</span>`)}</div>`
  }
}
customElements.define('undertow-scope', UndertowScope)
