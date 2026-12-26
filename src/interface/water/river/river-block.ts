import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { controls, type Parameter, type Settings } from '../../../simulation/settings/settings'
import './figure-grip'
import { LivePicture, type Sheet } from '../../controls/live-picture'
import { brush, clamp, type Point } from './plate-brush'
import '../../controls/precise-value'
import { Nursery, paintEdge, paintShore, paintTrees } from './river-block-banks'
import { type Block, layBlock, layStop, sheetHeight, sheetWidth, soundBed, type Stop } from './river-block-map'
import { paintCurrent, paintLeaders } from './river-block-marks'
import { paintEarth, paintFace, paintMeadow, paintMountains, paintShadow } from './river-block-scenery'
import { cascade, paintFalls, paintSection, paintWater } from './river-block-water'
import styles from './river-block.css'
import { VisibleMeter } from '../../controls/visible-meter'
import { riverFlow, riverSurface, riverVelocity } from '../../../simulation/core/environment'

/** The measurements printed around the block, in the order they are numbered. */
const measures = [
  ['riverLength', 'Length'], ['meander', 'Meander'], ['riverWidth', 'Width'], ['riverGrade', 'Slope'], ['riverDepth', 'Depth'],
] as const

function measurements(settings: Settings, water: Settings) {
  return measures.map(([param, label], index) => {
    const [, , , step, unit] = controls[param], digits = String(step).split('.')[1]?.length ?? 0
    const show = (s: Settings) => `${s[param].toFixed(digits)} ${unit}`
    const text = show(settings), now = show(water)
    return html`<div class="call" role="group" aria-label=${label} data-setting=${param}>
      <b><i aria-hidden="true">${index + 1}</i>${label}</b>
      <precise-value .param=${param} .value=${settings[param]} .text=${text} .label=${label}></precise-value>
      ${now === text ? nothing : html`<small>now ${now}</small>`}</div>`
  })
}

/** The menu keeps the real measurements without starting the animated plate. */
class RiverCutaway extends LitElement {
  static override properties = { settings: { attribute: false }, live: { attribute: false } }
  static override styles = styles
  declare settings: Settings
  declare live: Settings
  protected override render() {
    return html`<slot></slot>${measurements(this.settings, this.live)}`
  }
}
customElements.define('river-cutaway', RiverCutaway)

const hints: Record<Stop, string> = {
  riverLength: 'Drag up for a longer channel.', meander: 'Drag sideways to bend the river.',
  riverWidth: 'Drag sideways to move the banks.', far: 'Drag sideways to move the banks.',
  riverGrade: 'Drag up for a steeper bed.', riverDepth: 'Drag down for deeper water.',
}
/** The settings a hand moves here or in another editor to change the plate. */
const painted = ['riverEnabled', 'riverLinked', 'riverLength', 'meander', 'riverWidth', 'riverGrade', 'riverDepth', 'lip', 'rapids',
  'riverRiffles', 'riverShear', 'riverSilt', 'freeze', 'waterfallShape', 'fallStrength'] as const satisfies readonly (keyof Settings)[]
/** What the plate shows of a scene. The water is the river's own once it is unlinked. */
const traits = (s: Settings) => [...painted.map(name => s[name]), ...riverSurface(s)].map(value => typeof value === 'number' ? value.toFixed(3) : value)
  .concat(riverFlow(s).toFixed(1), riverVelocity(s).toFixed(1)).join()
/** The scene with one value changed, without copying a thousand others for every look. */
const trial = (s: Settings, key: Parameter, value: number): Settings => Object.create(s, { [key]: { value } })
const still = matchMedia('(prefers-reduced-motion: reduce)')

interface Stock { mountains: OffscreenCanvas; meadow: OffscreenCanvas; earth: OffscreenCanvas; nursery: Nursery }

const blank = (width: number, height: number) => {
  const canvas = new OffscreenCanvas(width, height), c = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D
  c.lineCap = c.lineJoin = 'round'
  return { canvas, c }
}
const probe = new OffscreenCanvas(1, 1), drop = probe.getContext('2d')
/** Browsers put off the real work of a drawing until it is copied. Copy a dot
 * at every pause, so that no single frame has to finish all of it. */
function* steadily(canvas: OffscreenCanvas, strokes: Iterable<unknown>) {
  const settle = () => {
    drop?.drawImage(canvas, 0, 0, 1, 1)
    probe.transferToImageBitmap().close()
  }
  for (const _ of strokes) yield settle()
  settle()
}

