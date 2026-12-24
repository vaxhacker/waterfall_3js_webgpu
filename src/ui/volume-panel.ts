import { html } from 'lit'
import { AnchoredPanel } from './anchored-panel'
import './audio-fader'
import { emit } from './events'
import { foundation } from './foundation'
import panel from './styles/anchored-panel.css'
import styles from './styles/volume-panel.css'

/** The Mixer's master fader beside the button that opened it. The press
 * that opens the panel can slide straight on to set the level. */
export class VolumePanel extends AnchoredPanel {
  static override styles = [...foundation, panel, styles]
  static override properties = { value: { type: Number }, muted: { type: Boolean } }
  declare value: number
  declare muted: boolean
  private slide: { y: number; value: number; moved: boolean } | undefined

  protected get entry() {
    return this.renderRoot.querySelector('audio-fader')?.shadowRoot?.querySelector('input')
  }
  override open(anchor: HTMLElement) {
    const signal = super.open(anchor)
    if (!signal) return
    window.addEventListener('pointerdown', this.release, { signal, capture: true })
    window.addEventListener('pointermove', this.move, { signal, capture: true })
    window.addEventListener('pointerup', this.release, { signal, capture: true })
    window.addEventListener('pointercancel', this.release, { signal, capture: true })
    window.addEventListener('blur', this.release, { signal })
    this.slide = { y: NaN, value: this.value, moved: false }
    return signal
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
    const value = Math.round(Math.min(100, Math.max(0, slide.value + travel / length * 100)))
    if (value !== this.value) emit(this, 'tune', { audioLevel: value })
  }
  private release = () => {
    this.slide = undefined
  }

  protected override render() {
    return html`<div class="panel" popover="manual" role="dialog" aria-label="Volume">
      <audio-fader master mode="Dry" .value=${this.value}></audio-fader>
      <span class="state" role="status">${this.muted ? 'Muted' : 'Volume'}</span>
    </div>`
  }
}
customElements.define('volume-panel', VolumePanel)
