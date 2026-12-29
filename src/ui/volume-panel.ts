import type { SpeakerJog } from '@waterfallsim/studio/scene/speaker-jog'
import '@waterfallsim/studio/ui/tape-jog'
import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { highestA, lowestA, standardA } from '@waterfallsim/studio/scene/concert-pitch'
import { saveTuning, watchTuning } from '@waterfallsim/studio/ui/concert-tuning'
import { html, LitElement, nothing } from 'lit'
import { type Broadcast, BroadcastWatch } from '@waterfallsim/studio/ui/broadcast'
import '@waterfallsim/studio/ui/audio-fader'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import rotary from './styles/rotary.css'
import styles from './styles/volume-panel.css'

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** The Mixer's master fader beside the button that opened it. The press
 * that opens the panel can slide straight on to set the level. */
export class VolumePanel extends LitElement {
  static override styles = [...foundation, rotary, styles]
  static override properties = {
    jog: { attribute: false }, paused: { type: Boolean }, broadcast: { attribute: false },
    value: { type: Number }, muted: { type: Boolean },
  }
  declare jog?: SpeakerJog
  declare paused: boolean
  private readonly pitch = new RotaryDrag()
  private readonly tuning = watchTuning(this)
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
  private slide: { id: number; y: number; value: number; moved: boolean } | undefined

  private get panel() {
    return this.renderRoot.querySelector<HTMLElement>('.panel')
  }
  get opened() {
    return !!this.listeners
  }

  open(anchor: HTMLElement, pointer?: PointerEvent) {
    if (!this.panel) return
    // Leaving the panel open must not consume the next hold. Start
    // each slide from the current fader, including a level of zero.
    this.slide = pointer && { id: pointer.pointerId, y: pointer.clientY, value: this.value, moved: false }
    if (this.opened) return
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
    window.addEventListener('lostpointercapture', this.release, { signal, capture: true })
    inputDispatcher.register('popover', this.key, signal)
    window.addEventListener('resize', this.close, { signal })
    window.addEventListener('blur', this.release, { signal })
    this.panel.showPopover()
    this.place(anchor)
    this.renderRoot.querySelector('audio-fader')?.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
  }

