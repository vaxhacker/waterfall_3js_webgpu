import { html, LitElement, nothing } from 'lit'
import { PoolMonitor, puddleArea, wettestSpot, type PoolFeed, type PoolSpot } from '../../../renderer/water/ripples/pool-monitor'
import type { Settings } from '../../../simulation/settings/settings'
import { emit } from '../../controls/events'
import { foundation } from '../../controls/foundation'
import { layoutKey, paintPuddle, paintSplash, sharpness, shore, splashLife, type PuddleArt, type PuddleLayout } from './puddle'
import { watchMeter } from '../../windows/window-stack'
import styles from './pool-basin.css'

/** A touch on the water, in metres. */
export interface PoolTap { x: number; z: number }

const still = matchMedia('(prefers-reduced-motion: reduce)')

/** The scene's pool from above, as a puddle in broken asphalt. A tap reports
 * its place in metres. Slotted parts lie on the pavement. */
export class PoolBasin extends LitElement {
  static override properties = {
    settings: { attribute: false },
    watchPool: { attribute: false },
    preview: { type: Boolean },
    drawn: { state: true },
    aim: { state: true },
    touched: { state: true },
    layout: { state: true },
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare watchPool?: PoolFeed
  /** The picture in the Apps panel. It gets no feed, which serves one screen. */
  declare preview?: boolean
  declare private drawn: boolean | undefined
  declare private aim: { u: number; v: number } | undefined
  declare private touched: boolean
  declare private layout: PuddleLayout | undefined
  private monitor?: PoolMonitor
  private visible = false
  private active?: PoolFeed
  private unsubscribe?: () => void
  private unwatch?: () => void
  private art?: PuddleArt
  private stopPainting?: () => void
  private spot?: PoolSpot
  private looked = -Infinity
  private splashed = false
  private readonly resize = new ResizeObserver(() => this.fit())

  constructor() {
    super()
    this.touched = false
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
    this.layout = undefined
    this.monitor?.close()
    delete this.monitor
    super.disconnectedCallback()
  }
  protected override updated() {
    this.connect()
    this.fit()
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
    if (watch === this.active) return
    this.unsubscribe?.()
    delete this.unsubscribe
    delete this.active
    const { canvas } = this
    if (!watch || !canvas) return
    this.monitor ??= new PoolMonitor(canvas, (drawn) => {
      this.drawn = drawn
      this.splash()
    })
    this.active = watch
    this.fit()
  }
  /** Repaint the pavement for a new size, then ask for a picture of it. */
  private fit() {
    const { canvas, monitor } = this
    const width = this.clientWidth, height = this.clientHeight
    if (!canvas || !width || !height) return
    // A slotted panel covers the pavement from its top edge down.
    const bottom = (this.querySelector<HTMLElement>('.panel')?.offsetTop ?? height) - 10
    const narrow = width <= 560
    const layout: PuddleLayout = { width, height, narrow, top: narrow ? 58 : 66, bottom }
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
    if (!monitor || !this.active || !art || (this.unsubscribe && monitor.art === art)) return
    canvas.width = art.ground.width
    canvas.height = art.ground.height
    Object.assign(monitor, { art, layout, area: this.area })
    this.unsubscribe?.()
    this.unsubscribe = this.active(monitor)
    this.looked = -Infinity
    this.look()
  }
  private get area() {
    return puddleArea(this.layout!, this.spot?.x ?? 0, this.spot?.z ?? 0.8)
  }
  /** Follow the scene's water when another scene moves its banks. */
  private look() {
    const { monitor, layout } = this
    const now = performance.now()
    if (!monitor?.scene || !layout || now - this.looked < 1500) return
    this.looked = now
    const spot = wettestSpot(layout, monitor.scene.wet, this.spot)
    if (spot === this.spot) return
    this.spot = spot
    monitor.area = this.area
    // The picture on screen still shows the old place, and a paused scene
    // sends no other.
    monitor.scene.repaint()
  }
  /** The water a tap throws up, for as long as its ring is new. */
  private splash() {
    this.look()
    const { monitor, layout } = this, scene = monitor?.scene
    if (!layout || !scene) return
    const { left, top, width, height } = monitor.area, fresh = []
    if (this.settings.ripple && !still.matches) for (let i = 0; i < 8; i++) {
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

  private get problem() {
    const s = this.settings
    if (s.hardFloor) return 'Hard floor is on, so there is no pool.'
    if (s.freeze >= 100) return 'The pool is frozen.'
    return ''
  }
  private onWater(u: number, v: number) {
    const { layout } = this
    return !!layout && shore(layout, u * layout.width, v * layout.height) < 0
  }
  private tap(u: number, v: number) {
    if (this.problem || !this.onWater(u, v)) return
    const { left, top, width, height } = this.area, x = left + u * width, z = top + v * height
    // The scene's own rocks and banks can stand inside the puddle.
    if (this.monitor?.scene && !this.monitor.scene.wet(x, z)) return
    this.touched = true
    emit<PoolTap>(this, 'pool-tap', { x, z })
  }
  private down(e: PointerEvent) {
    if (e.button) return
    const box = this.canvas!.getBoundingClientRect()
    this.aim = undefined
    this.tap((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height)
  }
  private key(e: KeyboardEvent) {
    const { layout } = this
    if (e.ctrlKey || e.metaKey || e.altKey || this.problem || !layout) return
    const { u, v } = this.aim ?? { u: 0.5, v: (layout.top + layout.bottom) / 2 / layout.height }
    if (e.key === 'Enter' || e.key === ' ') {
      this.aim = { u, v }
      if (!e.repeat) this.tap(u, v)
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
    if (!this.preview && (!this.watchPool || this.drawn === false)) return 'The pool view needs WebGPU.'
    if (!this.settings.ripple) return 'Ripple strength is 0%, so the water stays flat.'
    return this.touched ? '' : 'Tap the water to try the rings.'
  }
  protected override render() {
    const { message, layout, aim } = this
    return html`<canvas class="ground" aria-hidden="true"></canvas>
      <canvas class="live" tabindex="0" role="application" aria-label="The waterfall’s pool from above"
        aria-description="Tap to drop a ring in the waterfall’s pool. With the keyboard, aim with the arrow keys and press Enter."
        @pointerdown=${this.down} @keydown=${this.key}></canvas>
      <canvas class="splashes" aria-hidden="true"></canvas>
      ${aim ? html`<i style=${`left:${aim.u * 100}%;top:${aim.v * 100}%`}></i>` : nothing}
      <slot name="mark"></slot>
      <canvas class="over" aria-hidden="true"></canvas>
      ${message && layout ? html`<p role="status" style=${`top:${layout.bottom - 62}px`}>${message}</p>` : nothing}
      <slot></slot>`
  }
}
customElements.define('pool-basin', PoolBasin)
