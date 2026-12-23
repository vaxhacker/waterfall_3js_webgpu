import { html, LitElement, nothing } from 'lit'
import { PoolMonitor, puddleArea, wettestSpot, type PoolFeed, type PoolLayer, type PoolSpot } from '../gpu/pool-monitor'
import { PracticePool, practiceSpot } from '../gpu/practice-pool'
import type { Settings } from '../sim/settings'
import { emit } from './events'
import { foundation } from './foundation'
import { layoutKey, paintPuddle, paintSplash, sharpness, shore, splashLife, type PuddleArt, type PuddleLayout } from './puddle'
import { watchMeter } from './window-stack'
import styles from './styles/pool-basin.css'

/** A touch on the water, in metres. A size of 1 is a full splash. */
export interface PoolTap { x: number; z: number; size: number }

const trailStep = 0.8
const still = matchMedia('(prefers-reduced-motion: reduce)')

/** The pool from above as a puddle in broken asphalt, to touch. It shows the
 * scene's pool and reports taps in metres, or with `practice` it runs a
 * private pool and keeps them. Slotted parts lie on the pavement. */
export class PoolBasin extends LitElement {
  static override properties = {
    settings: { attribute: false },
    watchPool: { attribute: false },
    practice: { type: Boolean },
    layer: {},
    held: { type: Boolean },
    reserve: { type: Number },
    drawn: { state: true },
    aim: { state: true },
    touched: { state: true },
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare watchPool?: PoolFeed
  declare practice?: boolean
  declare layer: PoolLayer
  /** Stops the practice clock. */
  declare held: boolean
  /** Dry pixels to keep below the puddle for controls. */
  declare reserve: number
  declare private drawn: boolean | undefined
  declare private aim: { u: number; v: number } | undefined
  declare private touched: boolean
  private monitor?: PoolMonitor
  private pool?: PracticePool
  private visible = false
  private active?: PoolFeed
  private unsubscribe?: () => void
  private unwatch?: () => void
  private loop = 0
  private drawnAt = 0
  private layout?: PuddleLayout
  private art?: PuddleArt
  private stopPainting?: () => void
  private spot?: PoolSpot
  private looked = -Infinity
  private splashed = false
  private readonly trails = new Map<number, { x: number; z: number }>()
  private readonly resize = new ResizeObserver(() => this.fit())

  constructor() {
    super()
    this.layer = 'All'
    this.held = this.touched = false
    this.reserve = 170
  }
  override connectedCallback() {
    super.connectedCallback()
    this.unwatch = watchMeter(this, (visible) => {
      this.visible = visible
      this.connect()
    })
    document.addEventListener('visibilitychange', this.connect)
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    this.unwatch?.()
    this.visible = false
    this.connect()
    document.removeEventListener('visibilitychange', this.connect)
    this.resize.disconnect()
    this.stopPainting?.()
    delete this.layout
    this.pool?.close()
    this.monitor?.close()
    delete this.pool
    delete this.monitor
    super.disconnectedCallback()
  }
  protected override updated() {
    this.connect()
    this.fit()
    // A held pool shows an edit at once, without moving time on.
    if (this.held) this.draw(0)
  }
  private get canvas() {
    return this.renderRoot.querySelector<HTMLCanvasElement>('.live')
  }
  private pen(name: 'ground' | 'splashes' | 'over') {
    const canvas = this.renderRoot.querySelector<HTMLCanvasElement>('.' + name), { layout } = this
    if (!canvas || !layout) return
    const width = Math.round(layout.width * sharpness), height = Math.round(layout.height * sharpness)
    if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height })
    return canvas.getContext('2d') ?? undefined
  }
  private readonly connect = () => {
    const shown = this.isConnected && this.visible && !document.hidden
    const watch = shown && !this.problem ? this.watchPool : undefined
    if (watch !== this.active) {
      this.unsubscribe?.()
      delete this.unsubscribe
      delete this.active
      const canvas = this.canvas
      if (watch && canvas) {
        this.monitor ??= new PoolMonitor(canvas, (drawn) => {
          this.drawn = drawn
          this.splash()
        })
        this.active = watch
        this.fit()
      }
    }
    this.run()
  }
  /** Repaint the pavement for a new size, then ask for a picture of it. */
  private fit() {
    const { canvas, monitor } = this
    const width = this.clientWidth, height = this.clientHeight
    if (!canvas || !width || !height) return
    const narrow = width <= 560
    const layout: PuddleLayout = { width, height, narrow, top: narrow ? 62 : 69, bottom: height - this.reserve }
    if (!this.layout || layoutKey(this.layout) !== layoutKey(layout)) {
      this.layout = layout
      delete this.art
      this.stopPainting?.()
      this.stopPainting = paintPuddle(layout, (art) => {
        this.art = art
        this.pen('ground')?.drawImage(art.ground, 0, 0)
        const over = this.pen('over')
        over?.clearRect(0, 0, over.canvas.width, over.canvas.height)
        over?.drawImage(art.over, 0, 0)
        this.fit()
      })
      return
    }
    const { art } = this
    if (!monitor || !this.active || !art) return
    const practice = !!this.practice
    const same = this.unsubscribe && monitor.art === art && monitor.practice === practice && monitor.layer === this.layer
    if (same) return
    canvas.width = art.ground.width
    canvas.height = art.ground.height
    Object.assign(monitor, { art, practice, layout, layer: this.layer, area: this.area })
    this.unsubscribe?.()
    this.unsubscribe = this.active(monitor)
    this.look()
    if (practice) this.draw(0)
  }
  private get area() {
    const layout = this.layout!
    const { x, z } = this.practice ? practiceSpot : this.spot ?? { x: 0, z: 0.8 }
    return puddleArea(layout, x, z)
  }
  /** Follow the scene's water when another scene moves its banks. */
  private look() {
    const { monitor, layout } = this
    const now = performance.now()
    if (!monitor?.scene || !layout || this.practice || this.trails.size || now - this.looked < 1500) return
    this.looked = now
    this.spot = wettestSpot(layout, monitor.scene.wet, this.spot)
    monitor.area = this.area
  }
  /** The water a tap throws up, for as long as its ring is new. */
  private splash() {
    this.look()
    const { monitor, layout } = this
    const scene = this.practice ? this.pool?.sim : monitor?.scene
    if (!monitor || !layout || !scene) return
    const { left, top, width, height } = monitor.area, fresh = []
    if (this.settings.ripple && this.layer !== 'Swell' && !still.matches) for (let i = 0; i < 8; i++) {
      const [x = 0, z = 0, start = 0, size = 0] = Array.from({ length: 4 }, (_, k) => scene.rings[4 * i + k])
      const age = scene.time - start
      const spot = { x: ((x - left) / width) * layout.width, y: ((z - top) / height) * layout.height }
      if (size > 0 && age >= 0 && age < splashLife && shore(layout, spot.x, spot.y) < -8)
        fresh.push({ ...spot, age, size: Math.min(1.2, Math.sqrt(size * this.settings.ripple / 82)), crown: i % 2 > 0 })
    }
    if (!fresh.length && !this.splashed) return
    const ctx = this.pen('splashes')
    if (!ctx) return
    ctx.setTransform(sharpness, 0, 0, sharpness, 0, 0)
    ctx.clearRect(0, 0, layout.width, layout.height)
    for (const one of fresh) paintSplash(ctx, one, layout.width / 640)
    this.splashed = fresh.length > 0
  }

  // The practice pool has its own clock and stops while nobody can see it.
  private run() {
    const running = !!this.practice && !!this.active && !this.held
    if (running && !this.loop) {
      this.drawnAt = performance.now()
      this.loop = requestAnimationFrame(this.frame)
    } else if (!running && this.loop) {
      cancelAnimationFrame(this.loop)
      this.loop = 0
    }
  }
  private readonly frame = (now: number) => {
    this.loop = requestAnimationFrame(this.frame)
    if (now - this.drawnAt < 15) return
    this.draw((now - this.drawnAt) / 1000)
    this.drawnAt = now
  }
  private draw(seconds: number) {
    const monitor = this.monitor
    const { layout } = this
    if (!monitor?.device || !monitor.practice || !layout) return
    this.pool ??= new PracticePool()
    monitor.draw(monitor.device, this.pool.advance(monitor.device, this.settings, Math.max(0, seconds), layout, monitor.area), true)
  }
  /** Move a held practice pool on by a thirtieth of a second. */
  step() { this.draw(1 / 30) }
  clear() {
    this.pool?.clear()
    this.draw(0)
  }

  private get problem() {
    const s = this.settings
    if (this.practice) return ''
    if (s.hardFloor) return 'Hard floor is on, so there is no pool to touch.'
    if (s.freeze >= 100) return 'The pool is frozen.'
    return ''
  }
  private at(u: number, v: number) {
    const { left, top, width, height } = this.area
    return { x: left + u * width, z: top + v * height }
  }
  private onWater(u: number, v: number) {
    const { layout } = this
    return !!layout && shore(layout, u * layout.width, v * layout.height) < 0
  }
  private point(e: PointerEvent) {
    const box = this.canvas!.getBoundingClientRect()
    const u = (e.clientX - box.left) / box.width, v = (e.clientY - box.top) / box.height
    return this.onWater(u, v) ? this.at(u, v) : undefined
  }
  private tap(x: number, z: number, size: number) {
    this.touched = true
    if (!this.practice) return emit<PoolTap>(this, 'pool-tap', { x, z, size })
    this.pool ??= new PracticePool()
    this.pool.tap(x, z, this.settings, size)
    if (this.held) this.draw(0)
  }
  private down(e: PointerEvent) {
    const point = this.point(e)
    if (e.button || this.problem || !point) return
    this.canvas!.setPointerCapture(e.pointerId)
    this.aim = undefined
    this.trails.set(e.pointerId, point)
    this.tap(point.x, point.z, 1)
  }
  private move(e: PointerEvent) {
    const trail = this.trails.get(e.pointerId)
    if (!trail) return
    const point = this.point(e)
    if (!point || Math.hypot(point.x - trail.x, point.z - trail.z) < trailStep) return
    this.trails.set(e.pointerId, point)
    this.tap(point.x, point.z, 0.4)
  }
  private end(e: PointerEvent) { this.trails.delete(e.pointerId) }
  private key(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || this.problem) return
    const { layout } = this
    if (!layout) return
    const { u, v } = this.aim ?? { u: 0.5, v: (layout.top + layout.bottom) / 2 / layout.height }
    if (e.key === 'Enter' || e.key === ' ') {
      this.aim = { u, v }
      const { x, z } = this.at(u, v)
      if (!e.repeat) this.tap(x, z, 1)
    } else {
      const step = e.shiftKey ? 0.01 : 0.05
      const du = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
      const dv = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
      if (!du && !dv) return
      const next = { u: u + du * step, v: v + dv * step }
      this.aim = this.onWater(next.u, next.v) ? next : { u, v }
    }
    e.preventDefault()
    e.stopPropagation()
  }
  private get message() {
    if (this.problem) return this.problem
    if (!this.watchPool || this.drawn === false) return 'The pool view needs WebGPU.'
    if (!this.settings.ripple) return 'Ripple strength is 0%, so the water stays flat.'
    if (this.layer === 'Swell') return 'Swell only. Choose All waves or Rings to see your taps.'
    if (this.touched) return ''
    return `${this.practice ? 'Taps stay in this practice pool.' : 'Taps land in the live waterfall.'} Tap two spots to see the waves meet.`
  }
  protected override render() {
    const help = 'Tap to drop a ring. Drag to leave a trail. With the keyboard, aim with the arrow keys and press Enter.'
    const { message } = this
    return html`<canvas class="ground" aria-hidden="true"></canvas>
      <canvas class="live" tabindex="0" role="application" aria-label=${this.practice ? 'Practice pool' : 'The waterfall’s pool from above'}
        aria-description=${help}
        @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.end} @pointercancel=${this.end}
        @lostpointercapture=${this.end} @keydown=${this.key}></canvas>
      <canvas class="splashes" aria-hidden="true"></canvas>
      ${this.aim ? html`<i style=${`left:${this.aim.u * 100}%;top:${this.aim.v * 100}%`}></i>` : nothing}
      <slot name="mark"></slot>
      <canvas class="over" aria-hidden="true"></canvas>
      ${message ? html`<p role="status" style=${`bottom:${this.reserve + 34}px`}>${message}</p>` : nothing}
      <slot></slot>`
  }
}
customElements.define('pool-basin', PoolBasin)
