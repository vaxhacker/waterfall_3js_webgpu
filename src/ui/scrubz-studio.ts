import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, LitElement, svg } from 'lit'
import type { TapePosition } from '@waterfallsim/studio/scene/jog-kernel'
import type { SpeakerJog } from '@waterfallsim/studio/scene/speaker-jog'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import { setTapeFeel, studioFeel, tapeFeel, type TapeFeel } from '@waterfallsim/studio/ui/tape-feel'
import { watchMeter } from '@waterfallsim/studio/ui/window-stack'
import '@waterfallsim/studio/ui/tape-jog'
import style from './styles/scrubz.css'

const wheels = [
  ['torque', 'Torque', 'Pickup', 'How quickly tape reaches the speed of your hand.'],
  ['inertia', 'Inertia', 'Coast', 'How far a flick carries the tape after you let go.'],
  ['brake', 'Brake', 'Stop', 'How quickly tape stops when you hold the wheel still.'],
] as const

const feels = [
  ['Direct', { torque: 94, inertia: 0, brake: 98 }, 'Quick turns with almost no coast'],
  ['Studio', studioFeel, 'Restore the original tape settings'],
  ['Glide', { torque: 18, inertia: 78, brake: 32 }, 'Slow starts and a long coast'],
] as const

function reel(x: number, radius: number) {
  return svg`<g transform="translate(${x} 56)">
    <circle r="52" fill="#0c0b0a" stroke="#675f4e"/>
    <circle r="47" fill="#292926"/>
    <circle r="${radius}" fill="#4a2e1b" stroke="#100d0c" stroke-width="2"/>
    ${[20, 24, 28, 32, 36, 40, 44].map(r => svg`<circle r="${r}" fill="none" stroke="#030301" stroke-width=".7" opacity=".48"/>`)}
    <g class="reel">
      <circle r="48" fill="url(#alloy)" mask="url(#slots)" stroke="#f5ebce"/>
      <circle r="46" fill="none" stroke="#282724" opacity=".65"/>
      ${[0, 120, 240].map(angle => svg`<g transform="rotate(${angle})">
        <path d="M-3-42H3L1-23H-1Z" fill="#555347" opacity=".62"/>
        <circle cy="-16" r="2.4" fill="#211f19" stroke="#f2ecdb"/>
      </g>`)}
      <path d="M-3-46h6l-1 15h-4z" fill="#cf5019"/>
      <circle r="12" fill="#312f2a" stroke="#39362f"/><circle r="9" fill="url(#alloy)"/>
      <path d="M0-5V5M-3-4H3" stroke="#37352d" stroke-width="2"/>
    </g>
  </g>`
}

const tapeWindow = svg`<svg class="window" viewBox="0 0 392 125" aria-hidden="true">
  <defs>
    <linearGradient id="alloy" x1="0" y1=".08" x2=".78" y2=".92">
      <stop stop-color="#726e61"/><stop offset=".28" stop-color="#f6f0d9"/><stop offset=".5" stop-color="#bab6a8"/>
      <stop offset=".58" stop-color="#e9e6d8"/><stop offset="1" stop-color="#6d6b64"/>
    </linearGradient>
    <mask id="slots" maskUnits="userSpaceOnUse" x="-50" y="-50" width="100" height="100">
      <circle r="48" fill="white"/>
      ${[60, 180, 300].map(angle => svg`<path transform="rotate(${angle})" fill="black"
        d="M-26-32Q0-47 26-32Q30-27 24-21L14-13Q0-20-14-13L-24-21Q-30-27-26-32"/>`)}
    </mask>
  </defs>
  <path d="M39 56L31 103Q31 112 40 112H110L148 103H244L282 112H352Q361 112 361 103L347 56"
    fill="none" stroke="#b87a45" stroke-width="2"/>
  ${reel(77, 38)}${reel(315, 32)}
  ${[[39,104],[110,104],[148,95],[244,95],[282,104],[353,104]].map(([x,y]) => svg`
    <g transform="translate(${x} ${y})">
      <circle r="7.5" fill="url(#alloy)" stroke="#090a09"/><circle r="4" fill="#171916"/>
      <circle r="2" fill="#dad6c9"/>
    </g>`)}
  <rect x="163" y="84" width="66" height="18" rx="3" fill="#171819" stroke="#696656"/>
  <path d="M167 101H225" stroke="#c8c6b9" stroke-width="3"/>
  <path d="M184 101H208" stroke="#e07636" stroke-width="3"/>
  <g fill="#c9c0a6" text-anchor="middle" font-family="Arial, sans-serif" font-weight="bold">
    <text x="196" y="41" font-size="10" letter-spacing="2.5">STEREO</text>
    <text x="196" y="64" font-size="19" letter-spacing="1">120 s</text>
  </g>
</svg>`