  readonly close = () => {
    if (!this.listeners) return
    this.pitch.end()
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
    if (!slide || slide.id !== e.pointerId || !(e.buttons & 1)) return
    const travel = slide.y - e.clientY
    // The press may drift a little before it is meant as a slide.
    if (!slide.moved && Math.abs(travel) < 4) return
    slide.moved = true
    const length = this.renderRoot.querySelector('audio-fader')?.shadowRoot?.querySelector('.track')?.clientHeight || 150
    const value = Math.round(clamp(slide.value + travel / length * 100, 0, 100))
    if (value !== this.value) emit(this, 'tune', { audioLevel: value })
  }
  private release = (e: Event) => {
    if (e instanceof PointerEvent && e.pointerId !== this.slide?.id) return
    this.slide = undefined
  }
  private key = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    // The percentage editor handles Escape itself. Closing the panel first
    // would blur its input and commit a value the listener meant to cancel.
    const [target] = e.composedPath()
    if (target instanceof HTMLInputElement && target.type === 'text') return
    if (target instanceof HTMLInputElement && target.type === 'number') {
      e.preventDefault()
      e.stopPropagation()
      target.value = String(this.tuning())
      target.blur()
      return
    }
    e.preventDefault()
    e.stopPropagation()
    this.close()
  }

  override disconnectedCallback() {
    this.close()
    super.disconnectedCallback()
  }

  private commitPitch(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    if (input.validity.valid && input.valueAsNumber !== this.tuning()) saveTuning(input.valueAsNumber)
    input.value = String(this.tuning())
  }
  private pitchKey(event: KeyboardEvent) {
    if (event.key === 'Enter') {
      event.preventDefault()
      const input = event.currentTarget as HTMLInputElement
      input.blur()
    }
    event.stopPropagation()
  }
  private streamVolume(event: CustomEvent<{ audioLevel: number }>) {
    // Includes precise numeric entry as well as the slider. Neither should
    // also reach the scene's master-volume handler on the panel.
    event.stopPropagation()
    this.broadcast?.setStreamLevel(event.detail.audioLevel)
  }

  protected override render() {
    const hz = this.tuning()
    const turn = 270 * (hz - lowestA) / (highestA - lowestA)
    const reset = () => saveTuning(standardA)
    const air = this.broadcast
    const show = air && (air.active || air.previewing)
    const split = show && air.streamLevel !== undefined
    const level = air?.streamLevel ?? this.value
    const send = air?.active || split
    const muted = air ? !air.speakersOn : this.muted
    const peak = air?.audioLevel
    const db = peak && peak > 0 ? Math.round(amplitudeDb(peak)) : -Infinity
    const readout = peak === undefined ? 'Unavailable' : db === -Infinity ? 'Silent' : db + ' dBFS'
    return html`<div class="panel" ?data-air=${show} ?data-split=${send} popover="manual" role="dialog" aria-label="Volume">
      <audio-fader master mode="Dry" .destination=${split ? 'speakers' : undefined} .value=${this.value}></audio-fader>
      <span class="state" role="status">${split ? muted ? 'Speakers muted' : 'Speakers' : muted ? 'Muted' : 'Volume'}</span>
      ${send ? html`
        <audio-fader class="send" master mode="Dry" destination="stream" .value=${level} @tune=${this.streamVolume}></audio-fader>
        <span class="state send">${air?.sound && level > 0 && (split || !muted) ? 'Stream' : 'Stream muted'}</span>
      ` : nothing}
      <div class="reference" data-tip="Tune all pitched instruments together on this device. Saved scenes keep their original pitches.">
        <button type="button" aria-label="Reset concert A to 440 Hz" data-tip="Reset concert A to 440 Hz" @click=${reset}>440</button>
        <div class="rotor" style=${`--turn:${turn}deg`}>
          <span class="wheel"></span>
          <input type="range" aria-label="Concert A" min=${lowestA} max=${highestA} step="0.1"
            .value=${String(hz)} aria-valuetext=${hz + ' Hz'}
            data-tip="Drag up or right to tune. Hold Shift for fine changes. Double-click to reset to 440 Hz."
            @pointerdown=${(e: PointerEvent) => this.pitch.start(e, this.tuning(), () => {
              this.renderRoot.querySelector<HTMLInputElement>('input[type=number]:focus')?.blur()
              return this.tuning()
            })}
            @pointermove=${(e: PointerEvent) => this.pitch.move(e)}
            @pointerup=${(e: PointerEvent) => { this.pitch.move(e); this.pitch.end(e) }}
            @lostpointercapture=${(e: PointerEvent) => this.pitch.end(e)}
            @wheel=${(e: WheelEvent) => this.pitch.wheel(e)}
            @input=${(e: Event) => saveTuning((e.currentTarget as HTMLInputElement).valueAsNumber)}
            @dblclick=${reset}>
        </div>
        <div class="limits" aria-hidden="true"><span>${lowestA}</span><span>${highestA}</span></div>
        <label><input type="number" aria-label="Concert A in Hz" inputmode="decimal" required
          min=${lowestA} max=${highestA} step="0.1" .value=${String(hz)}
          @change=${this.commitPitch} @blur=${this.commitPitch} @keydown=${inputDispatcher.focused(this.pitchKey)}> Hz</label>
      </div>
      <span class="state pitch-label">Concert A</span>
      <tape-jog @open-scrubz=${this.close} .jog=${this.jog} .muted=${muted} .paused=${this.paused} .shown=${this.opened}></tape-jog>
      ${show ? html`<div class="stream">
        <label><input type="checkbox" .checked=${!split}
          @change=${(e: Event) => air.setStreamLevel((e.target as HTMLInputElement).checked ? undefined : muted ? 0 : this.value)}>Link stream volume</label>
        <label><input type="checkbox" .checked=${!air.sound}
          @change=${(e: Event) => air.setSound(!(e.target as HTMLInputElement).checked)}>Mute stream</label>
        ${air.active ? html`<meter aria-label="Outgoing audio level" min="-60" max="0" .value=${Math.max(-60, db)}
          aria-valuetext=${readout} ?data-unknown=${peak === undefined}></meter>` : nothing}
      </div>` : nothing}
    </div>`
  }
}
customElements.define('volume-panel', VolumePanel)
