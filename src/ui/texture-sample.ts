import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { html, type PropertyValues } from 'lit'
import { controls, defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import { finishDials, hasFineDetail } from '@waterfallsim/studio/scene/texture-programs'
import { emit } from '@waterfallsim/studio/ui/events'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import styles from './styles/texture-sample.css'

type RGB = readonly [number, number, number]

// The same neutral-axis rotation and .18 contrast pivot as atmospheric()
// in common.wgsl. Swatches start in linear light, before fog and grading.
function material(s: Settings) {
  const radians = s.surfaceHue * Math.PI / 180
  const cos = s.surfaceColor * Math.cos(radians)
  const sin = s.surfaceColor * Math.sin(radians) / Math.sqrt(3)
  const channel = (x: number) =>
    Math.round(255 * Math.min(1, .18 * (Math.max(0, x) / .18) ** s.surfaceContrast) ** (1 / 2.2))
  return ([r, g, b]: RGB) => {
    const axis = (r + g + b) / 3
    const a = channel(axis + (r - axis) * cos + (b - g) * sin)
    const m = channel(axis + (g - axis) * cos + (r - b) * sin)
    const z = channel(axis + (b - axis) * cos + (g - r) * sin)
    return `rgb(${a} ${m} ${z})`
  }
}

const primaries: RGB[] = [
  [.66, .047, .026], [.84, .16, .033], [.93, .37, .032], [.77, .63, .022],
  [.32, .59, .046], [.036, .57, .135], [.02, .58, .44], [.017, .36, .65],
  [.037, .15, .81], [.19, .069, .75], [.51, .05, .56], [.64, .037, .17],
]
export function materialStrip(s: Settings) {
  return html`<div class="spectrum" role="img" aria-label="Material color swatches"
    data-tip="A fixed set of pigments after material hue, color and contrast, before the camera and grading.">
    ${primaries.map(material(s)).map(color => html`<i style=${`background:${color}`}></i>`)}
  </div>`
}

const columns = 128
const rows = 48

// A fixed folded sample lets the same edit be compared even after the
// camera moves. The cyan plot exposes the bump profile. Without a stage
// feed, a second pass shows the material transform on an ochre reference.
function drawSample(ctx: CanvasRenderingContext2D, s: Settings, shaded: boolean) {
  const scale = s.textureScale
  const detail = hasFineDetail(s) ? s.microDetail : 0
  const radius = 154 * s.relief / (.44 + s.relief)
  const rough = Math.max(.06, Math.min(1, .56 + s.surfaceFinish))
  const pigment = material(s)
  const colors = Array.from({length: 32}, (_, i) => {
    const k = (i + 1) / 32
    const glint = k ** (15 - 11 * rough) * (.76 - .58 * rough)
    if (shaded) return pigment([k ** 2 * .94 + glint, k ** 3 * .24 + glint, k ** 4 * .034 + glint])
    return `rgb(${[9 + 265 * glint, 48 + 225 * k, 67 + 199 * k].map(Math.round).join(' ')})`
  })
  ctx.clearRect(0, 0, 640, 360)
  const previous = new Float32Array(columns + 1)
  const y = new Float32Array(columns + 1)
  const x = (u: number, v: number) => 320 + (263 + 17 * v) * u + v * 41
  for (let j = 0; j <= rows; j++) {
    const v = j / rows * 2 - 1
    for (let i = 0; i <= columns; i++) {
      const u = i / columns * 2 - 1
      const a = u * scale, b = v * scale
      const q = 5 * a - 2 * b + 1.9 * Math.sin(3 * b + a)
      const lace = Math.sin(q * 3.3 + 1.3 * Math.cos(6 * b + a)) + Math.sin(31 * a + 17 * b) * .45
      const fold = .67 + .39 * Math.cos(q) + .14 * Math.sin(9 * a + 5 * b) + .041 * lace * detail
      const bank = Math.exp(-1.95 * (u * u + v * v))
      y[i] = 217 + v * 93 - 29 * u - radius * bank * fold * 1.48
    }
    const point = (i: number) => x(i / columns * 2 - 1, v)
    ctx.beginPath()
    y.forEach((height, i) => { ctx.lineTo(point(i), height) })
    ctx.lineTo(point(columns), 360)
    ctx.lineTo(point(0), 360)
    ctx.fillStyle = shaded ? '#130d09' : '#011017'
    ctx.fill()
    ctx.lineWidth = shaded ? 3 : 1.55
    const light = ctx.createLinearGradient(point(0), 0, point(columns), 0)
    for (let i = 0; i <= columns; i += 2) {
      const height = y[i] ?? 0
      const side = (height - (y[i - 2] ?? height)) / 8
      const depth = j > 0 ? (height - (previous[i] ?? height)) / 5 : 0
      const diffuse = (.92 + .72 * side + .25 * depth) / Math.sqrt(1 + side * side + depth * depth)
      const ridge = (.68 - height / 550) * .55
      const intensity = Math.max(0, Math.min(1, diffuse * .64 + ridge))
      light.addColorStop(i / columns, colors[Math.round(31 * intensity)] ?? '#000')
    }
    ctx.strokeStyle = light
    ctx.stroke()
    if (j) {
      ctx.beginPath()
      for (let i = 0; i <= columns; i += shaded ? 2 : 4) {
        const u = i / columns * 2 - 1
        ctx.moveTo(point(i), y[i] ?? 0)
        ctx.lineTo(x(u, v - 2 / rows), previous[i] ?? 0)
      }
      ctx.lineWidth = shaded ? 1.45 : .93
      ctx.globalAlpha = .52
      ctx.stroke()
      ctx.globalAlpha = 1
    }
    previous.set(y)
  }
}

type Axis = 'textureScale' | 'relief'
type Travel = { axis: GestureAxis; origin: number; last: number; pixels: number; moved: boolean }
const travel = .88
const hint = 'Drag right to increase texture scale and up to raise relief. Arrows move one step. Escape cancels a drag. Double-click or press Home to reset both.'

function position(key: Axis, value: number) {
  const [, min, max] = controls[key]
  return 100 * travel * ((value - min) / (max - min) - .5)
}

function moveBy(key: Axis, start: number, delta: number, pixels?: number) {
  const [, min, max, step] = controls[key]
  const steps = pixels ? Math.round(delta * (max - min) / (pixels * travel * step)) : delta
  if (!steps) return start
  return Math.min(max, Math.max(min, Number((start + steps * step).toFixed(8))))
}

/** The mesh follows the live signal while the crosshair edits the authored
 * point. A relative drag keeps an off-center press from snapping either dial. */
class TextureSample extends ScenePart {
  static override properties = {
    settings: { attribute: false }, shaded: { type: Boolean, reflect: true },
    scale: { type: Number }, relief: { type: Number },
  }
  static override styles = styles
  declare settings: Settings
  declare shaded: boolean
  declare scale: number
  declare relief: number
  private grab?: { id: number; target: HTMLElement; x: Travel; y: Travel }

  private change(textureScale: number, relief: number) {
    if (textureScale === this.scale && relief === this.relief) return
    if (textureScale !== this.scale) this.hands.move('textureScale', textureScale)
    if (relief !== this.relief) this.hands.move('relief', relief)
    emit(this, 'tune', {
      ...(textureScale !== this.scale && { textureScale }),
      ...(relief !== this.relief && { relief }),
    })
  }

  private reset() {
    if (!this.grab) this.change(defaults.textureScale, defaults.relief)
  }

  private down(e: PointerEvent) {
    if (this.grab || e.button !== 0 || !e.isPrimary || e.ctrlKey) return
    const target = e.currentTarget as HTMLElement
    const { width, height } = target.getBoundingClientRect()
    if (!width || !height) return
    target.focus({ preventScroll: true })
    const axis = (value: number, origin: number, pixels: number): Travel =>
      ({ axis: new GestureAxis(value), origin, last: origin, pixels, moved: false })
    this.grab = { id: e.pointerId, target, x: axis(this.scale, e.clientX, width), y: axis(this.relief, -e.clientY, height) }
    const grab = this.grab
    this.gestures.capture(e, () => { if (this.grab === grab) this.finish(false) })
  }

  private move(e: PointerEvent) {
    const g = this.grab
    if (g?.id !== e.pointerId) return
    // Preserve fractional travel, but rebase just the axis another view edited.
    const turn = (key: Axis, t: Travel, point: number, now: number) => {
      if (point === t.last) return now
      if (!t.axis.tracks(now)) {
        t.axis = new GestureAxis(now)
        t.origin = t.last
      }
      t.last = point
      const value = moveBy(key, t.axis.start, point - t.origin, t.pixels)
      if (value === now || !this.hands.begin(e, key, now)) return now
      t.moved = true
      return t.axis.move(value, now)
    }
    this.change(turn('textureScale', g.x, e.clientX, this.scale), turn('relief', g.y, -e.clientY, this.relief))
  }

  private finish(cancel: boolean) {
    const g = this.grab
    if (!g) return
    delete this.grab
    if (cancel) this.change(g.x.axis.cancel(this.scale), g.y.axis.cancel(this.relief))
    if (g.x.moved) this.hands.end('textureScale')
    if (g.y.moved) this.hands.end('relief')
    if (g.target.hasPointerCapture(g.id)) g.target.releasePointerCapture(g.id)
  }
  private end(e: PointerEvent) {
    if (this.grab?.id === e.pointerId) this.finish(e.type !== 'pointerup')
  }

  private keys(e: KeyboardEvent) {
    if (this.grab && e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      return this.finish(true)
    }
    const dx = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
    const dy = Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown')
    const home = e.key === 'Home'
    if (!dx && !dy && !home) return
    e.preventDefault()
    e.stopPropagation()
    if (this.grab || home && e.repeat) return
    const scale = home ? defaults.textureScale : moveBy('textureScale', this.scale, dx)
    const relief = home ? defaults.relief : moveBy('relief', this.relief, dy)
    if (scale !== this.scale && !this.hands.begin(e, 'textureScale', this.scale)) return
    if (relief !== this.relief && !this.hands.begin(e, 'relief', this.relief)) return
    this.change(scale, relief)
  }

  protected override shouldUpdate(changed: PropertyValues<this>) {
    const old = changed.get('settings')
    return !old || old.look !== this.settings.look || old.bed !== this.settings.bed ||
      changed.has('scene') || changed.has('scale') || changed.has('relief') || changed.has('shaded') ||
      finishDials.some(key => old[key] !== this.settings[key])
  }

  protected override updated() {
    const ctx = this.renderRoot.querySelector('canvas')?.getContext('2d')
    if (ctx) drawSample(ctx, this.settings, this.shaded)
  }

  protected override render() {
    if (this.shaded) return html`<canvas width="640" height="360" role="img" aria-label="Shaded material sample"></canvas>`
    const x = 50 + position('textureScale', this.scale)
    const y = 50 - position('relief', this.relief)
    return html`<div class="profile" role="group" tabindex="0" aria-label="Surface profile"
      aria-description=${`Scale ${this.scale}×, relief ${this.relief}×. ${hint}`}
      data-tip=${hint} aria-keyshortcuts="ArrowLeft ArrowRight ArrowDown ArrowUp Home"
      @pointerdown=${this.down} @pointermove=${this.move} @lostpointercapture=${this.end} @pointerup=${this.end}
      @pointercancel=${this.end} @keydown=${inputDispatcher.focused(this.keys)} @dblclick=${this.reset}>
      <canvas width="640" height="360" aria-hidden="true"></canvas>
      <i aria-hidden="true" style=${`left:${x}%;top:${y}%`}></i>
    </div>`
  }
}
customElements.define('texture-sample', TextureSample)