/** The parts that do not depend on the river, painted once for each size. A
 * window that closes halfway leaves its work for the next one to finish. */
class Scenery {
  stock: Stock | undefined
  private readonly work: Iterator<unknown>
  constructor(readonly scale: number, more = 1) { this.work = this.grow(more) }
  private *grow(more: number) {
    const { scale } = this, nursery = new Nursery(scale)
    const sheet = () => {
      const { canvas, c } = blank(Math.ceil(sheetWidth * scale), Math.ceil(sheetHeight * scale))
      c.scale(scale, scale)
      return { canvas, b: brush(c) }
    }
    const mountains = sheet(), meadow = sheet(), earth = sheet()
    yield* steadily(mountains.canvas, paintMountains(mountains.b, more))
    yield* steadily(meadow.canvas, paintMeadow(meadow.b, more))
    yield* steadily(earth.canvas, paintEarth(earth.b, more))
    yield* nursery.grow(more)
    this.stock = { mountains: mountains.canvas, meadow: meadow.canvas, earth: earth.canvas, nursery }
  }
  *ready() {
    while (!this.stock) yield this.work.next()
    return this.stock
  }
}
/** How many sizes of scenery, and how many finished plates, outlive their window. */
const kept = 2
const sceneries: Scenery[] = []
const plates = new Map<string, OffscreenCanvas>()
/** Thin scenery for the first sketch at any size. */
let draft: Scenery | undefined
function sceneryAt(scale: number) {
  const known = sceneries.findIndex(scenery => scenery.scale === scale)
  const scenery = sceneries.splice(known, known < 0 ? 0 : 1)[0] ?? new Scenery(scale)
  sceneries.unshift(scenery)
  sceneries.length = Math.min(kept, sceneries.length)
  return scenery
}
function keepPlate(key: string, plate: OffscreenCanvas) {
  plates.delete(key)
  plates.set(key, plate)
  for (const old of plates.keys()) if (plates.size > kept) plates.delete(old)
}

/** Glints on the current, some on the river and the rest on the falls. */
const glints = (() => {
  const { rand, rnd } = brush(new OffscreenCanvas(1, 1).getContext('2d') as OffscreenCanvasRenderingContext2D, 811)
  return Array.from({ length: 240 }, (_, i) => {
    const fall = i > 150
    return { fall, across: fall ? rand(.01, 1.01) : rand(.16, .85), offset: rnd(), rate: fall ? rand(.59, .94) : rand(.066, .107),
      span: fall ? rand(.02, .12) : rand(.009, .044), width: rand(.45, 1.36), phase: rand(0, 6) }
  })
})()

/**
 * The river as an illustrated block of land, cut away along its near bank. The
 * channel comes from the simulation. Land, trees and rock are painted once and
 * kept. Only the glints move, and only while someone can see them.
 */
export class RiverBlock extends LivePicture {
  static override properties = { settings: { attribute: false }, live: { attribute: false } }
  static override styles = styles
  declare settings: Settings
  declare live?: Settings
  private readonly land = createRef<HTMLCanvasElement>()
  private readonly light = createRef<HTMLCanvasElement>()
  private readonly lines = createRef<HTMLCanvasElement>()
  private block: Block | undefined
  private key = ''
  /** The key of the picture on the sheet. */
  private shown = ''
  private stale = false
  private changed = 0
  private finish = 0
  private scenery: Scenery | undefined
  private time = 0
  private last = 0

