import { html, LitElement } from 'lit'
import { emit } from './fields'
import { foundation } from './foundation'
import { icon } from './icons'
import styles from './styles/studio-window.css'

interface Grab {
  pointer: number
  x: number
  y: number
}

/** A nonmodal tool window. Pointer capture lets a drag cross the canvas
 * without handing the gesture to the camera or a water tool. */
export class StudioWindow extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    heading: {},
    subtitle: {},
    folded: { state: true },
  }
  declare heading: string
  declare subtitle?: string
  declare private folded: boolean
  private grab: Grab | undefined
  private readonly observer = new ResizeObserver(() => this.fit())

  override connectedCallback() {
    super.connectedCallback()
    window.addEventListener('resize', this.fit)
    this.observer.observe(this)
  }
  override disconnectedCallback() {
    window.removeEventListener('resize', this.fit)
    this.observer.disconnect()
    this.grab = undefined
    super.disconnectedCallback()
  }

  async expand() {
    this.folded = false
    await this.updateComplete
    this.focusHandle()
  }

  focusHandle() {
    this.renderRoot.querySelector<HTMLElement>('.handle')?.focus({ preventScroll: true })
  }

  private place(x: number, y: number) {
    const space = 8
    this.style.left = Math.max(space, Math.min(x, innerWidth - this.offsetWidth - space)) + 'px'
    this.style.top = Math.max(space, Math.min(y, innerHeight - this.offsetHeight - space)) + 'px'
  }

  private readonly fit = () => {
    if (!this.offsetWidth || !this.offsetHeight) return
    const automatic = !this.style.left
    this.place(this.offsetLeft, this.offsetTop)
    // Keep the original CSS anchor responsive until the user moves this window.
    if (automatic) this.style.removeProperty('left')
  }
  private begin(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return
    const element = event.currentTarget as HTMLElement
    element.setPointerCapture(event.pointerId)
    this.grab = {
      pointer: event.pointerId,
      x: event.clientX - this.offsetLeft,
      y: event.clientY - this.offsetTop,
    }
  }
  private move(event: PointerEvent) {
    if (this.grab?.pointer !== event.pointerId) return
    this.place(event.clientX - this.grab.x, event.clientY - this.grab.y)
  }
  private keys(event: KeyboardEvent) {
    const steps: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }
    const step = steps[event.key]
    if (!step) return
    event.preventDefault()
    event.stopPropagation()
    const px = event.shiftKey ? 48 : 8
    this.place(this.offsetLeft + step[0] * px, this.offsetTop + step[1] * px)
  }

  protected override render() {
    const heading = this.heading
    return html`<section class="glass" role="region" aria-label=${heading}>
      <header>
        <h2>
          <span class="handle" role="group" aria-label=${'Move ' + heading}
            tabindex="0" aria-description="Drag or use arrow keys to move the window. Hold Shift for larger steps."
            @pointerdown=${this.begin} @pointermove=${this.move}
            @lostpointercapture=${() => {
              this.grab = undefined
            }}
            @keydown=${this.keys}>
              <span class="grip" aria-hidden="true"></span>${heading}
              <small>${this.subtitle}</small>
          </span>
        </h2>
        <button class="square" aria-label=${(this.folded ? 'Expand ' : 'Fold ') + heading}
          aria-expanded=${!this.folded} aria-controls="content"
          aria-description=${this.folded ? 'Show the controls again.' : 'Hide the controls and keep the title bar in place.'}
          @click=${() => {
            this.folded = !this.folded
          }}>
          ${icon(this.folded ? 'down' : 'minus', 17)}
        </button>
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
