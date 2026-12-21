import { html, LitElement, type PropertyValues } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import { demoDials, orbitDials } from '../sim/post-programs'
import { draftFrame, type Settings } from '../sim/settings'
import { emit } from './events'
import { dragScreen, ScreenStudy } from './post-study'
import { watchMeter } from './window-stack'
import reference from './samples/demo-modes.webp'
import styles from './styles/post-display.css'

const width = 320, height = 180
const fastWidth = 96, fastHeight = 54
let plate: ReturnType<typeof loadPlate> | undefined
async function loadPlate() {
  const image = new Image()
  image.src = reference
  await image.decode()
  const target = new OffscreenCanvas(width, height).getContext('2d')
  if (!target) throw new Error('Preview canvas is unavailable')
  // The first row is the camera without any post effect.
  target.drawImage(image, 0, 0, image.width, image.width * 9 / 16, 0, 0, width, height)
  const full = target.getImageData(0, 0, width, height).data
  target.drawImage(image, 0, 0, image.width, image.width * 9 / 16, 0, 0, fastWidth, fastHeight)
  return { full, fast: target.getImageData(0, 0, fastWidth, fastHeight).data }
}

const demoFields = ['demo', 'demoBypass', ...demoDials] as const
const orbitFields = ['juliaBypass', 'detailDrift', 'detailLayers', ...orbitDials] as const

export class PostDisplay extends LitElement {
  static override properties = {
    source: { attribute: false }, base: { attribute: false }, running: { type: Boolean },
    orbit: { type: Boolean }, readTime: { attribute: false }, watchVideo: { attribute: false },
  }
  static override styles = [styles]
  declare source: Settings
  declare base: Settings
  declare orbit?: boolean
  declare running?: boolean
  declare readTime?: () => number
  declare watchVideo?: VideoFeed
  private unwatch: (() => void) | undefined
  private release: (() => void) | undefined
  private activeFeed: VideoFeed | undefined
  private visible = false
  private study?: ScreenStudy
  private frame?: ImageData
  private rough?: ScreenStudy
  private small?: ImageData
  private pending = 0
  private loading = false
  private anchor: { id: number, x: number, y: number, size: number, time: number, s: Settings } | undefined

  private get stage() {
    const s = this.source
    // A route can sweep through zero. Keep its feed across such crossings.
    return !!(s && this.watchVideo && (this.orbit
      ? !s.juliaBypass && (s.julia || s.routes.julia)
      : !s.demoBypass && s.demo !== 'Off' && (s.demoMix || s.routes.demoMix)))
  }
  override connectedCallback() {
    super.connectedCallback()
    this.unwatch = watchMeter(this, visible => {
      this.visible = visible
      this.sync()
    })
    document.addEventListener('visibilitychange', this.sync)
  }
  override disconnectedCallback() {
    this.unwatch?.()
    document.removeEventListener('visibilitychange', this.sync)
    this.visible = false
    this.anchor = undefined
    this.sync()
    super.disconnectedCallback()
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    const previous = changed.get('source')
    const fields = this.orbit ? orbitFields : demoFields
    const mix = this.orbit ? 'julia' : 'demoMix'
    return !previous || changed.size > (changed.has('base') ? 2 : 1)
      || previous.routes[mix] !== this.source.routes[mix]
      || fields.some(key => this.source[key] !== previous[key])
  }
  protected override updated() { this.sync() }

  private readonly sync = () => {
    const visible = this.isConnected && this.hasUpdated && this.visible && !document.hidden
    const feed = visible && this.stage ? this.watchVideo : undefined
    if (this.activeFeed !== feed) {
      this.release?.()
      this.activeFeed = feed
      const stage = this.renderRoot.querySelector<HTMLCanvasElement>('canvas.stage')
      this.release = stage && feed ? feed(stage) : undefined
    }
    if (this.pending) cancelAnimationFrame(this.pending)
    this.pending = 0
    if (!visible || feed) return
    if (!this.study) {
      if (this.loading) return
      this.loading = true
      plate ??= loadPlate()
      void plate.then(source => {
        this.study = new ScreenStudy(width, height, source.full)
        if (this.orbit) this.rough = new ScreenStudy(fastWidth, fastHeight, source.fast)
        this.sync()
      }, () => {
        // Keep the instrument usable after an interrupted asset request.
        this.loading = false
        plate = undefined
      })
    } else {
      this.pending = requestAnimationFrame(() => {
        this.pending = 0
        this.preview()
      })
    }
  }