/** The device controls the very same speaker tape as the volume popover.
 * Rotor travel comes from the actual transport speed, including reverse. */
export class ScrubzStudio extends LitElement {
  static override styles = style
  static override properties = {
    jog: { attribute: false }, muted: {}, paused: {}, preview: { type: Boolean }, visible: { state: true }, feel: { state: true },
  }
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
    this.angle = (this.angle + elapsed * .06 * Math.max(-10, Math.min(10, speed))) % (360 * 16)
    const rotors = this.renderRoot.querySelectorAll('.reel')
    rotors[0]?.setAttribute('transform', `rotate(${this.angle})`)
    rotors[1]?.setAttribute('transform', `rotate(${this.angle * 38 / 32})`)
  }
  private set(feel: TapeFeel) {
    if (!this.preview) this.feel = setTapeFeel(feel)
  }
  private dial([name, label, sub, tip]: typeof wheels[number]) {
    const value = this.feel[name]
    return html`<label title=${tip}>
      <span class="name">${label}</span>
      <span class="dial" style=${`--turn:${value * 2.7 - 135}deg`}>
        <span class="knob"></span>
        <input type="range" min="0" max="100" step="1" aria-label=${label} aria-description=${tip}
          .value=${String(value)} aria-valuetext=${`${value}%`} ?disabled=${this.preview}
          @input=${(e: Event) => this.set({ ...this.feel, [name]: (e.target as HTMLInputElement).valueAsNumber })}
          @pointerdown=${(e: PointerEvent) => this.drag.start(e, value)}
          @pointermove=${(e: PointerEvent) => this.drag.move(e)}
          @pointerup=${(e: PointerEvent) => { this.drag.move(e); this.drag.end(e) }}
          @lostpointercapture=${(e: PointerEvent) => this.drag.end(e)}
          @wheel=${(e: WheelEvent) => this.drag.wheel(e)}
          @dblclick=${() => this.set({ ...this.feel, [name]: studioFeel[name] })}>
      </span>
      <span class="reading">${sub} <b>${value}%</b></span>
    </label>`
  }

  protected override render() {
    const waiting = this.muted ? 'Turn on sound to try the wheel.' : this.paused ? 'Resume the waterfall to listen.' :
      this.jog?.state === 'unavailable' ? 'Tape playback is unavailable here.' : 'Drag left to rewind. Hold still to brake.'
    return html`<section aria-label=${`${appTitles.scrubz} tape settings`}>
      <header><strong>${appTitles.scrubz}</strong><span>Tape transport</span></header>
      <div class="mechanism">
        ${tapeWindow}
        <tape-jog deck .onPosition=${this.spin} .jog=${this.jog}
          .shown=${this.visible && !document.hidden && !this.preview} .muted=${this.muted} .paused=${this.paused}></tape-jog>
      </div>
      <div class="dials">${wheels.map(w => this.dial(w))}</div>
      <div class="keys" role="group" aria-label="Tape feel">
        ${feels.map(([label, feel, tip]) => html`<button type="button" title=${tip} ?disabled=${this.preview}
          aria-pressed=${wheels.every(([key]) => this.feel[key] === feel[key])}
          @click=${() => this.set(feel)}>${label}</button>`)}
      </div>
      <p>${waiting}</p>
    </section>`
  }
}
customElements.define('scrubz-studio', ScrubzStudio)
