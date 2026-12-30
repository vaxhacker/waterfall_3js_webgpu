import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, type PropertyValues } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { demoDials } from '@waterfallsim/studio/scene/post-programs'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { PadControl } from '@waterfallsim/studio/ui/pad-control'
import { dragScreen, ScreenStudy } from '@waterfallsim/studio/ui/post-study'
import { watchMeter } from '@waterfallsim/studio/ui/window-stack'
import reference from './samples/demo-modes.webp'
import styles from './styles/post-display.css'

const width = 320, height = 180
let plate: ReturnType<typeof loadPlate> | undefined
async function loadPlate() {
  const image = new Image()
  image.src = reference
  await image.decode()
  const target = new OffscreenCanvas(width, height).getContext('2d')
  if (!target) throw new Error('Preview canvas is unavailable')
  // The first row is the camera without any post effect.
  target.drawImage(image, 0, 0, image.width, image.width * 9 / 16, 0, 0, width, height)
  return target.getImageData(0, 0, width, height).data
}

const demoFields = ['demo', 'demoBypass', ...demoDials] as const

export class PostDisplay extends PadControl {
  static override properties = {
    source: { attribute: false }, base: { attribute: false }, running: { type: Boolean },
    readTime: { attribute: false }, watchVideo: { attribute: false },
  }
  static override styles = [styles, ...super.styles]
  declare source: Settings
  declare base: Settings
  declare running?: boolean
  declare readTime?: () => number
  declare watchVideo?: VideoFeed
  private unwatch: (() => void) | undefined
  private release: (() => void) | undefined
  private activeFeed: VideoFeed | undefined
  private visible = false
  private study?: ScreenStudy
  private frame?: ImageData
  private pending = 0
  private dirty = false
  private loading = false

  private get stage() {
    const s = this.source
    // A route can sweep through zero. Keep its feed across such crossings.
    return !!(s && this.watchVideo && !s.demoBypass && s.demo !== 'Off' && (s.demoMix || s.routes.demoMix))
  }
  override connectedCallback() {
    super.connectedCallback()
    this.unwatch = watchMeter(this, visible => {
      if (this.visible === visible) return
      this.visible = visible
      this.sync()
    })
    document.addEventListener('visibilitychange', this.sync)
  }
  override disconnectedCallback() {
    this.unwatch?.()
    document.removeEventListener('visibilitychange', this.sync)
    this.visible = false
    this.sync()
    super.disconnectedCallback()
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    const previous = changed.get('source')
    return !previous || changed.size > (changed.has('base') ? 2 : 1)
      || previous.routes.demoMix !== this.source.routes.demoMix
      || demoFields.some(key => this.source[key] !== previous[key])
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
    if (!visible || feed) {
      if (this.pending) cancelAnimationFrame(this.pending)
      this.pending = 0
      this.dirty = false
      return
    }
    if (!this.study) {
      if (this.loading) return
      this.loading = true
      plate ??= loadPlate()
      void plate.then(source => {
        this.study = new ScreenStudy(width, height, source)
        this.sync()
      }, () => {
        // Keep the instrument usable after an interrupted asset request.
        this.loading = false
        plate = undefined
      })
    } else {
      this.dirty = true
      if (!this.pending) this.pending = requestAnimationFrame(this.draw)
    }
  }

  // A routed dial may update just before this callback on every frame.
  // Keep its place in the queue, draw the latest source once and stop
  // on the first frame without input. Cancel immediately on hide or feed.
  private readonly draw = () => {
    this.pending = 0
    if (!this.dirty) return
    this.dirty = false
    this.preview()
    this.pending = requestAnimationFrame(this.draw)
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
    if (s.demo === 'Off') s.demo = 'Tunnel'
    if (!s.demoMix) s.demoMix = .7
    this.study.demo(frame.data, s, time || 1.37)
    pen.putImageData(frame, 0, 0)
  }
  protected get padSettings() { return this.base }
  protected override get padMode() { return this.base.demo }
  protected override get fineStep() { return .2 }
  protected project(e: PointerEvent) {
    const s = this.base, time = this.readTime?.() ?? 0
    const height = (e.currentTarget as HTMLElement).getBoundingClientRect().height
    const x = e.clientX, y = e.clientY
    return (next: PointerEvent) => {
      if (!height) return
      const k = (next.shiftKey ? .1 : 1) / height
      return dragScreen(s, false, time, (next.clientX - x) * k, (next.clientY - y) * k)
    }
  }
  protected nudge(dx: number, dy: number) {
    return dragScreen(this.base, false, this.readTime?.() ?? 0, dx * .025, -dy * .025)
  }
  protected override render() {
    const name = 'Scale and phase speed'
    const action = 'Move right for a larger effect or up for a faster phase.'
    const help = action + ' Drag or use the arrow keys. Hold Shift for fine movement. Escape cancels a drag.'
    const stage = this.stage
    const example = this.source.demo === 'Off' ? 'Tunnel' : this.source.demo
    return html`<figure>
      <div class="glass" tabindex="0" role="group" aria-label=${name} aria-description=${help}
        data-tip=${help} @pointerdown=${this.start} @pointermove=${this.move} @keydown=${inputDispatcher.focused(this.key)}
        @pointerup=${this.stop} @pointercancel=${this.stop} @lostpointercapture=${this.stop}>
        <canvas class="stage" role="img" aria-label="Stage video output" width="640" height="360" ?hidden=${!stage}></canvas>
        <canvas class="sample" role="img" aria-label=${example + ' preview on Hidden Sanctuary'}
          width=${width} height=${height} ?hidden=${stage}></canvas>
      </div>
      <figcaption><strong>${stage ? (this.running ? 'Live' : 'Paused') : example + (this.source.demo === 'Off' ? ' example' : ' preview')}</strong>
        <slot></slot>
      </figcaption>
    </figure>`
  }
}
customElements.define('post-display', PostDisplay)
