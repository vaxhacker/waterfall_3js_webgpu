import { html, LitElement, nothing, svg, type PropertyValues } from 'lit'
import { shapeOutline } from '../gpu/placed-rocks'
import { fitRock, rockMaterials, type Rock } from '../sim/placed-rocks'
import type { RockShape } from '../sim/rock-shapes'
import { emit } from './events'
import { RockPainter, type CliffLook, type DrawnRock, type FallsLayout } from './rock-painter'
import styles from './styles/rock-falls.css'
import { VisibleMeter } from './visible-meter'

export type RockPatch = Partial<Pick<Rock, 'x' | 'y' | 'size' | 'tilt'>>
type Grip = 'size' | 'tilt'
type Edges = readonly (readonly [number, number])[]

const lip = 14, slack = 6, closest = 1.75
const mix = (a: number, b: number, f: number) => a + (b - a) * f
const signs = {
  size: 'M-8-8 8 8M8 1V8H1M-8-1V-8H-1', tilt: 'M-9 4A10 10 0 0 1 9 4M9-3V4H2M-9-3V4H-2',
}

/** The falls from the front, to scale, with the placed rocks in them. It
 * shows the stretch the rocks stand in, up to half again as large as the
 * whole falls. Drag a rock, its size or its tilt, or tap the falls for another.
 * @fires rock-pick with the number of a rock
 * @fires rock-edit with the values to change on the picked rock, at most once a frame
 * @fires rock-add with the place in meters
 * @fires rock-remove to take out the picked rock */
export class RockFalls extends LitElement {
  static override styles = styles
  static override properties = {
    rocks: { attribute: false }, pick: { type: Number }, edges: { attribute: false }, cliff: { attribute: false },
    flow: { type: Number }, breaks: { type: Boolean }, running: { type: Boolean }, still: { type: Boolean },
    ghost: { attribute: false }, size: { state: true },
  }
  declare rocks: readonly Rock[]
  declare pick: number
  /** Left and right edge of the falls in meters, evenly spaced from the pool to `top`. */
  declare edges: Edges
  declare cliff: CliffLook
  /** 0 for dry falls to 1. */
  declare flow: number
  /** Whether the water parts around the rocks. */
  declare breaks: boolean
  declare running: boolean
  /** Show the rocks without letting them be moved. */
  declare still: boolean
  /** A shape on its way from the shelf. */
  declare ghost?: Rock | undefined
  declare private size: readonly [number, number]
  static readonly top = 5.8
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private painter: RockPainter | null | undefined
  private canvas: HTMLCanvasElement | undefined
  private readonly watch = new ResizeObserver(([entry]) => {
    const { width, height } = entry!.contentRect
    this.size = [Math.round(width), Math.round(height)]
  })
  /** Lowest and highest meter in view. */
  private view: readonly [number, number] = [0, RockFalls.top]
  private time = 40
  private last = 0
  private drag: { grip: Grip | 'move'; id: number; x: number; y: number; from: Rock; up: number } | undefined
  private tap: { id: number; x: number; y: number } | undefined
  private pending: RockPatch | undefined
  private frame = 0

  constructor() {
    super()
    this.rocks = []
    this.pick = 0
    this.edges = [[-3.5, 2.5], [-3.2, 1.8]]
    this.cliff = [1, 1.05, .18, 1.35, 3841]
    this.flow = 1
    this.breaks = this.running = true
    this.still = false
    this.size = [0, 0]
    new VisibleMeter(this, 33, () => this.running && !this.still && !this.reduced.matches, () => this.tick(), () => { this.last = 0 })
  }
  override connectedCallback() {
    super.connectedCallback()
    this.watch.observe(this)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.watch.disconnect()
    cancelAnimationFrame(this.frame)
    this.painter?.destroy()
    this.canvas?.remove()
    this.canvas = this.painter = this.drag = this.tap = this.pending = undefined
    this.frame = 0
    this.size = [0, 0]
  }

