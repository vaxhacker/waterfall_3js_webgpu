import { html, LitElement, type PropertyValues } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import type { HapticMix } from '@waterfallsim/studio/scene/haptic-mix'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { buzz, gamepad, sparks } from '@waterfallsim/studio/ui/haptic-stickers'
import { tapeLabel } from '@waterfallsim/studio/ui/track-lettering'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import fader from './styles/audio-fader.css'
import strip from './styles/mix-strip.css'
import styles from './styles/haptic-strip.css'

const marks = html`<div class="marks" aria-hidden="true">
  ${[0, -12, -24, -36, -48, -60].map(db => html`<span class=${db === 0 ? 'unity' : ''}
    style=${`top:${100 * (6 - db) / 66}%`}>${db === -60 ? '−∞' : db}</span>`)}
</div>`

function display(db: number) {
  return db <= -60 ? '−∞' : (db > 0 ? '+' : '') + db.toFixed(1)
}

/** A local output. The fader shares the console scale, but its changes
 * never enter the scene editor or claim an audio parameter. */
export class HapticStrip extends LitElement {
  static override properties = {
    mix: { attribute: false },
    selected: { type: Boolean, reflect: true },
    paused: { type: Boolean },
  }
  static override styles = [...foundation, fader, strip, styles]
  declare mix?: HapticMix
  declare selected?: boolean
  declare paused?: boolean
  private readonly meter = createRef<HTMLDivElement>()
  private readonly refresh = () => this.requestUpdate()

  constructor() {
    super()
    new VisibleMeter(this, 33,
      () => !!this.mix?.hasSends && !this.paused && !this.mix.muted && this.mix.level > -60,
      () => this.paint(this.mix?.read() ?? 0), () => this.paint(0))
    this.addEventListener('click', event => {
      if (event.composedPath().some(node => node instanceof Element && node.matches('input, .mute'))) return
      emit(this, 'select-haptics', true)
    })
  }

  override connectedCallback() {
    super.connectedCallback()
    this.mix?.addEventListener('change', this.refresh)
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.mix?.removeEventListener('change', this.refresh)
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('mix')) {
      changed.get('mix')?.removeEventListener('change', this.refresh)
      if (this.isConnected) this.mix?.addEventListener('change', this.refresh)
    }
  }

  private paint(value: number) {
    const meter = this.meter.value
    const percent = Math.round(100 * value)
    if (!meter || meter.getAttribute('aria-valuenow') === String(percent)) return
    meter.setAttribute('aria-valuenow', String(percent))
    meter.style.setProperty('--empty', `${100 - percent}%`)
  }

  private exactKey(event: KeyboardEvent) {
    event.stopPropagation()
    if (event.key !== 'Enter' && event.key !== 'Escape') return
    event.preventDefault()
    const input = event.currentTarget as HTMLInputElement
    if (event.key === 'Escape') input.value = display(this.mix?.level ?? 0)
    input.blur()
  }
  private commit(event: FocusEvent) {
    const input = event.currentTarget as HTMLInputElement
    const prior = this.mix?.level ?? 0
    const text = input.value.trim()
    const db = Number(text.replace('−', '-').replace(',', '.'))
    if (text && text !== display(prior) && db >= -60 && db <= 6) this.mix?.setLevel(Math.round(db * 10) / 10)
    input.value = display(this.mix?.level ?? 0)
  }

  protected override render() {
    const mix = this.mix
    const level = mix?.level ?? 0
    const status = mix?.muted ? 'Muted' : level <= -60 ? 'Level off' : !mix?.hasSends ? 'No sends'
      : mix.chain.join(' → ') || 'Direct'
    return html`
      <button class="owner" type="button" aria-label="Select Haptics channel" aria-pressed=${!!this.selected}
        aria-description="Edit the haptic output chain.">${tapeLabel('Haptics')}</button>
      <span class="status">${status}</span>
      ${gamepad}
      <div class="level">
        <div class="track" style=${`--interval:${100 * 12 / 66}%`}>
          ${marks}
          <input type="range" min="-60" max="6" step="0.1" .value=${String(level)} ?disabled=${!mix}
            aria-label="Haptics level" aria-orientation="vertical"
            aria-valuetext=${level <= -60 ? 'Off' : `${display(level)} dB`}
            aria-description="Double-click for 0 dB. Home turns the haptic output off."
            @input=${(event: Event) => mix?.setLevel((event.currentTarget as HTMLInputElement).valueAsNumber)}
            @dblclick=${() => mix?.setLevel(0)}>
        </div>
        <div class="readout">
          <input type="text" inputmode="decimal" autocomplete="off" .value=${display(level)} ?disabled=${!mix}
            aria-label="Exact value · Haptics level" aria-description="Enter a level from −60 to +6 dB."
            @focus=${(event: FocusEvent) => (event.currentTarget as HTMLInputElement).select()}
            @keydown=${inputDispatcher.focused(this.exactKey)} @blur=${this.commit}>dB
        </div>
      </div>
      ${sparks}
      <div ${ref(this.meter)} class="meter" role="meter" aria-label="Haptic output intensity"
        aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"></div>
      <div class="gates">
        <button class="mute" type="button" ?disabled=${!mix} aria-label="Mute Haptics" aria-pressed=${!!mix?.muted}
          aria-description="Silence the haptic output and keep its levels."
          @click=${() => mix?.setMuted(!mix.muted)}>Mute</button>
        ${buzz}
      </div>`
  }
}
customElements.define('haptic-strip', HapticStrip)
