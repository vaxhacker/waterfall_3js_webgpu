import { html, LitElement, nothing } from 'lit'
import { poolArea, poolLayers, PoolMonitor, type PoolFeed, type PoolLayer } from '../gpu/pool-monitor'
import { practiceArea, PracticePool } from '../gpu/practice-pool'
import type { Settings } from '../sim/settings'
import { emit } from './events'
import { foundation } from './foundation'
import { watchMeter } from './window-stack'
import styles from './styles/pool-basin.css'

/** A touch on the water, in metres. A size of 1 is a full splash. */
export interface PoolTap { x: number; z: number; size: number }

const layerNames: Record<PoolLayer, [name: string, meaning: string]> = {
  All: ['Combined', 'Rings, swell and pool waves together, without the churn under the falls or any whirlpool.'],
  Rings: ['Rings', 'The eight newest rings. They pass through banks.'],
  Swell: ['Swell', 'Long waves that always cross the pool. Taps do not change them.'],
  Solver: ['Pool waves', 'The simulated surface. These waves bounce off solid banks.'],
}
const trailStep = 1.3

/** The pool from above, to touch. It shows the scene's pool and reports taps
 * in metres, or with `practice` it runs a private pool and keeps them. */
export class PoolBasin extends LitElement {
  static override properties = {
    settings: { attribute: false },
    watchPool: { attribute: false },
    practice: { type: Boolean },
    layer: { state: true },
    drawn: { state: true },
    aim: { state: true },
    held: { state: true },
    touched: { state: true },
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare watchPool?: PoolFeed
  declare practice?: boolean
  declare private layer: PoolLayer
  declare private drawn: boolean | undefined
  declare private aim: { u: number; v: number } | undefined
  declare private held: boolean
  declare private touched: boolean
  private monitor?: PoolMonitor
  private pool?: PracticePool
  private visible = false
  private active?: PoolFeed
  private unsubscribe?: () => void
  private unwatch?: () => void
  private loop = 0
  private drawnAt = 0
  private readonly trails = new Map<number, { x: number; z: number }>()
  private readonly resize = new ResizeObserver(() => this.fit())

  constructor() {
    super()
    this.layer = 'All'
    this.held = this.touched = false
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
    return this.renderRoot.querySelector('canvas')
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
        this.monitor ??= new PoolMonitor(canvas, (drawn) => { this.drawn = drawn })
        this.active = watch
        this.fit()
      }
    }
    this.run()
  }
  /** Match the canvas to the screen, then ask for a picture of that size. */
  private fit() {
    const { canvas, monitor } = this
    if (!canvas || !monitor || !this.active || !canvas.clientWidth) return
    const ratio = Math.min(2, window.devicePixelRatio)
    const width = Math.round(canvas.clientWidth * ratio), height = Math.round(canvas.clientHeight * ratio)
    const area = this.area(width, height), practice = !!this.practice
    if (this.unsubscribe && canvas.width === width && canvas.height === height && monitor.practice === practice &&
        monitor.layer === this.layer && monitor.area.width === area.width) return
    canvas.width = width
    canvas.height = height
    Object.assign(monitor, { area, practice, layer: this.layer })
    this.unsubscribe?.()
    this.unsubscribe = this.active(monitor)
    if (practice) this.draw(0)
  }
  private area(width: number, height: number) {
    return this.practice ? practiceArea(width, height) : poolArea(this.settings.basin, width, height)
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
    if (!monitor?.device || !monitor.practice) return
    this.pool ??= new PracticePool()
    monitor.draw(monitor.device, this.pool.advance(monitor.device, this.settings, Math.max(0, seconds), monitor.area), true)
  }
  private clear() {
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
    const { left, top, width, height } = this.area(this.canvas!.clientWidth, this.canvas!.clientHeight)
    return { x: left + u * width, z: top + v * height }
  }
  private point(e: PointerEvent) {
    const box = this.canvas!.getBoundingClientRect()
    return this.at((e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height)
  }
  private tap(x: number, z: number, size: number) {
    this.touched = true
    if (!this.practice) return emit<PoolTap>(this, 'pool-tap', { x, z, size })
    this.pool ??= new PracticePool()
    this.pool.tap(x, z, this.settings, size)
    if (this.held) this.draw(0)
  }
  private down(e: PointerEvent) {
    if (e.button || this.problem) return
    this.canvas!.setPointerCapture(e.pointerId)
    this.aim = undefined
    const { x, z } = this.point(e)
    this.trails.set(e.pointerId, { x, z })
    this.tap(x, z, 1)
  }
  private move(e: PointerEvent) {
    const trail = this.trails.get(e.pointerId)
    if (!trail) return
    const { x, z } = this.point(e)
    if (Math.hypot(x - trail.x, z - trail.z) < trailStep) return
    this.trails.set(e.pointerId, { x, z })
    this.tap(x, z, 0.4)
  }
  private end(e: PointerEvent) { this.trails.delete(e.pointerId) }
  private key(e: KeyboardEvent) {
    if (e.ctrlKey || e.metaKey || e.altKey || this.problem) return
    const { u, v } = this.aim ?? { u: 0.5, v: 0.6 }
    if (e.key === 'Enter' || e.key === ' ') {
      this.aim = { u, v }
      const { x, z } = this.at(u, v)
      if (!e.repeat) this.tap(x, z, 1)
    } else {
      const step = e.shiftKey ? 0.01 : 0.05
      const du = Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft')
      const dv = Number(e.key === 'ArrowDown') - Number(e.key === 'ArrowUp')
      if (!du && !dv) return
      const clamp = (n: number) => Math.min(0.98, Math.max(0.02, n))
      this.aim = { u: clamp(u + du * step), v: clamp(v + dv * step) }
    }
    e.preventDefault()
    e.stopPropagation()
  }
  private get message() {
    if (this.problem) return this.problem
    if (!this.watchPool || this.drawn === false) return 'The pool view needs WebGPU.'
    if (!this.settings.ripple) return 'Ripple strength is 0%, so the water stays flat.'
    if (this.layer === 'Swell') return 'Swell only. Choose Combined or Rings to see your taps.'
    if (this.touched) return ''
    return `${this.practice ? 'Taps stay in this practice pool.' : 'Taps land in the live waterfall.'} Tap two spots to see the waves meet.`
  }
  protected override render() {
    const help = 'Tap to drop a ring. Drag to leave a trail. With the keyboard, aim with the arrow keys and press Enter.'
    const { message } = this
    return html`<div class="top"><slot name="mode"></slot>
        <span class="key"><b class="crest"></b>crest<b class="trough"></b>trough</span></div>
      <div class="water">
        <canvas tabindex="0" role="application" aria-label=${this.practice ? 'Practice pool' : 'The waterfall’s pool from above'}
          aria-description=${help}
          @pointerdown=${this.down} @pointermove=${this.move} @pointerup=${this.end} @pointercancel=${this.end}
          @lostpointercapture=${this.end} @keydown=${this.key}></canvas>
        ${this.aim ? html`<i style=${`left:${this.aim.u * 100}%;top:${this.aim.v * 100}%`}></i>` : nothing}
        ${this.practice ? nothing : html`<span class="falls">▲ Falls</span>`}
        ${message ? html`<p role="status">${message}</p>` : nothing}
      </div>
      <div class="bar">
        <div role="group" aria-label="Waves to show">
          ${poolLayers.map((id) => html`<button type="button" aria-pressed=${this.layer === id}
            aria-description=${layerNames[id][1]}
            @click=${() => { this.layer = id }}>${layerNames[id][0]}</button>`)}
        </div>
        ${this.practice ? html`<div role="group" aria-label="Practice pool">
          <button type="button" aria-pressed=${this.held} @click=${() => { this.held = !this.held }}>Pause</button>
          <button type="button" ?disabled=${!this.held} @click=${() => this.draw(1 / 30)}>Step</button>
          <button type="button" @click=${this.clear}>Clear</button>
        </div><slot name="actions"></slot>` : nothing}
      </div>
      <small>${layerNames[this.layer][1]}</small>`
  }
}
customElements.define('pool-basin', PoolBasin)
