import '@waterfallsim/studio/ui/suno-mark'
import { html, LitElement, nothing, type TemplateResult } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import { overtaken } from '@waterfallsim/studio/ui/jump-line'
import { RouteView } from '@waterfallsim/studio/ui/used-routes'
import routeStyles from './styles/used-routes.css'
import styles from './styles/studio-window.css'

import { SteadyBar } from '@waterfallsim/studio/ui/steady-bar'
import { WindowMotion } from '@waterfallsim/studio/ui/window-motion'
import { WindowSize } from '@waterfallsim/studio/ui/window-size'

/** A nonmodal tool window. Pointer capture lets a drag cross the canvas
 * without handing the gesture to the camera or a water tool. */
export class DesktopWindow extends LitElement {
  static override styles = [...foundation, WindowMotion.styles, styles, routeStyles]
  private readonly routeView = new RouteView(this)
  static override properties = {
    heading: {},
    subtitle: {},
    folded: {type:Boolean,reflect:true},
  }
  declare heading: string
  declare subtitle?: string
  declare folded: boolean
  floatingPosition() {
    return this.motion.position()
  }
  restorePosition(x: number, y: number) {
    this.motion.restorePosition(x, y)
  }

  private readonly motion = new WindowMotion(this)

  constructor() {
    super()
    new SteadyBar(this)
    new WindowSize(this)
    // H can hide the window in the middle of a drag. Its pads have no size
    // then, so the hand moves nothing until the window is back.
    this.addEventListener('pointermove', (event) => {
      if (this.hidden) event.stopImmediatePropagation()
    }, { capture: true })
  }

  protected headingIcon(): TemplateResult | null { return null }
  protected headingActions(): TemplateResult | null {
    return this.hasAttribute('data-titled') ? html`<slot name="titlebar"></slot>` : null
  }

  async expand(current?: () => boolean) {
    this.folded = false
    await this.updateComplete
    if (this.isConnected && !this.hidden && (current?.() ?? true) && !overtaken(this)) this.focusHandle()
  }

  /** Leave another window in view. */
  beside(other: Element) {
    this.motion.beside(other.getBoundingClientRect())
  }

  focusHandle() {
    this.motion.focus()
  }

  // Only the tall mixer has a fixed console. When the window itself
  // scrolls, keep the single sheet over the entire frame.
  private opaqueArea(event: CustomEvent<DOMRect>) {
    const bands = this.renderRoot.querySelector<HTMLElement>('.bands')
    if (!bands) return
    const area = event.detail
    const frame = this.getBoundingClientRect()
    const content = event.currentTarget as HTMLElement
    // The compact bank has no tone or send rows. Its centre is still
    // opaque after the maximum two 1.75 × 44px filter margins.
    bands.hidden = area.width < 500 || area.height < 176 || content.scrollHeight > content.clientHeight ||
      area.top < frame.top || area.bottom > frame.bottom
    if (bands.hidden) return
    bands.style.setProperty('--before', Math.ceil(area.top - frame.top) + 'px')
    bands.style.setProperty('--after', Math.ceil(frame.bottom - area.bottom) + 'px')
    bands.style.setProperty('--side', Math.ceil(Math.max(area.left - frame.left, frame.right - area.right)) + 'px')
  }

  protected override render() {
    // Clicking text or empty space should keep navigation keys in this
    // window. A negative tab index adds no stop to the keyboard order.
    const heading = this.heading
    return html`<div class="edge" aria-hidden="true" hidden></div>
    ${this.id === 'mixer' ? html`<div class="bands" aria-hidden="true" hidden><i></i><i></i><i></i><i></i></div>` : nothing}
    <section part="frame" class="glass" role="region" tabindex="-1" aria-label=${heading}>
      <header part="titlebar" @dblclick=${this.motion.toggle}>
        <h2 part="caption">
          ${this.motion.handle(heading, html`<slot name="wordmark">
            ${this.headingIcon()}
            ${this.id === 'suno' ? html`<suno-mark></suno-mark>` : html`<span class="app-name">${heading}</span>`}</slot><small part="subtitle">${this.subtitle}</small>`)}
        </h2>
        ${this.headingActions()}
        ${this.routeView.button(heading)}
        ${this.motion.foldControl(heading, 'content')}
        <button class="square" part="window-button close" aria-label="Close ${heading}" aria-description="Close the window and keep the current settings."
          @click=${() => emit(this, 'dismiss', null)}>
          ${icon('close', 17)}
        </button>
      </header>
      <div part="content" id="content" ?hidden=${this.folded} @opaque-area=${this.opaqueArea}><slot></slot></div>
    </section>`
  }
}
customElements.define('desktop-window', DesktopWindow)
