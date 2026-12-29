import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { eachFrame } from '@waterfallsim/studio/ui/each-frame'
import '@waterfallsim/studio/ui/figure-grip'
import type { FigureGrip } from '@waterfallsim/studio/ui/figure-grip'
import { LivePicture, type Sheet } from '@waterfallsim/studio/ui/live-picture'
import { brush, clamp, dice, type Point } from '@waterfallsim/studio/ui/plate-brush'
import '@waterfallsim/studio/ui/precise-value'
import { Nursery, paintShore, paintTrees } from '@waterfallsim/studio/ui/river-block-banks'
import { type Block, layBlock, layStop, sheetHeight, sheetWidth, soundBed, type Stop } from '@waterfallsim/studio/ui/river-block-map'
import { paintCurrent, paintLeaders } from '@waterfallsim/studio/ui/river-block-marks'
import { paintCanoe, paintEarth, paintFace, paintMeadow, paintMountains, paintShadow } from '@waterfallsim/studio/ui/river-block-scenery'
import { cascade, paintCurtain, paintFalls, paintGrain, paintSection, paintWater } from '@waterfallsim/studio/ui/river-block-water'
import styles from './styles/river-block.css'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { riverFlow, riverSurface, riverVelocity } from '@waterfallsim/studio/scene/environment'

/** The measurements printed around the block, in the order they are numbered. */
const measures = [
  ['riverLength', 'Length'], ['meander', 'Meander'], ['riverWidth', 'Width'], ['riverGrade', 'Slope'], ['riverDepth', 'Depth'],
] as const

