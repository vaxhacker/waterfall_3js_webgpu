import { html, LitElement, type PropertyValues } from 'lit'
import type { SpeakerJog } from '../sim/speaker-jog'
import type { TapePosition } from '../sim/jog-kernel'
import { emit } from './events'
import styles from './styles/tape-jog.css'

const empty: TapePosition = { available: 0, behind: 0, speed: 1 }
const advice = 'Drag left to rewind, right to advance. Release to play. Tap for live. Hold still to brake. Use arrow keys or End.'

export class TapeJog extends LitElement {
  static override styles = styles
  static override properties = {
    shown: {}, muted: {}, paused: {}, jog: { attribute: false }, position: { state: true }, trims: { state: true },
  }
  declare shown: boolean
  declare muted: boolean
  declare paused: boolean
  declare jog?: SpeakerJog
  declare private position: TapePosition
  declare private trims: boolean
  private rewound = false
  private replayed = false
  private inertia = 24
  private brake = 65
  private hand?: { id: number; x: number; moved: boolean; at: number }
  private track = 0
  private watched: SpeakerJog | undefined
  constructor() {
    super()
    this.position = empty
    this.trims = false
  }
  private follow = (position: TapePosition) => {
    // Let the last turn settle when the panel closes. The button keeps
    // its tape indicator without polling during steady playback.
    if (!this.shown && position !== empty && position.speed === 1) this.watched?.watch()
    const replay = position.behind >= .05
    if (replay !== (this.position.behind >= .05)) emit(this, 'tape-delay', replay)
    this.track -= (position.behind - this.position.behind) * 24
    if (position.speed < 0) this.rewound = true
    // A tap engages the brake on pointerdown. Remember the settled
    // playback before the tap, while the head was still at normal speed.
    if (this.rewound && position.behind >= 3 && position.speed === 1) this.replayed = true
    if (position.behind === 0) this.rewound = this.replayed = false
    this.position = position
  }
  private observe(shownChanged = false) {
    const next = !this.muted && !this.paused ? this.jog : undefined
    if (next === this.watched && !shownChanged) return
    this.cancel()
    if (this.watched !== next) {
      this.watched?.watch()
      this.watched = next
      this.follow(empty)
    }
    if (this.shown) next?.watch(this.follow)
  }
  protected override willUpdate(changed: PropertyValues) {
    if (!this.shown) this.trims = false
    this.observe(changed.has('shown'))
  }
  override connectedCallback() {
    super.connectedCallback()
    this.observe()
  }
  override disconnectedCallback() {
    this.cancel()
    this.watched?.watch()
    this.watched = undefined
    super.disconnectedCallback()
  }
  private cancel = () => {
    if (!this.hand) return
    delete this.hand
    this.watched?.move({ type: 'release', inertia: this.inertia / 100 })
    window.removeEventListener('blur', this.cancel)
  }
  private down(e: PointerEvent) {
    if (this.hand || e.button !== 0 || !this.position.available) return
    const wheel = e.currentTarget as HTMLElement
    wheel.setPointerCapture(e.pointerId)
    this.hand = { id: e.pointerId, x: e.clientX, at: e.timeStamp, moved: false }
    window.addEventListener('blur', this.cancel)
    this.watched?.move({ type: 'brake', strength: this.brake / 100 })
  }
  private drag(e: PointerEvent) {
    const hand = this.hand
    if (!hand || hand.id !== e.pointerId) return
    const dx = e.clientX - hand.x
    if (!dx || (!hand.moved && Math.abs(dx) < 3)) return
    hand.x = e.clientX
    hand.moved = true
    this.watched?.move({ type: 'turn', seconds: dx / (e.shiftKey ? 240 : 24) })
  }
  private up(e: PointerEvent) {
    const hand = this.hand
    if (hand?.id !== e.pointerId) return
    this.drag(e)
    const live = !hand.moved && e.timeStamp - hand.at < 280
    this.cancel()
    if (live) this.live()
  }
  private live() {
    if (this.replayed) emit(this, 'tape-return', undefined)
    this.rewound = this.replayed = false
    this.watched?.move({ type: 'live' })
  }
  private key(e: KeyboardEvent) {
    const step = e.shiftKey ? .1 : 1
    switch (e.key) {
      case 'End': case 'Enter': case ' ': this.live(); break
      case 'ArrowLeft': case 'ArrowDown': case 'ArrowRight': case 'ArrowUp':
        this.watched?.move({ type: 'turn', seconds: ['ArrowLeft', 'ArrowDown'].includes(e.key) ? -step : step })
        this.watched?.move({ type: 'release', inertia: 0 })
        break
      default: return
    }
    e.preventDefault()
    e.stopPropagation()
  }
  private control(label: string, field: 'inertia' | 'brake', tip: string) {
    return html`<label title=${tip}>${label}
      <input type="range" aria-label=${label} aria-description=${tip} min="0" max="100" .value=${String(this[field])}
        @input=${(e: Event) => { this[field] = (e.target as HTMLInputElement).valueAsNumber }}>
    </label>`
  }
  protected override render() {
    const { available, behind } = this.position
    const state = this.muted ? 'SOUND OFF' : this.paused ? 'PAUSED' :
      this.jog?.state === 'unavailable' ? 'NO TAPE' : !available ? 'WAIT' : behind < .05 ? 'LIVE' : 'PLAY'
    const delay = Math.round(behind * 10) / 10
    const text = '−' + Math.floor(delay / 60) + ':' + (delay % 60).toFixed(1).padStart(4, '0')
    return html`<div class="top">
      <button class="adjust" aria-label="Tape Jog · Inertia and Brake" title="Inertia and Brake"
        aria-expanded=${this.trims} aria-controls="trims" @click=${() => { this.trims = !this.trims }}>
        Jog <span aria-hidden="true"></span>
      </button>
      <button class="counter" title="Return to live sound" ?disabled=${!available} aria-label="Return to live sound" @click=${this.live}>
        <i class=${state === 'LIVE' ? 'on' : ''}></i>${state === 'PLAY' ? text : state}
      </button></div>
      <div class="well">
        <div class="roller" role="slider" aria-label="Tape position" title=${advice} aria-description=${advice}
          aria-valuemin=${-available} aria-valuemax="0" aria-valuenow=${-behind}
          aria-valuetext=${state === 'PLAY' ? behind.toFixed(1) + ' seconds behind live' : state}
          aria-disabled=${!available} tabindex=${available ? 0 : -1}
          style=${'--roll:' + this.track + 'px'}
          @pointerdown=${this.down} @pointermove=${this.drag} @pointerup=${this.up}
          @lostpointercapture=${this.cancel} @pointercancel=${this.cancel} @keydown=${this.key}></div>
      </div>
      <div class="controls" id="trims" ?hidden=${!this.trims}>
        ${this.control('Inertia', 'inertia', 'How long the reel coasts after release')}
        ${this.control('Brake', 'brake', 'How quickly the reel stops when held still')}
      </div>`
  }
}
customElements.define('tape-jog', TapeJog)
