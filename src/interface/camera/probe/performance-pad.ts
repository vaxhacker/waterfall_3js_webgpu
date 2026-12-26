import { html, LitElement, nothing } from 'lit'
import { emit } from '../../controls/events'
import { foundation } from '../../controls/foundation'
import styles from './performance-pad.css'

/** A short press commits. A longer one has a bounded lifetime, including
 * lost pointer capture, keyboard blur, document hiding and DOM removal. */
export class PerformancePad extends LitElement {
  static override properties = {
    label: {},
    hint: {},
    active: { type: Boolean },
    momentary: { type: Boolean },
    held: { state: true },
    preview: { attribute: false },
    levels: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare label: string
  declare hint: string
  declare active: boolean
  declare momentary: boolean
  declare private held?: boolean
  declare preview?: () => (() => void) | undefined
  declare levels?: readonly number[]
  private timer: number | undefined
  private pointer: number | undefined
  private pressing = false
  private release: (() => void) | undefined

  private begin(pointer?: number) {
    if (this.pressing) return
    this.pressing = true
    this.pointer = pointer
    window.addEventListener('blur', this.cancel)
    document.addEventListener('visibilitychange', this.cancel)
    if (!this.preview) return
    const play = () => {
      if (!this.pressing || !this.isConnected) return
      this.held = true
      this.release = this.preview?.()
    }
    if (this.momentary) play()
    else this.timer = window.setTimeout(play, 310)
  }
  private end(apply: boolean) {
    if (!this.pressing) return
    clearTimeout(this.timer)
    this.pressing = false
    this.pointer = undefined
    window.removeEventListener('blur', this.cancel)
    document.removeEventListener('visibilitychange', this.cancel)
    const tapped = !this.held
    this.held = false
    const restore = this.release
    this.release = undefined
    restore?.()
    if (!this.momentary && tapped && apply && this.isConnected) emit(this, 'activate', null)
  }
  readonly cancel = () => this.end(false)
  override disconnectedCallback() {
    this.cancel()
    super.disconnectedCallback()
  }
  private down(e: PointerEvent) {
    if (e.button !== 0 || !e.isPrimary || this.pressing) return
    const button = e.currentTarget as HTMLElement
    button.setPointerCapture(e.pointerId)
    this.begin(e.pointerId)
  }
  private up(e: PointerEvent) {
    if (this.pointer !== e.pointerId) return
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
    this.end(e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom)
  }
  private key(e: KeyboardEvent) {
    if (!this.pressing && e.key === 'Escape') return
    if (e.key === 'Escape') this.cancel()
    else if (e.key === ' ' || e.key === 'Enter') {
      if (e.type === 'keydown' && !e.repeat) this.begin()
      else if (e.type === 'keyup' && this.pointer === undefined) this.end(true)
    } else return
    e.stopPropagation()
    e.preventDefault()
  }
  protected override render() {
    return html`<button type="button" aria-label=${this.label} aria-pressed=${this.held || this.active || false}
      class=${this.held ? 'held' : ''}
      aria-description=${this.hint + ' Hold to audition. Release to restore.' + (this.momentary ? '' : ' Tap to apply.')}
      data-tip=${this.hint}
      @pointerdown=${this.down} @pointerup=${this.up} @pointercancel=${this.cancel}
      @lostpointercapture=${this.cancel} @blur=${this.cancel} @keydown=${this.key} @keyup=${this.key}
      @contextmenu=${(e: Event) => {
        if (this.pressing) e.preventDefault()
      }}
      @click=${(e: MouseEvent) => {
        if (!this.momentary && !e.detail && !this.pressing) emit(this, 'activate', null)
      }}>
      <span>${this.label}</span>
      ${this.levels ? html`<i aria-hidden="true">${this.levels.map((n) => html`<b style=${'height:' + Math.max(5, n) + '%'}></b>`)}</i>` : nothing}
    </button>`
  }
}
customElements.define('performance-pad', PerformancePad)