function measurements(settings: Settings, water: Settings, scene?: object) {
  return measures.map(([param, label], index) => {
    const [, , , step, unit] = controls[param], digits = Math.max(2, String(step).split('.')[1]?.length ?? 0)
    const show = (s: Settings) => `${s[param].toFixed(digits)} ${unit}`
    const text = show(settings), now = show(water)
    return html`<div class="call" role="group" aria-label=${label} data-setting=${param}>
      <b><i aria-hidden="true">${index + 1}</i>${label}</b>
      <precise-value .scene=${scene} .param=${param} .value=${settings[param]} .text=${text} .label=${label}></precise-value>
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

/** Fixed artwork is shared across window sizes. A cold open prepares the
 * textures in slices. No snapshot of a river is taken during that work. */
interface Artwork {
  nursery: Nursery
  mountains: OffscreenCanvas
  meadow: OffscreenCanvas
  earth: OffscreenCanvas
  grain: OffscreenCanvas
  curtain: OffscreenCanvas
}
function* prepare(): Generator<unknown, Artwork> {
  const scale = 2, nursery = new Nursery(scale)
  const sheet = () => {
    const canvas = new OffscreenCanvas(sheetWidth * scale, sheetHeight * scale)
    const c = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D
    c.lineCap = c.lineJoin = 'round'
    c.scale(scale, scale)
    return { canvas, b: brush(c) }
  }
  const mountains = sheet(), meadow = sheet(), earth = sheet(), grain = sheet(), curtain = sheet()
  yield* paintMountains(mountains.b, .65)
  yield* paintMeadow(meadow.b, .55)
  yield* paintEarth(earth.b, .5)
  yield* paintGrain(grain.b)
  yield* paintCurtain(curtain.b)
  yield* nursery.grow()
  return { nursery, mountains: mountains.canvas, meadow: meadow.canvas, earth: earth.canvas, grain: grain.canvas, curtain: curtain.canvas }
}
const preparation = prepare()
let artwork: Artwork | undefined

/** Glints on the current, some on the river and the rest on the falls. */
const glints = (() => {
  const { rand, rnd } = dice(811)
  return Array.from({ length: 156 }, (_, i) => {
    const fall = i > 100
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
  declare scene?: object
  static override properties = { scene: { attribute: false }, settings: { attribute: false }, live: { attribute: false } }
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
  private time = 0
  private last = 0

  constructor() {
    super()
    new VisibleMeter(this, 16, () => !still.matches && !!this.block && !!this.pace, () => {
      if (!this.blank && performance.now() - this.last >= 12) this.shine()
    }, () => this.clear(), eachFrame)
  }
  private get water() { return this.live ?? this.settings }
  protected override get blank() { return !this.hasAttribute('painted') }
  private get narrow() { return this.clientWidth < 530 }
  /** How fast the glints run. Negative while the river is reversed. */
  private get pace() {
    const v = riverVelocity(this.water)
    return Math.abs(v) > .004 ? Math.sign(v) * clamp(Math.abs(v) / 4.32, .23, 2.1) : 0
  }
  private readonly settle = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    still.addEventListener('change', this.settle)
  }
  override disconnectedCallback() {
    still.removeEventListener('change', this.settle)
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    this.lay(this.block?.narrow ?? this.narrow)
  }
  private lay(narrow: boolean) {
    const s = this.water, bed = soundBed(s)
    const key = [traits(s), narrow, ...bed.map(depth => depth.toFixed(1))].join()
    if (key === this.key && this.block) return false
    this.key = key
    this.block = layBlock(s, narrow, bed)
    return true
  }
  protected override updated() {
    if (!this.showing) this.refresh()
    else if (this.shown !== this.key) this.draw()
  }
  protected override refresh() {
    if (!this.hasUpdated) return
    if (!this.showing) {
      if (this.shown !== this.key) {
        this.removeAttribute('painted')
        this.shown = ''
        for (const { value } of [this.land, this.lines]) if (value) value.width = 0
      }
      return
    }
    if (this.lay(this.narrow)) this.requestUpdate()
  }

  protected override *paint({ density }: Sheet) {
    while (!artwork) {
      const step = preparation.next()
      if (step.done) artwork = step.value
      else yield
    }
    this.density = Math.min(density, Math.max(1, devicePixelRatio))
    this.draw()
  }

  private density = 1
  private base: { key: string; canvas: OffscreenCanvas } | undefined

  /** Width, depth and meander usually leave the whole hillside intact. */
  private backdrop(width: number, height: number, block: Block, stock: Artwork) {
    const key = [width, height, block.s.riverGrade, block.end].join()
    if (this.base?.key === key) return this.base.canvas
    const canvas = this.base?.canvas ?? new OffscreenCanvas(width, height)
    if (canvas.width !== width || canvas.height !== height) { canvas.width = width; canvas.height = height }
    const c = canvas.getContext('2d') as OffscreenCanvasRenderingContext2D, b = brush(c)
    c.setTransform(width / sheetWidth, 0, 0, height / sheetHeight, 0, 0)
    c.lineCap = c.lineJoin = 'round'
    c.clearRect(0, 0, sheetWidth, sheetHeight)
    c.drawImage(stock.mountains, 0, 0, sheetWidth, sheetHeight)
    b.clip(block.land)
    c.drawImage(stock.meadow, 0, 0, sheetWidth, sheetHeight)
    c.restore()
    paintShadow(b, block)
    paintCanoe(b, block)
    paintFace(b, block, stock.earth)
    this.base = { key, canvas }
    return canvas
  }

  /** The positions, banks, bed, highlights and callouts commit in the same
   * browser frame. No delayed painting can overwrite a newer edit. */
  private draw() {
    const { block } = this
    if (!artwork || !block || !this.showing || !this.clientWidth || !this.clientHeight) return
    const c = this.canvas(this.land.value, this.density)
    if (!c) return
    const b = brush(c), { nursery, grain, curtain } = artwork
    c.drawImage(this.backdrop(c.canvas.width, c.canvas.height, block, artwork), 0, 0)
    c.scale(c.canvas.width / sheetWidth, c.canvas.height / sheetHeight)
    paintShore(b, block, nursery)
    paintWater(b, block, grain)
    paintSection(b, block)
    paintFalls(b, block, curtain)
    paintTrees(b, block, nursery)
    this.shown = this.key
    if (this.blank) this.toggleAttribute('painted', true)
    this.mark()
    if (!still.matches && this.pace) this.shine()
    else this.clear()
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
    const { block } = this, density = Math.min(2, Math.max(1.5, devicePixelRatio)), c = this.canvas(this.lines.value, density)
    // Nothing floats over a sheet that is still empty.
    if (!block || !c || this.blank) return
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
    const { block, pace } = this, now = performance.now(), c = this.canvas(this.light.value, 1)
    if (!block || !c || this.blank) return
    c.scale(c.canvas.width / sheetWidth, c.canvas.height / sheetHeight)
    this.time += Math.min(80, now - this.last) * .001 * pace
    this.last = now
    const { line, segment, dot } = brush(c), wet = clamp(block.flow / .8)
    for (const { fall, across, offset, rate, span, width, phase } of glints) {
      if (fall && !(wet && pace > 0)) continue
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
      const path = Array.from({ length: 4 }, (_, k) => cascade(block.s.rapids, across, from + span * k / 3, 4 + phase * .6, phase - 3, phase))
      line(path, '#fff', width * 1.24)
      const tip = path[3], d = (t - .63) * 5
      if (tip && d > 0) dot(tip[0] + phase * d, tip[1] - phase * 1.5, width, '#fff', width * 1.4, -.5)
    }
    c.globalAlpha = 1
  }

  /** The middle reach bends with the same horizontal motion as the handle.
   * Leave the rest of the paper free for vertical scrolling on a phone. */
  private bend(block: Block) {
    const banks = block.reach(1.6, 3.05, 0, 14).concat(block.reach(3.05, 1.6, 1, 14))
    const outline = banks.map(([x, y]) => `${(100 * x / sheetWidth).toFixed(2)}% ${(100 * y / sheetHeight).toFixed(2)}%`).join(',')
    return html`<div class="bend" aria-hidden="true" style=${`clip-path:polygon(${outline})`}
      @pointerdown=${(e: PointerEvent) => this.renderRoot.querySelector<FigureGrip>('[data-stop=meander]')?.grab(e)}></div>`
  }

  private stop(name: Stop, param: Parameter, label: string) {
    const { block } = this
    if (!block) return nothing
    const upright = param === 'riverLength' || param === 'riverGrade' || param === 'riverDepth'
    const [x, y] = block.stops[name], size = upright ? sheetHeight : sheetWidth
    return html`<figure-grip data-stop=${name} .scene=${this.scene} .param=${param} .label=${label} .hint=${hints[name]} axis=${upright ? 'y' : 'x'}
      .value=${this.settings[param]} .live=${this.water[param]}
      .track=${(value: number) => layStop(trial(this.water, param, value), block.narrow, name)[upright ? 1 : 0] / size}
      style=${`left:${x / sheetWidth * 100}%;top:${y / sheetHeight * 100}%`}></figure-grip>`
  }
  protected override render() {
    return html`<canvas ${ref(this.land)} aria-hidden="true"></canvas><canvas ${ref(this.light)} aria-hidden="true"></canvas>
      <canvas ${ref(this.lines)} aria-hidden="true"></canvas>
      ${this.settings.riverEnabled && this.block ? this.bend(this.block) : nothing}
      ${measurements(this.settings, this.water, this.scene)}
      ${this.settings.riverEnabled ? [...measures.map(([param, label]) => this.stop(param, param, label)),
        this.stop('far', 'riverWidth', 'Width at the opposite bank')] : nothing}`
  }
}
customElements.define('river-block', RiverBlock)
