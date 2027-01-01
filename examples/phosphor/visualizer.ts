import { css, html, LitElement, type PropertyValues } from 'lit'
import { Light } from '@phosphor/sdk/light'
import { dials, type Scene } from '@phosphor/sdk/model'
import { models, respond, silence, type Signal } from '@phosphor/sdk/music'
import { deviceProfiles } from '@waterfallsim/studio/scene/display'
import { DisplayControl } from '@waterfallsim/studio/scene/display-control'

/** The host owns playback. The element leases only a reader while it moves. */
export interface SignalReader {
  read(trace: boolean): Signal
  close(): void
}

/** A standalone light field with no transport, capture, controls or saved state. */
export class PhosphorVisualizer extends LitElement {
  static override properties = {
    scene: { attribute: false },
    openSignal: { attribute: false },
    paused: { converter: (value: string | null) => (value === null ? undefined : true) },
  }
  static override styles = css`
    :host { display: block; aspect-ratio: 16 / 9 }
    canvas { display: block; width: 100%; height: 100%; pointer-events: none }
  `
  /** Replace the scene to change the look without replacing the canvas. */
  declare scene: Scene
  /** Return a fresh reader each time. A silent field needs no factory. */
  declare openSignal?: () => SignalReader
  /** Undefined follows the system preference. False explicitly resumes motion. */
  declare paused?: boolean

  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly display = new DisplayControl(() => this.requestUpdate())
  private readonly resize = new ResizeObserver(() => this.sync())
  private light: Light | undefined
  private reader: SignalReader | undefined
  private frame = 0
  private last = 0
  private active = false

  constructor() {
    super()
    this.scene = dials.defaults
    this.display.apply(deviceProfiles.Laptop)
  }
  override connectedCallback() {
    super.connectedCallback()
    this.active = true
    this.reduced.addEventListener('change', this.sync)
    document.addEventListener('visibilitychange', this.sync)
    this.resize.observe(this)
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.close()
    super.disconnectedCallback()
  }
  /** For a host that shuts down before its DOM is removed. Reattaching starts a new session. */
  close() {
    this.active = false
    this.resize.disconnect()
    this.reduced.removeEventListener('change', this.sync)
    document.removeEventListener('visibilitychange', this.sync)
    this.suspend()
    this.light = undefined
  }
  protected override render() {
    return html`<canvas part="canvas" inert aria-hidden="true"></canvas>`
  }
  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('openSignal')) this.suspend()
    this.sync()
  }
  private suspend() {
    cancelAnimationFrame(this.frame)
    this.frame = this.last = 0
    this.reader?.close()
    this.reader = undefined
    this.display.suspend()
  }
  private get visible() {
    return this.active && !document.hidden && this.clientWidth > 0 && this.clientHeight > 0
  }
  private readonly sync = () => {
    if (!this.visible) return this.suspend()
    if (this.paused ?? this.reduced.matches) this.suspend()
    if (!this.frame) this.frame = requestAnimationFrame(this.draw)
  }
  private readonly draw = (now: number) => {
    this.frame = 0
    if (!this.visible) return this.suspend()
    const hold = this.paused ?? this.reduced.matches
    if (!hold && !this.display.allow(now)) {
      this.frame = requestAnimationFrame(this.draw)
      return
    }
    try {
      const start = performance.now()
      const canvas = this.renderRoot.querySelector('canvas')!
      this.light ??= new Light(canvas, this.display)
      const scene = this.scene
      const model = models[scene.model]!
      if (hold) {
        this.suspend()
        this.light.rest()
      } else this.reader ??= this.openSignal?.()
      const signal = this.reader?.read(model.moves.some(move => move[1] === 'trace')) ?? silence()
      const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0
      this.light.draw(scene, respond(model, signal, scene.strength), dt, hold, undefined, signal.trace)
      if (!hold) {
        this.last = now
        this.display.submit(now, start, canvas)
        this.frame = requestAnimationFrame(this.draw)
      }
    } catch (detail) {
      this.close()
      this.dispatchEvent(new CustomEvent('phosphor-error', { detail, bubbles: true, composed: true }))
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'phosphor-visualizer': PhosphorVisualizer
  }
}
customElements.define('phosphor-visualizer', PhosphorVisualizer)
