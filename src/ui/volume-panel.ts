import { html, LitElement, nothing } from 'lit'
import { type Broadcast, BroadcastWatch } from './broadcast'
import './audio-fader'
import { emit } from './events'
import { foundation } from './foundation'
import styles from './styles/volume-panel.css'

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** The Mixer's master fader beside the button that opened it. The press
 * that opens the panel can slide straight on to set the level. */
export class VolumePanel extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { broadcast: { attribute: false }, value: { type: Number }, muted: { type: Boolean } }
  declare value: number
  declare muted: boolean
  declare broadcast?: Broadcast
  constructor() {
    super()
    new BroadcastWatch(this, () => this.broadcast)
  }
  protected override updated() {
    if (this.opened && this.anchor) this.place(this.anchor)
  }
  private anchor?: HTMLElement
  private listeners: AbortController | undefined
  private slide: { y: number; value: number; moved: boolean } | undefined

  private get panel() {
    return this.renderRoot.querySelector<HTMLElement>('.panel')
  }
  get opened() {
    return !!this.listeners
  }

  open(anchor: HTMLElement) {
    if (this.opened || !this.panel) return
    this.requestUpdate()
    this.anchor = anchor
    anchor.setAttribute('aria-expanded', 'true')
    this.listeners = new AbortController()
    const { signal } = this.listeners
    // A browser's own light dismissal would treat releasing the hold as a
    // click elsewhere, so this panel closes itself.
    window.addEventListener('pointerdown', this.press, { signal, capture: true })
    window.addEventListener('pointermove', this.move, { signal, capture: true })
    window.addEventListener('pointerup', this.release, { signal, capture: true })
    window.addEventListener('pointercancel', this.release, { signal, capture: true })
    window.addEventListener('keydown', this.key, { signal, capture: true })
    window.addEventListener('resize', this.close, { signal })
    window.addEventListener('blur', this.release, { signal })
    this.slide = { y: NaN, value: this.value, moved: false }
    this.panel.showPopover()
    this.place(anchor)
    this.renderRoot.querySelector('audio-fader')?.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
  }

  readonly close = () => {
    if (!this.listeners) return
    this.listeners.abort()
    this.listeners = this.slide = undefined
    const focused = !!this.shadowRoot?.activeElement
    this.panel?.hidePopover()
    this.anchor?.setAttribute('aria-expanded', 'false')
    if (focused) this.anchor?.focus({ preventScroll: true })
  }

  private place(anchor: HTMLElement) {
    const panel = this.panel
    if (!panel) return
    const button = anchor.getBoundingClientRect(), { offsetWidth: width, offsetHeight: height } = panel
    const below = button.bottom + 8
    const top = below + height <= innerHeight - 8 ? below : button.top - height - 8
    panel.style.left = `${clamp(button.left + (button.width - width) / 2, 8, Math.max(8, innerWidth - width - 8))}px`
    panel.style.top = `${clamp(top, 8, Math.max(8, innerHeight - height - 8))}px`
  }

  private press = (e: PointerEvent) => {
    this.slide = undefined
    const path = e.composedPath()
    if (!path.includes(this) && !(this.anchor && path.includes(this.anchor))) this.close()
  }
  private move = (e: PointerEvent) => {
    const slide = this.slide
    if (!slide || !(e.buttons & 1)) return
    if (Number.isNaN(slide.y)) slide.y = e.clientY
    const travel = slide.y - e.clientY
    // The press may drift a little before it is meant as a slide.
    if (!slide.moved && Math.abs(travel) < 4) return
    slide.moved = true
    const length = this.renderRoot.querySelector('audio-fader')?.shadowRoot?.querySelector('.track')?.clientHeight || 150
    const value = Math.round(clamp(slide.value + travel / length * 100, 0, 100))
    if (value !== this.value) emit(this, 'tune', { audioLevel: value })
  }
  private release = () => {
    this.slide = undefined
  }
  private key = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    e.preventDefault()
    e.stopPropagation()
    this.close()
  }

  override disconnectedCallback() {
    this.close()
    super.disconnectedCallback()
  }

  protected override render() {
    const air = this.broadcast
    const show = air && (air.active || air.previewing)
    const level = air?.streamLevel
    return html`<div class="panel" ?data-air=${show} popover="manual" role="dialog" aria-label="Volume">
      <audio-fader master mode="Dry" .value=${this.value}></audio-fader>
      <span class="state" role="status">${this.muted || air?.speakersMuted ? 'Muted' : show && level !== undefined ? 'Speakers' : 'Volume'}</span>
      ${show ? html`<div class="stream">
        <label><input type="checkbox" .checked=${level === undefined}
          @change=${(e: Event) => air.setStreamLevel((e.target as HTMLInputElement).checked ? undefined : this.muted ? 0 : this.value)}>Link stream volume</label>
        ${air.active && air.audioLevel !== undefined ? html`<meter aria-label="Outgoing audio level" min="0" max="1" .value=${air.audioLevel}></meter>` : nothing}
        ${level === undefined ? nothing : html`
          <label class="send">Stream <span>${level}%</span>
            <input type="range" aria-label="Stream volume" min="0" max="100"
              .value=${String(level)} aria-valuetext=${level + '%'}
              @input=${(e: Event) => air.setStreamLevel((e.target as HTMLInputElement).valueAsNumber)}>
          </label>
          <label><input type="checkbox" .checked=${!air.sound}
            @change=${(e: Event) => air.setSound(!(e.target as HTMLInputElement).checked)}>Mute stream</label>`}
      </div>` : nothing}
    </div>`
  }
}
customElements.define('volume-panel', VolumePanel)
