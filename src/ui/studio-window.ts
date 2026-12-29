import { definitionOf } from '@waterfallsim/studio/ui/apps'
import { isInstrument } from '@waterfallsim/studio/ui/instrument-catalog'
import { appIcon } from '@waterfallsim/studio/ui/app-activity'
import '@waterfallsim/studio/ui/suno-mark'
import { html, LitElement, nothing } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import { overtaken } from '@waterfallsim/studio/ui/jump-line'
import { RouteView } from '@waterfallsim/studio/ui/used-routes'
import routeStyles from './styles/used-routes.css'
import styles from './styles/studio-window.css'
import instruments from './styles/instrument-windows.css'

import { SteadyBar } from '@waterfallsim/studio/ui/steady-bar'
import { WindowMotion } from '@waterfallsim/studio/ui/window-motion'
import { WindowSize } from '@waterfallsim/studio/ui/window-size'

/** A nonmodal tool window. Pointer capture lets a drag cross the canvas
 * without handing the gesture to the camera or a water tool. */
export class StudioWindow extends LitElement {
  static override styles = [...foundation, WindowMotion.styles, styles, instruments, routeStyles]
  private readonly routeView = new RouteView(this)
  static override properties = {
    heading: {},
    subtitle: {},
    folded: {type:Boolean,reflect:true},
  }
  declare heading: string
  declare subtitle?: string
  declare folded: boolean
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

  // Like WindowSize, resolve from the permanent id when the frame connects.
  // Editors opened outside the main shell use the same layout.
  override connectedCallback() {
    super.connectedCallback()
    const layout = definitionOf(this.id)?.windowLayout
    if (layout) this.setAttribute('data-layout', layout)
    else this.removeAttribute('data-layout')
  }

  protected override firstUpdated() {
    // Allocate once. Closing an earlier editor must never move the rest,
    // including a window currently being dragged or folded.
    if (!this.hasAttribute('tool') || !this.parentNode) return
    const used = new Set<number>()
    for (const sibling of this.parentNode.querySelectorAll<StudioWindow>('studio-window[tool]')) {
      const slot = sibling.style.getPropertyValue('--tool-slot')
      if (slot) used.add(Number(slot))
    }
    let slot = 0
    while (used.has(slot)) slot++
    this.style.setProperty('--tool-slot', String(slot))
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
    <section class="glass" role="region" tabindex="-1" aria-label=${heading}>
      <header @dblclick=${this.motion.toggle}>
        <h2>
          ${this.motion.handle(heading, html`<slot name="wordmark">
            ${isInstrument(this.id) ? appIcon(this.id, 16) : null}
            ${this.id === 'suno' ? html`<suno-mark></suno-mark>` : html`<span class="app-name">${heading}</span>`}</slot><small>${this.subtitle}</small>`)}
        </h2>
        ${this.routeView.button(heading)}
        ${this.motion.foldControl(heading, 'content')}
        <button class="square" aria-label="Close ${heading}" aria-description="Close the window and keep the current settings."
          @click=${() => emit(this, 'dismiss', null)}>
          ${icon('close', 17)}
        </button>
      </header>
      <div id="content" ?hidden=${this.folded} @opaque-area=${this.opaqueArea}><slot></slot></div>
    </section>`
  }
}
customElements.define('studio-window', StudioWindow)
