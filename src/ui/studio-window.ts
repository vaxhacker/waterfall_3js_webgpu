import { isInstrument } from './instrument-catalog'
import { appIcon } from './app-activity'
import './suno-mark'
import { html, LitElement, nothing } from 'lit'
import { emit } from './fields'
import { foundation } from './foundation'
import { icon } from './icons'
import styles from './styles/studio-window.css'

import { watchStack } from './window-stack'
import { WindowMotion } from './window-motion'

/** A nonmodal tool window. Pointer capture lets a drag cross the canvas
 * without handing the gesture to the camera or a water tool. */
export class StudioWindow extends LitElement {
  static override styles = [...foundation, WindowMotion.styles, styles]
  static override properties = {
    heading: {},
    subtitle: {},
    folded: {type:Boolean,reflect:true},
  }
  declare heading: string
  declare subtitle?: string
  declare folded: boolean
  private readonly motion = new WindowMotion(this)

  private leaveStack: (() => void) | undefined
  override connectedCallback() {
    super.connectedCallback()
    this.leaveStack = watchStack(this)
  }
  override disconnectedCallback() {
    this.leaveStack?.()
    this.leaveStack = undefined
    super.disconnectedCallback()
  }

  async expand() {
    this.folded = false
    await this.updateComplete
    this.focusHandle()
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
    const heading = this.heading
    return html`<div class="edge" aria-hidden="true" hidden></div>
    ${this.id === 'mixer' ? html`<div class="bands" aria-hidden="true" hidden><i></i><i></i><i></i><i></i></div>` : nothing}
    <section class="glass" role="region" aria-label=${heading}>
      <header @dblclick=${this.motion.toggle}>
        <h2>
          ${this.motion.handle(heading, html`<slot name="wordmark">${this.id === 'suno'
            ? html`<suno-mark></suno-mark>`
            : html`${isInstrument(this.id) ? appIcon(this.id, 16) : null}${heading}`}</slot><small>${this.subtitle}</small>`)}
        </h2>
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
