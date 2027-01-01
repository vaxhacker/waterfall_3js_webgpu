import { html, LitElement, svg } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import type { KeyMap } from '@waterfallsim/studio/scene/insert-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { StripUnit, StripReading } from '@waterfallsim/studio/scene/strip-worklet'
import { undertow, type UndertowKey } from '@waterfallsim/studio/scene/undertow-design'
import { ControlScene } from '@waterfallsim/studio/ui/control-scene'
import { HeldSettings } from '@waterfallsim/studio/ui/held-value'
import { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'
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

function line(bins: Float32Array, width: number) {
  let path = 'M0 122'
  for (let i = 0; i < bins.length; i++) path += 'L' + Math.round((i + .5) * width / bins.length) + ' ' + Math.round(122 - 94 * bins[i]!)
  return path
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
    active: { type: Boolean }, edges: { attribute: false }, read: { attribute: false }, heard: { attribute: false },
    scene: { attribute: false }, live: { attribute: false }, base: { attribute: false }, ports: { attribute: false },
  }
  declare active: boolean
  declare scene?: object
  declare edges: readonly number[]
  declare heard: readonly boolean[]
  declare ports: KeyMap
  declare base: Settings
  declare live: Settings
  declare edit: (key: UndertowKey, value?: number) => void
  declare read: () => { unit: StripUnit; reading: StripReading } | undefined
  private readonly input = new Float32Array(180)
  private readonly output = new Float32Array(180)
  private readonly meter = new VisibleMeter(this, matchMedia('(prefers-reduced-motion: reduce)').matches ? 200 : 60,
    () => this.active)
  private readonly gestures = new SceneGesture(this)
  private readonly hands = new HeldSettings(this, this.gestures)
  private width = 540
  private readonly resize = new ResizeObserver(([entry]) => {
    if (entry && entry.contentRect.width > 0) {
      this.width = entry.contentRect.width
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
    const tap = this.active && this.meter.shown ? this.read() : undefined
    const values = tap?.reading.values
    const live = tap?.unit.spectrum(this.output, this.input)
    const w = this.width
    const edges = this.edges.map(hz => x(hz) * w)
    const pins = centers(edges.slice(1, 4), w, 42)
    const bands = ([1, 2, 3, 4] as const).map(id => {
      const key = `audioTow${id}Level` as const
      return { id, key, start: edges[id - 1]!, end: edges[id]!, at: y(this.live[this.ports[key]]) }
    }).filter(b => b.start < b.end)
    const grips = centers(bands.map(b => (b.start + b.end) / 2), w)
    return html`<div class="plot" style=${backdrop} role="group" aria-label="Input and output spectrum">
      <svg viewBox=${'0 0 ' + w + ' 124'} preserveAspectRatio="none" aria-hidden="true">
        <g stroke="#ffd4b71e">
          ${marks.map(hz => svg`<path d=${'M' + x(hz) * w + ' 0v124'}/>`)}
          ${[45, 63, 81, 111].map(at => svg`<path d=${'M0 ' + at + 'H' + w}/>`)}
        </g>
        ${live ? svg`<path d=${line(this.input, w)} fill="none" stroke="#ffb395" stroke-width="1.7"/>
          <path d=${line(this.output, w) + 'L' + w + ' 122Z'} fill="#f327212a" stroke="#ff4139" stroke-width="2"/>` : null}
        ${pins.map((pos, i) => svg`<path d=${'M' + pos + ' 17L' + edges[i + 1] + ' 31V124'}
          fill="none" stroke="#ffc190" stroke-dasharray="3 3"/>`)}
        ${bands.map(({ id, start, end, at }) => {
          const hot = values ? 1 + (peakDb(values[id - 1]) + 60) / 12 : 2
          const strike = values?.[id + 9] ?? 0
          return svg`<path d=${'M' + start + ' ' + at + 'H' + end} stroke="#ff5146"
            stroke-width=${hot} opacity=${!this.heard[id - 1] ? .15 : .5 + .5 * (values?.[id + 3] ?? 1)}/>
            <path d=${'M' + start + ' 121h' + (end - start) * strike} stroke="#ffd375" stroke-width="3"/>`
        })}
      </svg>
      ${splits.map((key, i) => this.handle(key, i, pins[i]!))}
      ${repeat(bands, band => band.id, ({ id, key, at }, i) => this.handle(key, id - 1, grips[i]!, at))}
    </div>
    <div class="scale">${marks.filter(hz => w >= 340 || hz !== 10000).map(hz =>
      html`<span style=${'left:' + x(hz) * 100 + '%'}>${hz < 1000 ? hz : hz / 1000 + 'k'}</span>`)}</div>`
  }
}
customElements.define('undertow-scope', UndertowScope)
