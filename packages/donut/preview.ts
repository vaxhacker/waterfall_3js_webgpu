import { LitElement, css, html } from 'lit'
import { DonutRenderer } from '@waterfallsim/donut/renderer'
import { sample, type Scene } from '@waterfallsim/donut/scene'
import type { UV } from '@waterfallsim/donut/math'

/** An app-owned miniature renders independently of the desktop and never
 * replaces the user's scene. Point selection is opt-in. */
export class DonutPreview extends LitElement {
  static override properties = { scene: { attribute: false }, pick: { attribute: false } }
  declare scene: Scene
  declare pick: ((point: UV) => void) | null
  private renderer: DonutRenderer | undefined
  static override styles = css`
    :host { display: block; height: 175px; position: relative; overflow: hidden; background: #081224; border-radius: 10px }
    div, canvas { position: absolute; inset: 0; width: 100%; height: 100% }
    div[interactive] { touch-action: none; cursor: crosshair }
    aside { display: none }
  `

  private locate(e: PointerEvent) {
    if (!this.pick || !this.renderer || !this.scene) return
    const el = e.currentTarget as HTMLElement
    if (e.type === 'pointerdown' && e.button === 0) el.setPointerCapture(e.pointerId)
    if (!el.hasPointerCapture(e.pointerId)) return
    const r = el.getBoundingClientRect()
    const at = sample(this.scene, () => this.renderer!.engine.pickLocal(e.clientX-r.left, e.clientY-r.top))
    if (at) this.pick(at)
  }

  protected override render() {
    return html`<div ?interactive=${!!this.pick} @pointerdown=${this.locate} @pointermove=${this.locate}></div><aside></aside>`
  }

  protected override updated() {
    if (!this.scene || !this.isConnected) return
    this.renderer ??= new DonutRenderer(this.renderRoot.querySelector('div')!, this.renderRoot.querySelector('aside')!)
    this.renderer.draw({ ...this.scene, labels: false })
  }
  override connectedCallback() { super.connectedCallback(); this.requestUpdate() }
  override disconnectedCallback() {
    this.renderer?.dispose()
    this.renderer = undefined
    super.disconnectedCallback()
  }
}

export function preview(scene: Scene, label: string, pick: ((p: UV) => void) | null = null) {
  if (!customElements.get('donut-preview')) customElements.define('donut-preview', DonutPreview)
  return html`<donut-preview aria-label=${label} role="img" .scene=${scene} .pick=${pick}></donut-preview>`
}
