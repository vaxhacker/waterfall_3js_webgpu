import { html, LitElement, nothing } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import type { CameraRig } from '../sim/camera'
import { fitCrop, pictureAspect } from '../sim/scene-crop'
import { icon } from './icons'
import './scene-glass'
import focus from './styles/focus.css'
import styles from './styles/tidepool-viewer.css'

type Scope = ReturnType<typeof import('./tidepool-render').microscope>
const number = (n: number) => String(n).padStart(2, '0')

export class TidepoolViewer extends LitElement {
  static override styles = [focus, styles]
  static override properties = {
    rig: { attribute: false }, watchVideo: { attribute: false },
    index: { state: true }, scene: { state: true }, unavailable: { state: true },
  }
  declare rig?: CameraRig
  declare watchVideo?: VideoFeed
  declare private index: number
  declare private scene: boolean
  declare private unavailable: boolean
  private scope: Scope | undefined
  private names: string[] = []
  private drag: { id: number; x: number; y: number } | undefined

  constructor() {
    super()
    this.index = 0
    this.scene = this.unavailable = false
  }
  override connectedCallback() {
    super.connectedCallback()
    this.requestUpdate()
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.scope?.dispose()
    this.scope = this.drag = undefined
  }
  protected override async updated() {
    const canvas = this.renderRoot.querySelector('canvas')
    if (!canvas || this.unavailable) return
    if (!this.scope) {
      const { microscope, studies } = await import('./tidepool-render')
      if (!this.isConnected || this.scope || !this.renderRoot.contains(canvas)) return
      if (!canvas.getContext('webgl2', { antialias: true, alpha: false })) {
        this.unavailable = true
        this.scene = true
        return
      }
      this.names = Object.keys(studies)
      this.scope = microscope(canvas)
      this.requestUpdate()
    }
    if (!(this.scene && this.watchVideo)) this.scope.show(this.names[this.index] ?? '')
  }
  get specimen() { return this.names[this.index] }
  watchScene() {
    if (this.watchVideo) this.scene = true
  }
  private step(by: number) {
    if (this.names.length) this.index = (this.index + by + this.names.length) % this.names.length
  }
  private readonly crop = (shape: number) =>
    fitCrop(this.rig ? pictureAspect(this.rig.camera) : 16 / 9, shape, .5, .73)

  private keys(e: KeyboardEvent) {
    if (e.altKey || e.metaKey || e.ctrlKey) return
    switch (e.key) {
      case 'ArrowLeft': this.scope?.move(-.2); break
      case 'ArrowRight': this.scope?.move(.2); break
      case 'ArrowUp': this.scope?.move(0, .14); break
      case 'ArrowDown': this.scope?.move(0, -.14); break
      case '+': case '=': this.scope?.move(0, 0, 1.2); break
      case '-': this.scope?.move(0, 0, 1 / 1.2); break
      case 'Home': this.scope?.reset(); break
      default: return
    }
    e.preventDefault()
    e.stopPropagation()
  }
  private start(e: PointerEvent) {
    if (e.button || !e.isPrimary) return
    this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
    ;(e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId)
  }
  private rotate(e: PointerEvent) {
    const d = this.drag
    if (!d || d.id !== e.pointerId) return
    this.scope?.move((e.clientX - d.x) * .009, (e.clientY - d.y) * .007)
    d.x = e.clientX
    d.y = e.clientY
  }
  private expand() {
    const figure = this.renderRoot.querySelector('figure')
    if (!figure) return
    if (figure.matches(':popover-open')) figure.hidePopover()
    else {
      figure.popover = 'auto'
      figure.showPopover()
    }
  }
  protected override render() {
    const live = this.scene && this.watchVideo
    const name = this.names[this.index]
    return html`<figure @toggle=${(e: ToggleEvent) => {
      if (e.newState === 'closed') (e.target as HTMLElement).popover = null
    }}>
      <canvas ?hidden=${!!live || this.unavailable} tabindex="0" aria-label=${`${name ?? 'Model'}. Drag or use arrow keys to rotate, plus and minus to zoom.`}
        @keydown=${this.keys} @pointerdown=${this.start} @pointermove=${this.rotate}
        @lostpointercapture=${() => { this.drag = undefined }}></canvas>
      ${live ? html`<scene-glass label="Current camera view" .cut=${this.crop} .watchVideo=${live}></scene-glass>` : nothing}
      ${this.unavailable ? html`<p role="status">Macro requires WebGL 2</p>` :
        html`<nav aria-label="View">
          <button aria-pressed=${!live} @click=${() => { this.scene = false }}>Macro</button>
          ${this.watchVideo ? html`<button aria-pressed=${!!live} @click=${() => { this.scene = true }}>Scene</button>` : nothing}
        </nav>`}
      <div class="tools">
        ${live || this.unavailable ? nothing : html`
          <button aria-label="Zoom out" @click=${() => this.scope?.move(0, 0, 1 / 1.2)}>−</button>
          <button aria-label="Reset view" @click=${() => this.scope?.reset()}>↺</button>
          <button aria-label="Zoom in" @click=${() => this.scope?.move(0, 0, 1.2)}>+</button>`}
        <button aria-label="Toggle enlarged view" @click=${this.expand}>
          <span>${icon('expand', 18)}</span><span>${icon('close', 18)}</span>
        </button>
      </div>
      ${live || !name || this.unavailable ? nothing : html`<figcaption>
        <div aria-live="polite"><small>3D model · Drag to rotate</small><strong>${name}</strong></div>
        <div class="arrows">
          <button aria-label="Previous model" @click=${() => this.step(-1)}>${icon('left')}</button>
          <span>${number(this.index + 1)} / ${number(this.names.length)}</span>
          <button aria-label="Next model" @click=${() => this.step(1)}>${icon('right')}</button>
        </div>
      </figcaption>`}
    </figure>`
  }
}
customElements.define('tidepool-viewer', TidepoolViewer)