  constructor() {
    super()
    new VisibleMeter(this, 40, () => !still.matches && !!this.block && !!this.pace, this.shine, () => this.clear())
  }
  private get water() { return this.live ?? this.settings }
  protected override get blank() { return !this.hasAttribute('painted') }
  private get narrow() { return this.clientWidth < 524 }
  /** How fast the glints run. Negative while the river is reversed. */
  private get pace() {
    const s = this.water, v = riverVelocity(s)
    return s.riverEnabled ? Math.sign(v) * clamp(Math.abs(v) / 4.32, .23, 2.1) * Number(Math.abs(v) > .004) : 0
  }
  private readonly settle = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    still.addEventListener('change', this.settle)
  }
  override disconnectedCallback() {
    still.removeEventListener('change', this.settle)
    clearTimeout(this.finish)
    clearTimeout(this.rest)
    this.rest = 0
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    this.lay()
  }
  private lay() {
    const s = this.water
    const key = [traits(s), this.narrow, ...soundBed(s).map(depth => depth.toFixed(1))].join()
    if (key === this.key && this.block) return false
    if (this.key) this.changed = performance.now()
    this.key = key
    this.block = layBlock(s, this.narrow)
    return true
  }
  private seenKey = ''
  private authored = ''
  private rest = 0
  protected override updated() {
    const hand = traits(this.settings), now = this.key + hand
    if (now === this.seenKey) return
    this.seenKey = now
    // A person's edit is painted at once. Automation gets a new plate a few
    // times a second, while the stops, arrows and values keep up with it.
    if (hand !== this.authored) {
      this.authored = hand
      return this.repaint()
    }
    this.refresh()
    this.rest ||= window.setTimeout(() => {
      this.rest = 0
      this.repaint()
    }, 450)
  }
  protected override refresh() {
    if (!this.hasUpdated) return
    if (!this.showing) return this.forget()
    if (this.lay()) this.requestUpdate()
    this.mark()
  }

  /** A river that changes out of sight comes back to an empty sheet and a quick
   * sketch, never as it was. A picture still being painted then is not shown. */
  private forget() {
    if (this.shown === this.key) return
    this.stale = true
    this.removeAttribute('painted')
    for (const { value } of [this.land, this.lines]) if (value) value.width = 0
  }

  protected override *paint({ width, height, density }: Sheet) {
    this.stale = false
    const scale = Math.min(3, Math.max(width / sheetWidth, height / sheetHeight) * density)
    if (!this.scenery || Math.abs(this.scenery.scale / scale - 1) >= .15) this.scenery = sceneryAt(scale)
    const { scenery } = this
    const title = () => [width, height, density, scenery.scale, this.key].join()
    // An empty sheet gets a sketch first, on thin scenery if need be.
    if (!plates.has(title()) && !this.hasAttribute('painted')) {
      draft ??= new Scenery(1, .15)
      const stock = scenery.stock ?? (yield* draft.ready()), { key } = this
      const sketch = yield* this.plate(stock, width, height, 1, .3)
      if (sketch) this.show(sketch, key)
    }
    const stock = yield* scenery.ready()
    // While something moves, a lighter sketch keeps up with it.
    const moving = !!this.changed && performance.now() - this.changed < 260
    const { key } = this, name = title(), old = plates.get(name)
    clearTimeout(this.finish)
    if (moving && !old) this.finish = window.setTimeout(() => this.repaint(), 300)
    const plate = old ?? (yield* this.plate(stock, width, height, moving ? 1 : density, moving ? .3 : 1))
    if (!plate) return
    if (old || !moving) keepPlate(name, plate)
    this.show(plate, key)
  }
  private *plate(stock: Stock, width: number, height: number, density: number, more: number) {
    const { block } = this
    if (!block) return
    const sheet = () => blank(Math.round(width * density), Math.round(height * density))
    // Lay the plate down in parts.
    const plate = sheet(), part = sheet(), { c } = part, b = brush(c)
    c.scale(part.canvas.width / sheetWidth, part.canvas.height / sheetHeight)
    const lay = () => {
      plate.c.drawImage(part.canvas, 0, 0)
      c.clearRect(0, 0, sheetWidth, sheetHeight)
    }
    const strokes = function* () {
      c.drawImage(stock.mountains, 0, 0, sheetWidth, sheetHeight)
      b.clip(block.land)
      c.drawImage(stock.meadow, 0, 0, sheetWidth, sheetHeight)
      c.restore()
      paintShadow(b, block)
      yield
      yield* paintFace(b, block, stock.earth)
      yield* paintShore(b, block, more)
      yield lay()
      yield* paintWater(b, block, more)
      yield lay()
      yield* paintSection(b, block, more)
      yield lay()
      yield* paintFalls(b, block, more)
      yield lay()
      yield* paintEdge(b, block, stock.nursery, false, more)
      yield* paintTrees(b, block, stock.nursery, more)
      yield* paintEdge(b, block, stock.nursery, true, more)
      yield lay()
    }
    yield* steadily(part.canvas, strokes())
    return plate.canvas
  }
  private show(plate: OffscreenCanvas, key: string) {
    const face = this.land.value, paper = face?.getContext('2d')
    if (!face || !paper || this.stale) return
    this.shown = key
    if (face.width !== plate.width || face.height !== plate.height) {
      face.width = plate.width
      face.height = plate.height
    }
    paper.globalCompositeOperation = 'copy'
    paper.drawImage(plate, 0, 0)
    if (this.hasAttribute('painted')) return
    this.toggleAttribute('painted', true)
    this.mark()
  }

  private canvas(canvas: HTMLCanvasElement | undefined, density: number) {
    const c = canvas?.getContext('2d')
    if (!canvas || !c) return
    const width = Math.round(this.clientWidth * density), height = Math.round(this.clientHeight * density)
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height }
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, width, height)
    c.lineCap = c.lineJoin = 'round'
    return c
  }
  /** Arrows, leader lines and dimensions follow the pointer at once. */
  private mark() {
    const { block } = this, density = Math.max(2, devicePixelRatio), c = this.canvas(this.lines.value, density)
    // Nothing floats over a sheet that is still empty.
    if (!block || !c || !this.hasAttribute('painted')) return
    c.scale(density, density)
    const x = this.clientWidth / sheetWidth, y = this.clientHeight / sheetHeight, frame = this.getBoundingClientRect()
    const place = ([a, b]: Point): Point => [a * x, b * y]
    paintCurrent(brush(c), block, place, this.water.riverEnabled)
    if (!this.settings.riverEnabled) return
    paintLeaders(brush(c), block, place, name => {
      const box = this.renderRoot.querySelector(`[data-setting="${name}"]`)?.getBoundingClientRect()
      return new DOMRect((box?.x ?? 0) - frame.x, (box?.y ?? 0) - frame.y, box?.width ?? 0, box?.height ?? 0)
    })
  }
  private clear() { this.canvas(this.light.value, 1) }
  private readonly shine = () => {
    const { block } = this, now = performance.now(), c = this.canvas(this.light.value, 1.5)
    if (!block || !c || !this.hasAttribute('painted')) return
    c.scale(c.canvas.width / sheetWidth, c.canvas.height / sheetHeight)
    this.time += Math.min(80, now - this.last) * .001 * this.pace
    this.last = now
    const { line, segment, dot } = brush(c), wet = clamp(block.flow / .8)
    for (const { fall, across, offset, rate, span, width, phase } of glints) {
      if (fall && !(wet && this.pace > 0)) continue
      const t = ((offset + this.time * rate) % 1 + 1) % 1, shine = .5 + .5 * Math.sin(phase * 12 + t * 51)
      c.globalAlpha = (.28 + .59 * shine) * clamp(t * 12) * clamp((1 - t) * 8) * (fall ? wet : 1)
      if (!fall) {
        const a = t * 3.64 + .27, m = block.at(a + span * .5, across + .005)
        line([block.at(a, across), m, block.at(a + span, across)], '#edfffa', width)
        if (shine > .84) {
          segment(m[0] - 2, m[1], m[0] + 3, m[1], '#fffde8', .75)
          segment(m[0], m[1] - 1, m[0], m[1] + 1.1, '#fff', .63)
        }
        continue
      }
      const from = t * 1.03 - .14
      const path = Array.from({ length: 6 }, (_, k) => cascade(block, across, from + span * k / 5, 4 + phase * .6, phase - 3, phase))
      line(path, '#fff', width * 1.24)
      const tip = path[5], d = (t - .63) * 5
      if (tip && d > 0) dot(tip[0] + phase * d, tip[1] - phase * 1.5, width, '#fff', width * 1.4, -.5)
    }
    c.globalAlpha = 1
  }

  private stop(name: Stop, param: Parameter, label: string) {
    const { block, narrow } = this
    if (!block) return nothing
    const upright = param === 'riverLength' || param === 'riverGrade' || param === 'riverDepth'
    const [x, y] = block.stops[name], size = upright ? sheetHeight : sheetWidth
    return html`<figure-grip .param=${param} .label=${label} .hint=${hints[name]} axis=${upright ? 'y' : 'x'}
      .value=${this.settings[param]} .live=${this.water[param]}
      .track=${(value: number) => layStop(trial(this.water, param, value), narrow, name)[upright ? 1 : 0] / size}
      style=${`left:${x / sheetWidth * 100}%;top:${y / sheetHeight * 100}%`}></figure-grip>`
  }
  protected override render() {
    return html`<canvas ${ref(this.land)} aria-hidden="true"></canvas><canvas ${ref(this.light)} aria-hidden="true"></canvas>
      <canvas ${ref(this.lines)} aria-hidden="true"></canvas>
      ${measurements(this.settings, this.water)}
      ${this.settings.riverEnabled ? [...measures.map(([param, label]) => this.stop(param, param, label)),
        this.stop('far', 'riverWidth', 'Width at the opposite bank')] : nothing}`
  }
}
customElements.define('river-block', RiverBlock)
