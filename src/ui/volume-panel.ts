import type { SpeakerJog } from '../sim/speaker-jog'
import './tape-jog'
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
  static override properties = { jog: { attribute: false }, paused: { type: Boolean }, broadcast: { attribute: false }, value: { type: Number }, muted: { type: Boolean } }
  declare jog?: SpeakerJog
  declare paused: boolean
  declare value: number
  declare muted: boolean
  declare broadcast?: Broadcast
  constructor() {
    super()
    new BroadcastWatch(this, () => this.opened ? this.broadcast : undefined)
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
    this.requestUpdate()
  }

  private place(anchor: HTMLElement) {
    const panel = this.panel
    if (!panel) return
    const button = anchor.getBoundingClientRect(), { offsetWidth: width, offsetHeight: height } = panel
    const below = button.bottom + 8
    const top = below + height <= innerHeight - 8 ? below : button.top - height - 8
    const fader = panel.querySelector<HTMLElement>('audio-fader')
    if (!fader) return
    panel.style.left = `${clamp(button.left + button.width / 2 - (fader.offsetLeft + fader.offsetWidth / 2), 8, Math.max(8, innerWidth - width - 8))}px`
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
    // The percentage editor handles Escape itself. Closing the panel first
    // would blur its input and commit a value the listener meant to cancel.
    const [target] = e.composedPath()
    if (target instanceof HTMLInputElement && target.type === 'text') return
    e.preventDefault()
    e.stopPropagation()
    this.close()
  }

  override disconnectedCallback() {
    this.close()
    super.disconnectedCallback()
  }

  private streamVolume(event: CustomEvent<{ audioLevel: number }>) {
    // Includes precise numeric entry as well as the slider. Neither should
    // also reach the scene's master-volume handler on the panel.
    event.stopPropagation()
    this.broadcast?.setStreamLevel(event.detail.audioLevel)
  }

  protected override render() {
    const air = this.broadcast
    const show = air && (air.active || air.previewing)
    const level = show ? air.streamLevel : undefined
    const split = level !== undefined
    const muted = air ? !air.speakersOn : this.muted
    const peak = air?.audioLevel
    const db = peak && peak > .001 ? Math.round(20 * Math.log10(peak)) : -60
    return html`<div class="panel" ?data-air=${show} ?data-split=${split} popover="manual" role="dialog" aria-label="Volume">
      <audio-fader master mode="Dry" .destination=${split ? 'speakers' : undefined} .value=${this.value}></audio-fader>
      <span class="state" role="status">${split ? muted ? 'Speakers muted' : 'Speakers' : muted ? 'Muted' : 'Volume'}</span>
      <tape-jog .jog=${this.jog} .muted=${muted} .paused=${this.paused} .shown=${this.opened}></tape-jog>
      ${split ? html`
        <audio-fader class="send" master mode="Dry" destination="stream" .value=${level} @tune=${this.streamVolume}></audio-fader>
        <span class="state send">${air?.sound && level > 0 ? 'Stream' : 'Stream muted'}</span>
      ` : nothing}
      ${show ? html`<div class="stream">
        <label><input type="checkbox" .checked=${!split}
          @change=${(e: Event) => air.setStreamLevel((e.target as HTMLInputElement).checked ? undefined : muted ? 0 : this.value)}>Link stream volume</label>
        <label><input type="checkbox" .checked=${!air.sound}
          @change=${(e: Event) => air.setSound(!(e.target as HTMLInputElement).checked)}>Mute stream</label>
        ${air.active ? html`<meter aria-label="Outgoing audio level" min="-60" max="0" .value=${db}
          aria-valuetext=${db === -60 ? 'Silent' : db + ' dBFS'} ?data-unknown=${peak === undefined}></meter>` : nothing}
      </div>` : nothing}
    </div>`
  }
}
customElements.define('volume-panel', VolumePanel)