  private get layout(): FallsLayout & { meter: number; middle: number } {
    const [width, height] = this.size, scale = width < 510 ? .72 : 1, floor = height - lip - (scale < 1 ? 20 : 30)
    const [bottom, top] = this.view, meter = Math.max(1, Math.min((floor - 8) / (top - bottom), width / 7 * closest))
    const pool = floor + bottom * meter, low = this.edges[0]!, high = this.edges.at(-1)!, middle = (low[0] + low[1]) / 2
    const band = ([a, b]: readonly [number, number]) => [width / 2 + ((a + b) / 2 - middle) * meter, (b - a) / 2 * meter] as const
    const foot = band(low), at = band(high), up = pool / (RockFalls.top * meter)
    // The painter wants the falls' sides at the top of the drawing.
    return { width, height, pool, meter, middle, scale, foot, head: [mix(foot[0], at[0], up), Math.max(8, mix(foot[1], at[1], up))] }
  }
  /** Heights the rocks take up, with room above for the buttons and below
   * for what the water does next. */
  private get reach(): readonly [number, number] {
    const ends = this.rocks.map(rock => {
      const { tall, size } = this.place(rock), half = tall / size * rock.size
      return [rock.y - half, rock.y + half] as const
    })
    return ends.length ? [Math.min(...ends.map(e => e[0])), Math.max(...ends.map(e => e[1]))] : [0, RockFalls.top]
  }
  /** The fewest meters from floor to top that leave room for the rocks at the sides. */
  private get across() {
    const { width, middle, scale } = this.layout, floor = this.size[1] - lip - (scale < 1 ? 20 : 30)
    const far = Math.max(...this.rocks.map(rock => {
      const { wide, size } = this.place(rock)
      return Math.abs(rock.x - middle) + wide / size * rock.size
    }))
    return (floor - 8) * (far + .1) / Math.max(1, width / 2)
  }
  /** Moves the view when a rock comes or goes, and otherwise only to keep
   * every rock in it. A rock on its way never sees the falls jump. */
  private look(afresh: boolean) {
    const [low, high] = this.reach, [width] = this.size, whole = RockFalls.top
    if (!this.rocks.length || !this.size[1]) this.view = [0, whole]
    else if (afresh) {
      const head = Math.min(.4, (width < 510 ? 84 : 138) / this.size[1]), bottom = low < .9 ? 0 : low - .5
      const span = Math.min(whole, Math.max(whole / closest, this.across, (high + .12 - bottom) / (1 - head)))
      const from = Math.min(bottom, whole - span)
      this.view = [from, from + span]
    } else {
      const [bottom, top] = this.view
      const from = low < bottom + .1 ? Math.max(0, low - .3) : bottom, to = Math.min(whole, Math.max(top, high + .1, from + this.across))
      if (from !== bottom || to !== top) this.view = [from, to]
    }
  }
  /** A point on the screen in the falls' meters, or nothing off the falls. */
  meters(clientX: number, clientY: number) {
    const box = this.getBoundingClientRect(), { width, height, pool, meter, middle } = this.layout
    const px = (clientX - box.left) / box.width * width, py = (clientY - box.top) / box.height * height
    if (!meter || px < 0 || py < 0 || px > width || py > Math.min(height, pool + 20)) return
    const x = middle + (px - width / 2) / meter, y = Math.max(0, (pool - py) / meter)
    const at = Math.min(1, y / RockFalls.top) * (this.edges.length - 1), i = Math.min(this.edges.length - 2, Math.floor(at)), f = at - i
    const [left, right] = [0, 1].map(k => this.edges[i]![k as 0] * (1 - f) + this.edges[i + 1]![k as 0] * f) as [number, number]
    return x > left - .2 && x < right + .2 ? { x, y } : undefined
  }

