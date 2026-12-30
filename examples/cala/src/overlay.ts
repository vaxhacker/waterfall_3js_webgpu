import { LitElement, css, html, type PropertyValues } from 'lit'
import { CurrentPainter, targetMark } from '@calastudio/sdk/current'
import type { FrameTime } from '@calastudio/sdk/clock'
import type { StudioState } from '@calastudio/sdk/state'

/** A transparent overlay for a live 12 × 8 wall. */
export class CalaCurrent extends LitElement {
  static override properties = { state: { attribute: false }, hiddenFlow: { type: Boolean } }
  static override styles = css`:host{display:block;pointer-events:none;position:absolute;inset:0}
    canvas{display:block;width:100%;height:100%;pointer-events:none}`
  declare state: StudioState
  declare hiddenFlow: boolean
  private readonly stream = new CurrentPainter()
  private readonly observer = new ResizeObserver(() => this.paint())
  private untick: (() => void) | undefined
  private unwatch: (() => void) | undefined
  private active = false
  private last: StudioState['design'] | undefined
  private goal: StudioState['goal']
  protected override render() {
    return html`<canvas></canvas>`
  }
  override connectedCallback() {
    super.connectedCallback()
    this.observer.observe(this)
    this.bind()
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.observer.disconnect()
    this.untick?.()
    this.unwatch?.()
  }
  protected override updated(changes: PropertyValues) {
    if (changes.has('state')) this.bind()
    this.paint()
  }
  private bind() {
    this.untick?.()
    this.unwatch?.()
    if (!this.state || !this.isConnected) return
    this.untick = this.state.clock.subscribe(this.draw)
    this.unwatch = this.state.subscribe(() => {
      if (this.last !== this.state.design || this.goal !== this.state.goal) this.paint()
    })
  }
  private draw = (time: FrameTime) => {
    if (!this.active || !this.isConnected) return
    const canvas = this.renderRoot.querySelector('canvas')!
    const c = canvas.getContext('2d')!
    c.clearRect(0, 0, canvas.width, canvas.height)
    this.stream.draw(c, this.state.design, time)
    if (this.goal?.inlet === this.state.design.inlet)
      targetMark(c, this.goal.outlet, !!this.state.challenge?.solved)
  }
  private paint() {
    const canvas = this.renderRoot?.querySelector('canvas')
    if (!canvas || !this.state) return
    this.last = this.state.design
    this.goal = this.state.goal
    this.active = !this.hiddenFlow && !!this.clientWidth
    if (!this.active) {
      canvas.getContext('2d')?.clearRect(0, 0, canvas.width, canvas.height)
      return
    }
    const w = Math.round(this.clientWidth * Math.min(1.6, devicePixelRatio))
    if (w !== canvas.width) {
      canvas.width = w
      canvas.height = Math.round((w * 2) / 3)
    }
    this.draw(this.state.clock.time)
  }
}
export function installCurrent() {
  if (!customElements.get('cala-current')) customElements.define('cala-current', CalaCurrent)
}
