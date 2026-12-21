import { isInstrument } from './instrument-catalog'
import { appIcon } from './app-activity'
import { html, LitElement } from 'lit'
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

  protected override render() {
    const heading = this.heading
    return html`<section class="glass" role="region" aria-label=${heading}>
      <header @dblclick=${this.motion.toggle}>
        <h2>
          ${this.motion.handle(heading, html`<slot name="wordmark">${isInstrument(this.id) ? appIcon(this.id, 16) : null}${heading}</slot><small>${this.subtitle}</small>`)}
        </h2>
        ${this.motion.foldControl(heading, 'content')}
        <button class="square" aria-label="Close ${heading}" aria-description="Close the window and keep the current settings."
          @click=${() => emit(this, 'dismiss', null)}>
          ${icon('close', 17)}
        </button>
      </header>
      <div id="content" ?hidden=${this.folded}><slot></slot></div>
    </section>`
  }
}
customElements.define('studio-window', StudioWindow)