  // Coalesce dial input. There is no idle preview clock, second renderer
  // or readback from the user's live stage.
  private preview() {
    const pen = this.renderRoot.querySelector<HTMLCanvasElement>('canvas.sample')?.getContext('2d')
    if (!pen || !this.study) return
    this.frame ??= pen.createImageData(width, height)
    const frame = this.frame
    const s = draftFrame(this.source)
    const time = this.readTime?.() ?? 0
    if (this.orbit && this.rough) {
      if (!s.julia) s.julia = .52
      // Show the current drag immediately. Refine just this still in small
      // slices. New input or a live feed cancels any unfinished refinement.
      this.small ??= pen.createImageData(fastWidth, fastHeight)
      const small = this.small
      const draw = this.rough.orbitRows(small.data, s, time)
      while (!draw.next().done) { /* complete the small image */ }
      if (pen.canvas.width !== fastWidth) {
        pen.canvas.width = fastWidth
        pen.canvas.height = fastHeight
      }
      pen.putImageData(small, 0, 0)
      const rows = this.study.orbitRows(frame.data, s, time)
      const refine = () => {
        const until = performance.now() + 3
        do {
          if (rows.next().done) {
            pen.canvas.width = width
            pen.canvas.height = height
            pen.putImageData(frame, 0, 0)
            this.pending = 0
            return
          }
        } while (performance.now() < until)
        this.pending = requestAnimationFrame(refine)
      }
      this.pending = requestAnimationFrame(refine)
      return
    } else {
      if (s.demo === 'Off') s.demo = 'Tunnel'
      if (!s.demoMix) s.demoMix = .7
      this.study.demo(frame.data, s, time || 1.37)
    }
    pen.putImageData(frame, 0, 0)
  }
  private begin(e: PointerEvent) {
    if (!e.isPrimary || e.button) return
    const target = e.currentTarget as HTMLElement
    target.setPointerCapture(e.pointerId)
    this.anchor = {
      id: e.pointerId, x: e.clientX, y: e.clientY, s: this.base,
      time: this.readTime?.() ?? 0, size: target.getBoundingClientRect().height,
    }
  }
  private move(e: PointerEvent) {
    const a = this.anchor
    if (!a || e.pointerId !== a.id || !a.size) return
    const k = (e.shiftKey ? .1 : 1) / a.size
    const patch = dragScreen(a.s, !!this.orbit, a.time, (e.clientX - a.x) * k, (e.clientY - a.y) * k)
    if (Object.keys(patch).some(key => patch[key as keyof Settings] !== this.base[key as keyof Settings])) emit(this, 'tune', patch)
  }
  private nudge(e: KeyboardEvent) {
    const x = +(e.key === 'ArrowRight') - +(e.key === 'ArrowLeft')
    const y = +(e.key === 'ArrowDown') - +(e.key === 'ArrowUp')
    if (!(x || y)) return
    e.preventDefault()
    e.stopPropagation()
    const k = e.shiftKey ? .005 : .025
    emit(this, 'tune', dragScreen(this.base, !!this.orbit, this.readTime?.() ?? 0, x * k, y * k))
  }
  protected override render() {
    const name = this.orbit ? 'Orbit centre' : 'Scale and phase speed'
    const action = this.orbit ? 'Pan the complex plane.' : 'Move right for a larger effect or up for a faster phase.'
    const help = action + ' Drag or use the arrow keys. Hold Shift for fine movement.'
    const stage = this.stage
    const example = this.orbit ? 'Orbit' : this.source.demo === 'Off' ? 'Tunnel' : this.source.demo
    return html`<figure>
      <div class="glass" tabindex="0" role="group" aria-label=${name} aria-description=${help}
        data-tip=${help} @pointerdown=${this.begin} @pointermove=${this.move} @keydown=${this.nudge}
        @lostpointercapture=${() => { this.anchor = undefined }}>
        <canvas class="stage" role="img" aria-label="Stage video output" width="640" height="360" ?hidden=${!stage}></canvas>
        <canvas class="sample" role="img" aria-label=${example + ' preview on Hidden Sanctuary'}
          width=${width} height=${height} ?hidden=${stage}></canvas>
      </div>
      <figcaption><strong>${stage ? (this.running ? 'Live' : 'Paused') : example + ' preview'}</strong>
        <slot></slot>
      </figcaption>
    </figure>`
  }
}
customElements.define('post-display', PostDisplay)
