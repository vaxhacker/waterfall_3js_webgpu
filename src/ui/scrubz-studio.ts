import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, LitElement } from 'lit'
import type { TapePosition } from '@waterfallsim/studio/scene/jog-kernel'
import type { SpeakerJog } from '@waterfallsim/studio/scene/speaker-jog'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import { setTapeFeel, studioFeel, tapeFeel, tapeSensitivity, type TapeFeel } from '@waterfallsim/studio/ui/tape-feel'
import { watchMeter } from '@waterfallsim/studio/ui/window-stack'
import '@waterfallsim/studio/ui/tape-jog'
import { reelFace, recordFace } from '@waterfallsim/studio/ui/jog-platter'
import style from './styles/scrubz.css'

const motor = [
  ['torque', 'Torque', 'Pickup', 'How quickly tape reaches the speed of your hand.'],
  ['inertia', 'Inertia', 'Coast', 'How far a flick carries the tape after you let go.'],
  ['brake', 'Brake', 'Stop', 'How quickly tape stops when you hold the wheel still.'],
] as const

const wheels = [
  ['sensitivity', 'Sensitivity', 'Travel', 'How far a turn or drag moves the tape in SCRUBZ and Volume. Double-click to reset to 1×.'],
  ...motor,
] as const

const feels = [
  ['Direct', { torque: 94, inertia: 0, brake: 98 }, 'Quick turns with almost no coast'],
  ['Studio', studioFeel, 'Restore the original torque, inertia and brake'],
  ['Glide', { torque: 18, inertia: 78, brake: 32 }, 'Slow starts and a long coast'],
] as const

/** The device controls the very same speaker tape as the volume popover.
 * Rotor travel comes from the actual transport speed, including reverse. */
export class ScrubzStudio extends LitElement {
  static override styles = style
  static override properties = {
    vinyl: { state: true }, jog: { attribute: false }, muted: {}, paused: {}, preview: { type: Boolean }, visible: { state: true }, feel: { state: true },
  }
  declare private vinyl: boolean
  declare jog?: SpeakerJog
  declare muted: boolean
  declare paused: boolean
  declare preview: boolean
  declare private visible: boolean
  declare private feel: TapeFeel
  private drag = new RotaryDrag()
  private unwatch?: () => void
  private last = 0
  private angle = 0
  private reduced = matchMedia('(prefers-reduced-motion: reduce)')

  constructor() {
    super()
    this.feel = tapeFeel()
    this.vinyl = false
    this.preview = false
    this.visible = false
  }
  override connectedCallback() {
    super.connectedCallback()
    this.feel = tapeFeel()
    this.unwatch = watchMeter(this, (visible) => {
      this.visible = visible
      this.last = 0
    })
    document.addEventListener('visibilitychange', this.visibility)
  }
  override disconnectedCallback() {
    this.unwatch?.()
    this.drag.end()
    document.removeEventListener('visibilitychange', this.visibility)
    super.disconnectedCallback()
  }
  private visibility = () => {
    this.last = 0
    this.requestUpdate()
  }
  private spin = ({ speed, available }: TapePosition) => {
    if (!this.visible || this.preview || document.hidden || this.reduced.matches || !available) return
    const now = performance.now()
    const elapsed = this.last ? Math.min(100, now - this.last) : 0
    this.last = now
    // Sensitivity changes the distance requested by hand. Normal playback
    // still turns at the nominal speed of the selected wheel.
    const circle = this.vinyl ? 1800 : 6000
    this.angle = (this.angle + elapsed * 360 / circle * Math.max(-10, Math.min(10, speed))) % 360
    this.renderRoot.querySelector('.rotor')?.setAttribute('transform', `rotate(${this.angle})`)
  }
  private face(vinyl: boolean) {
    if (this.preview || this.vinyl === vinyl) return
    this.vinyl = vinyl
    this.last = 0
  }
  private set(feel: TapeFeel) {
    if (!this.preview) this.feel = setTapeFeel(feel)
  }
  private dial([name, label, sub, tip]: typeof wheels[number]) {
    const value = this.feel[name]
    const reading = name === 'sensitivity' ? `${Number(tapeSensitivity(this.feel).toFixed(2))}×` : `${value}%`
    return html`<label title=${tip}>
      <span class="name">${label}</span>
      <span class="dial" style=${`--turn:${value * 2.7 - 135}deg`}>
        <span class="knob"></span>
        <input type="range" min="0" max="100" step="1" aria-label=${label} aria-description=${tip}
          .value=${String(value)} aria-valuetext=${reading} ?disabled=${this.preview}
          @input=${(e: Event) => this.set({ ...this.feel, [name]: (e.target as HTMLInputElement).valueAsNumber })}
          @pointerdown=${(e: PointerEvent) => this.drag.start(e, value)}
          @pointermove=${(e: PointerEvent) => this.drag.move(e)}
          @pointerup=${(e: PointerEvent) => { this.drag.move(e); this.drag.end(e) }}
          @lostpointercapture=${(e: PointerEvent) => this.drag.end(e)}
          @wheel=${(e: WheelEvent) => this.drag.wheel(e)}
          @dblclick=${() => this.set({ ...this.feel, [name]: studioFeel[name] })}>
      </span>
      <span class="reading">${sub} <b>${reading}</b></span>
    </label>`
  }

  protected override render() {
    const waiting = this.muted ? 'Turn on sound to try the wheel.' : this.paused ? 'Resume the waterfall to listen.' :
      this.jog?.state === 'unavailable' ? 'Tape playback is unavailable here.' : 'Turn the rim to scrub. Hold to brake. Double-click to swap.'
    return html`<section aria-label=${`${appTitles.scrubz} tape settings`}>
      <header><strong>${appTitles.scrubz}</strong>
        <div class="media" role="group" aria-label="Wheel style">
          <button type="button" ?disabled=${this.preview} aria-pressed=${!this.vinyl} @click=${() => this.face(false)}>Reel</button>
          <button type="button" ?disabled=${this.preview} aria-pressed=${this.vinyl} @click=${() => this.face(true)}>Vinyl</button>
        </div>
      </header>
      <div class="mechanism">
        <tape-jog deck .rotationSeconds=${(this.vinyl ? 1.8 : 6) * tapeSensitivity(this.feel)} @swap-wheel=${() => this.face(!this.vinyl)}
          .onPosition=${this.spin} .jog=${this.jog}
          .shown=${this.visible && !document.hidden && !this.preview} .muted=${this.muted} .paused=${this.paused}>
          ${this.vinyl ? recordFace : reelFace}
        </tape-jog>
      </div>
      <div class="dials">${wheels.map(w => this.dial(w))}</div>
      <div class="keys" role="group" aria-label="Tape feel">
        ${feels.map(([label, feel, tip]) => html`<button type="button" title=${tip} ?disabled=${this.preview}
          aria-pressed=${motor.every(([key]) => this.feel[key] === feel[key])}
          @click=${() => this.set({ ...feel, sensitivity: this.feel.sensitivity })}>${label}</button>`)}
      </div>
      <p>${waiting}</p>
    </section>`
  }
}
customElements.define('scrubz-studio', ScrubzStudio)
