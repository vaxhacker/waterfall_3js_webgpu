import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing, type PropertyDeclarations } from 'lit'
import type { ShroomOrbit, ShroomShot } from '@waterfallsim/studio/graphics/shroom-monitor'
import { icon } from '@waterfallsim/studio/ui/icons'
import { SceneGlass } from '@waterfallsim/studio/ui/scene-glass'
import styles from './styles/shroom-glass.css'

const start: ShroomOrbit = { yaw: 0, pitch: .12, zoom: 1 }
const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value))

/** A few mushrooms on their own, as the settings grow them. `dark` turns the
 * daylight off, so their own glow is what shows. The scene keeps its light. */
export class ShroomGlass extends SceneGlass {
  static override styles = [SceneGlass.styles, styles]
  static override properties: PropertyDeclarations = {
    dark: { type: Boolean }, inspect: { type: Boolean }, orbit: { state: true },
  }
  declare dark: boolean
  declare inspect: boolean
  declare private orbit: ShroomOrbit
  private drag: { id: number; x: number; y: number; from: ShroomOrbit } | undefined

  constructor() {
    super()
    this.dark = this.inspect = false
    this.orbit = start
  }

  protected override look(): ShroomShot {
    return {
      shrooms: 'example',
      size: () => ({ ...this.size, density: Math.min(2, devicePixelRatio) }),
      dark: () => this.dark,
      inspect: () => this.inspect ? this.orbit : undefined,
      failed: () => { this.failed = true },
    }
  }
  protected override updated(changed: Map<PropertyKey, unknown>) {
    super.updated(changed)
    if (!this.inspect) this.drag = undefined
    else if (changed.has('inspect')) this.renderRoot.querySelector<HTMLElement>('.orbit')?.focus({ preventScroll: true })
    if (changed.has('dark') || changed.has('inspect') || changed.has('orbit')) this.again()
  }

  private turn(from: ShroomOrbit, dx: number, dy: number) {
    this.orbit = { ...from, yaw: from.yaw + dx, pitch: clamp(from.pitch + dy, -1.32, 1.32) }
  }

  private zoom(by: number) {
    this.orbit = { ...this.orbit, zoom: clamp(this.orbit.zoom + by, .75, 2.75) }
  }

  private grab(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return
    const pane = event.currentTarget as HTMLElement
    pane.setPointerCapture(event.pointerId)
    pane.focus({ preventScroll: true })
    this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, from: this.orbit }
  }

  private move(event: PointerEvent) {
    if (event.pointerId !== this.drag?.id) return
    const { x, y, from } = this.drag
    const scale = Math.PI / Math.max(1, (event.currentTarget as HTMLElement).clientHeight)
    this.turn(from, (x - event.clientX) * scale, (event.clientY - y) * scale)
  }

  private keys(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const step = event.shiftKey ? .035 : .16
    switch (event.key) {
      case 'ArrowLeft': this.turn(this.orbit, -step, 0); break
      case 'ArrowRight': this.turn(this.orbit, step, 0); break
      case 'ArrowUp': this.turn(this.orbit, 0, step); break
      case 'ArrowDown': this.turn(this.orbit, 0, -step); break
      case '+': case '=': this.zoom(.25); break
      case '-': this.zoom(-.25); break
      case 'Home': this.orbit = start; break
      default: return
    }
    event.stopPropagation()
    event.preventDefault()
  }

  protected override render() {
    // Keep the same canvas attached to the feed when entering Inspect.
    return html`${super.render()}${this.inspect && this.watchVideo && !this.failed ? this.controls() : nothing}`
  }

  private controls() {
    return html`<div class="orbit" role="group" tabindex="0" aria-label="Rotate mushroom"
        aria-description="Drag or use arrow keys to orbit. Plus and minus zoom, Home resets the view, Escape returns to the grove."
        @keydown=${inputDispatcher.focused(this.keys)} @pointerdown=${this.grab} @pointermove=${this.move}
        @lostpointercapture=${() => { this.drag = undefined }}></div>
      <div class="lens" role="group" aria-label="Inspect mushroom">
        <button type="button" aria-label="Zoom out" ?disabled=${this.orbit.zoom <= .75}
          @click=${() => this.zoom(-.25)}>${icon('minus', 16)}</button>
        <button type="button" aria-label="Reset view" title="Reset view" @click=${() => { this.orbit = start }}>
          ${this.orbit.zoom}×</button>
        <button type="button" aria-label="Zoom in" ?disabled=${this.orbit.zoom >= 2.75}
          @click=${() => this.zoom(.25)}>${icon('plus', 16)}</button>
      </div>`
  }
}
customElements.define('shroom-glass', ShroomGlass)