  private place(rock: Rock) {
    const { width, pool, meter, middle } = this.layout, a = rock.tilt * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a)
    const x = width / 2 + (rock.x - middle) * meter, y = pool - rock.y * meter, size = rock.size * meter
    const outline = shapeOutline(rock.shape).map(([u, v]) => [(cos * u + sin * v) * size, (sin * u - cos * v) * size] as const)
    return { x, y, size, outline, wide: Math.max(...outline.map(p => Math.abs(p[0]))), tall: Math.max(...outline.map(p => Math.abs(p[1]))) }
  }

  private tick() {
    const now = performance.now()
    if (this.last) this.time += Math.min(.2, (now - this.last) / 1000)
    this.last = now
    this.paint()
  }
  private paint() {
    const { width, height } = this.layout
    if (width < 40 || height < 60 || !this.isConnected) return
    if (!this.canvas) {
      this.canvas = document.createElement('canvas')
      this.canvas.setAttribute('aria-hidden', 'true')
      this.canvas.addEventListener('webglcontextlost', () => {
        this.canvas?.remove()
        this.canvas = this.painter = undefined
        setTimeout(() => this.paint(), 500)
      }, { once: true })
      this.renderRoot.querySelector('.view')!.prepend(this.canvas)
      this.painter = RockPainter.make(this.canvas)
      this.toggleAttribute('plain', !this.painter)
    }
    const drawn = this.rocks.map((rock, i): DrawnRock => {
      const { x, y, size, wide, tall } = this.place(rock)
      return { shape: rock.shape, material: rock.material, tilt: rock.tilt, x, y, size, wide, tall, picked: i === this.pick && !this.still }
    })
    this.painter?.paint(this.layout, drawn, this.cliff,
      { time: this.time, flow: this.flow, breaks: this.breaks }, Math.min(2, devicePixelRatio || 1))
  }
  protected override willUpdate(changed: PropertyValues) {
    const before = changed.get('rocks') as readonly Rock[] | undefined
    if (changed.has('size') || (changed.has('rocks') && before?.length !== this.rocks.length)) this.look(true)
    else if (changed.has('rocks')) this.look(false)
  }
  protected override updated(changed: PropertyValues<this>) {
    if (!(changed.size === 1 && changed.has('ghost'))) this.paint()
  }

  private send(patch: RockPatch) {
    this.pending = { ...this.pending, ...patch }
    this.frame ||= requestAnimationFrame(() => {
      this.frame = 0
      const next = this.pending
      this.pending = undefined
      if (next) emit(this, 'rock-edit', next)
    })
  }
  /** Meters above the pool at a point of the drawing. */
  private height(y: number) {
    const { pool, meter } = this.layout
    return (pool - y) / meter
  }
  private point(event: PointerEvent) {
    const box = this.getBoundingClientRect(), [width, height] = this.size
    return { x: (event.clientX - box.left) / box.width * width, y: (event.clientY - box.top) / box.height * height }
  }
  private readonly grab = (event: PointerEvent) => {
    if (this.still || event.button || !event.isPrimary) return
    const target = event.target as Element, at = this.point(event)
    const grip = target.closest<SVGElement>('[data-grip]')?.dataset.grip as Grip | undefined
    const found = grip ? this.pick : Number(target.closest<SVGElement>('[data-rock]')?.dataset.rock ?? -1)
    const rock = this.rocks[found]
    ;(event.currentTarget as Element).setPointerCapture(event.pointerId)
    event.preventDefault()
    if (!rock) {
      this.tap = { id: event.pointerId, ...at }
      return
    }
    if (found !== this.pick) emit(this, 'rock-pick', found)
    this.renderRoot.querySelector<SVGElement>(`[data-rock="${found}"]`)?.focus({ preventScroll: true })
    this.drag = { grip: grip ?? 'move', id: event.pointerId, ...at, from: rock, up: this.height(at.y) - rock.y }
  }
  private readonly pull = (event: PointerEvent) => {
    const { drag, tap } = this, at = this.point(event)
    if (tap?.id === event.pointerId && Math.hypot(at.x - tap.x, at.y - tap.y) > slack) this.tap = undefined
    if (drag?.id !== event.pointerId) return
    const { from, grip } = drag, { meter } = this.layout, c = this.place(from)
    if (grip === 'move') {
      const { x, y } = fitRock({ ...from, x: from.x + (at.x - drag.x) / meter, y: this.height(at.y) - drag.up })
      this.send({ x, y })
    } else if (grip === 'size') {
      const more = Math.hypot(at.x - c.x, at.y - c.y) - Math.hypot(drag.x - c.x, drag.y - c.y)
      this.send({ size: fitRock({ ...from, size: from.size + more / meter }).size })
    } else {
      const turn = Math.atan2(at.x - c.x, c.y - at.y) - Math.atan2(drag.x - c.x, c.y - drag.y)
      this.send({ tilt: fitRock({ ...from, tilt: from.tilt + Math.atan2(Math.sin(turn), Math.cos(turn)) * 180 / Math.PI }).tilt })
    }
  }
  private readonly release = (event: PointerEvent) => {
    if (this.drag?.id === event.pointerId) this.drag = undefined
    if (this.tap?.id !== event.pointerId) return
    this.tap = undefined
    const at = event.type === 'pointerup' && this.meters(event.clientX, event.clientY)
    if (at) emit(this, 'rock-add', at)
  }
  private readonly press = (event: KeyboardEvent) => {
    const n = Number((event.currentTarget as SVGElement).dataset.rock), rock = this.rocks[n]
    if (!rock || this.still || event.ctrlKey || event.metaKey || event.altKey) return
    const step = event.shiftKey ? .25 : .05
    const patch: RockPatch | undefined = {
      ArrowLeft: { x: rock.x - step }, ArrowRight: { x: rock.x + step }, ArrowUp: { y: rock.y + step }, ArrowDown: { y: rock.y - step },
      '+': { size: rock.size + .05 }, '=': { size: rock.size + .05 }, '-': { size: rock.size - .05 },
      '[': { tilt: rock.tilt - 5 }, ']': { tilt: rock.tilt + 5 },
    }[event.key]
    const choose = event.key === 'Enter' || event.key === ' ', gone = event.key === 'Delete' || event.key === 'Backspace'
    if (!patch && !choose && !gone) return
    event.preventDefault()
    event.stopPropagation()
    if (n !== this.pick) emit(this, 'rock-pick', n)
    if (gone) emit(this, 'rock-remove', undefined)
    if (!patch) return
    const fitted = fitRock({ ...rock, ...patch })
    this.send(Object.fromEntries(Object.keys(patch).map(key => [key, fitted[key as keyof RockPatch]])) as RockPatch)
  }

  private grip(kind: Grip, x: number, y: number, r: number, side: 1 | -1, label: string) {
    const { width } = this.layout, w = label.length * (width < 510 ? 6.9 : 8.2) + r + 14, h = width < 510 ? 26 : 30
    return svg`<g data-grip=${kind} transform=${`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <rect class="tag" x=${side > 0 ? 0 : -w} y=${-h / 2} width=${w} height=${h} rx=${h / 2}/>
        <text x=${side * (r + 8)} y="1" text-anchor=${side > 0 ? 'start' : 'end'}>${label}</text>
      <rect class="reach" x="-22" y=${kind === 'tilt' ? -26 : -18} width="44" height="44"/><circle class="knob" r=${r}/><path transform=${`scale(${r / 20})`} d=${signs[kind]}/></g>`
  }
  /** Size and tilt stand beside the rock, never on it. */
  private handles(rock: Rock) {
    const c = this.place(rock), { width, height, scale } = this.layout, r = scale < 1 ? 13 : 16, tag = scale < 1 ? 104 : 124
    const others = this.rocks.filter(other => other !== rock).map(other => this.place(other))
    const y = Math.min(height - lip - 2 * r - 8, Math.max(2 * r + 8, c.y))
    // On the side with room, away from the other rocks when there is a choice.
    const crowd = (side: 1 | -1) => {
      const x = c.x + side * (c.wide + r + 9), [left, right] = side > 0 ? [x - r, x + tag] : [x - tag, x + r]
      return (left < 4 || right > width - 4 ? 100 : 0) + others.filter(o => o.x + o.wide > left && o.x - o.wide < right && Math.abs(o.y - y) < o.tall + 2 * r + 5).length
    }
    const side = crowd(-1) < crowd(1) ? -1 : 1, x = Math.min(width - r - 3, Math.max(r + 3, c.x + side * (c.wide + r + 9)))
    return svg`<g class="grips">
      ${this.grip('tilt', x, y - r - 5, r, side, `Tilt ${rock.tilt < 0 ? '−' : ''}${Math.abs(rock.tilt)}°`)}
      ${this.grip('size', x, y + r + 5, r, side, `Size ${rock.size.toFixed(2)} m`)}</g>`
  }
  private stone(rock: Rock, i: number) {
    const c = this.place(rock), on = i === this.pick && !this.still
    const points = c.outline.map(([x, y]) => `${(c.x + x).toFixed(1)},${(c.y + y).toFixed(1)}`).join(' ')
    return svg`<g class="rock" data-rock=${i} ?data-on=${on} role="button" tabindex=${this.still ? nothing : 0} aria-pressed=${String(on)}
      aria-label=${`Rock ${i + 1}, ${rock.shape}, ${rock.material.toLowerCase()}, ${rock.x.toFixed(2)} m across, ${rock.y.toFixed(2)} m up, size ${rock.size.toFixed(2)} m, tilt ${rock.tilt}°`}
      aria-description="Arrow keys move it, with Shift further. Plus and minus resize. Square brackets tilt. Delete removes it."
      @keydown=${this.press}>
      ${on ? svg`<circle class="reach" cx=${c.x.toFixed(1)} cy=${c.y.toFixed(1)} r="22"/>` : nothing}
      <polygon class="body" style=${`--stone:${rockMaterials[rock.material].color}`} points=${points}/>
      ${on || this.still ? nothing : svg`<g class="badge" transform=${`translate(${c.x.toFixed(1)} ${(c.y + c.tall * .3).toFixed(1)})`}><circle r="11"/><text y="1" text-anchor="middle">${i + 1}</text></g>`}
    </g>`
  }
  private shadow(rock: Rock) {
    const c = this.place(rock)
    return svg`<polygon class="ghost" points=${c.outline.map(([x, y]) => `${(c.x + x).toFixed(1)},${(c.y + y).toFixed(1)}`).join(' ')}/>`
  }

  protected override render() {
    const [width, height] = this.size, rock = this.still ? undefined : this.rocks[this.pick]
    return html`<div class="view">
      <svg viewBox=${`0 0 ${width} ${height}`} role="group" aria-label="The falls and your rocks"
        @pointerdown=${this.grab} @pointermove=${this.pull} @pointerup=${this.release} @pointercancel=${this.release}>
        ${width ? html`${this.rocks.map((r, i) => this.stone(r, i))}${rock ? this.handles(rock) : nothing}${this.ghost ? this.shadow(this.ghost) : nothing}` : nothing}
      </svg></div>`
  }
}
export type { RockShape }
customElements.define('rock-falls', RockFalls)
