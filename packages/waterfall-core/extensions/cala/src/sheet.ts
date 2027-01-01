import { LitElement, css, html, type PropertyValues } from 'lit'
import { dimensions, type Shape } from '@calastudio/sdk/art'
import { sameColors, type Design } from '@calastudio/sdk/document'
import { SheetImage, type Finish, type Lift } from '@calastudio/sdk/paint'

/** A resize-aware, motion-aware design renderer. Its parent owns focus and selection. */
export class CalaSheet extends LitElement {
  static override properties = {
    design: { attribute: false },
    shape: {},
    finish: {},
    still: { type: Boolean },
  }
  static override styles = css`:host,canvas{display:block;width:100%;height:100%}canvas{pointer-events:none}`
  declare design: Design
  declare shape?: Shape
  declare finish?: Finish
  declare still?: boolean
  private readonly painter = new SheetImage()
  private readonly observer = new ResizeObserver(() => this.draw())
  private frame: number | undefined
  protected override render() {
    return html`<canvas aria-hidden="true"></canvas>`
  }
  override connectedCallback() {
    super.connectedCallback()
    this.observer.observe(this)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.observer.disconnect()
    this.stop()
    this.painter.clear()
  }
  private stop() {
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
  }
  private draw(lift?: Lift) {
    const canvas = this.renderRoot?.querySelector('canvas')
    if (!canvas || !this.design || !this.clientWidth || !this.isConnected) return
    const [w, h] = dimensions(this.shape)
    const p = Math.min(
      this.shape === 'wall' ? 152 : 320,
      Math.max(32, Math.ceil((this.clientWidth * Math.min(2.25, window.devicePixelRatio * 1.2)) / w)),
    )
    if (canvas.width !== p * w || canvas.height !== p * h) {
      canvas.width = p * w
      canvas.height = p * h
    }
    const ctx = canvas.getContext('2d')
    if (ctx) this.painter.draw(ctx, this.design, p, this.shape, this.finish, lift)
  }
  protected override updated(changes: PropertyValues) {
    const old = changes.get('design') as Design | undefined
    const next = this.design
    if (
      old &&
      next &&
      !changes.has('shape') &&
      !changes.has('finish') &&
      old.motif === next.motif &&
      old.colors === next.colors &&
      old.turns === next.turns &&
      old.strokes === next.strokes &&
      old.grout === next.grout
    )
      return
    this.stop()
    if (
      old &&
      next &&
      !this.still &&
      old.turns !== next.turns &&
      old.motif === next.motif &&
      sameColors(old.colors, next.colors) &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      const changed = next.turns.flatMap((a, i) => (a === old.turns[i] ? [] : [i]))
      if (changed.length === 1 && this.clientWidth) {
        const cell = changed[0]!
        const steps = (old.turns[cell]! - next.turns[cell]! + 4) % 4
        const backwards = steps === 3 ? -1 : steps
        const start = performance.now()
        const run = () => {
          const progress = Math.min(1, (performance.now() - start) / 164)
          if (progress >= 1) {
            this.draw()
            this.frame = undefined
            return
          }
          this.draw({ cell, angle: backwards * (1 - progress) ** 2, height: Math.sin(progress * Math.PI) })
          this.frame = requestAnimationFrame(run)
        }
        run()
        return
      }
    }
    this.draw()
  }
}
export function installSheet() {
  if (!customElements.get('cala-sheet')) customElements.define('cala-sheet', CalaSheet)
}
