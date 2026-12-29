import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, type PropertyValues } from 'lit'
import type { SpeakerJog } from '@waterfallsim/studio/scene/speaker-jog'
import type { TapePosition } from '@waterfallsim/studio/scene/jog-kernel'
import { tapeFeel } from '@waterfallsim/studio/ui/tape-feel'
import { emit, focusWindow } from '@waterfallsim/studio/ui/events'
import styles from './styles/tape-jog.css'

const empty: TapePosition = { available: 0, behind: 0, speed: 1 }
const advice = 'Drag left to rewind, right to advance. Release to play. Tap for live. Hold still to brake. Use arrow keys or End.'

export class TapeJog extends LitElement {
  static override styles = styles
  static override properties = {
    shown: {}, muted: {}, paused: {}, jog: { attribute: false }, position: { state: true }, onPosition: { attribute: false },
  }
  declare shown: boolean
  declare muted: boolean
  declare paused: boolean
  declare jog?: SpeakerJog
  declare private position: TapePosition
  declare onPosition?: (position: TapePosition) => void
  private unwatch: (() => void) | undefined
  private hand?: { id: number; x: number; moved: boolean; at: number }
  private track = 0
  private watched: SpeakerJog | undefined
  constructor() {
    super()
    this.position = empty
  }
  private stopWatching() {
    this.unwatch?.()
    this.unwatch = undefined
  }
  private follow = (position: TapePosition) => {
    // Let the last turn settle when the panel closes. The button keeps
    // its tape indicator without polling during steady playback.
    if (!this.shown && position !== empty && position.speed === 1) this.stopWatching()
    const replay = position.behind >= .05
    if (replay !== (this.position.behind >= .05)) emit(this, 'tape-delay', replay)
    this.track -= (position.behind - this.position.behind) * 24
    this.position = position
    this.onPosition?.(position)
  }
  private observe(shownChanged = false) {
    const next = !this.muted && !this.paused ? this.jog : undefined
    if (next === this.watched && !shownChanged) return
    this.cancel()
    if (this.watched !== next) {
      this.stopWatching()
      this.watched = next
      this.follow(empty)
    }
    if (this.shown && next && !this.unwatch) this.unwatch = next.watch(this.follow)
  }
  protected override willUpdate(changed: PropertyValues) {
    this.observe(changed.has('shown'))
  }
  override connectedCallback() {
    super.connectedCallback()
    this.observe()
  }
  override disconnectedCallback() {
    this.cancel()
    this.stopWatching()
    this.watched = undefined
    super.disconnectedCallback()
  }
  private cancel = (event?: Event) => {
    if (!this.hand || (event instanceof PointerEvent && event.pointerId !== this.hand.id)) return
    delete this.hand
    this.watched?.move({ type: 'release', inertia: tapeFeel().inertia / 100 })
    window.removeEventListener('blur', this.cancel)
  }
  private down(e: PointerEvent) {
    if (this.hand || e.button !== 0 || !this.position.available) return
    const wheel = e.currentTarget as HTMLElement
    wheel.setPointerCapture(e.pointerId)
    this.hand = { id: e.pointerId, x: e.clientX, at: e.timeStamp, moved: false }
    window.addEventListener('blur', this.cancel)
    this.watched?.move({ type: 'brake', strength: tapeFeel().brake / 100 })
  }
  private drag(e: PointerEvent) {
    const hand = this.hand
    if (!hand || hand.id !== e.pointerId) return
    const dx = e.clientX - hand.x
    if (!dx || (!hand.moved && Math.abs(dx) < 3)) return
    hand.x = e.clientX
    hand.moved = true
    this.watched?.move({ type: 'turn', seconds: dx / (e.shiftKey ? 240 : 24), torque: tapeFeel().torque / 100 })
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
    this.watched?.move({ type: 'live' })
  }
  private counter() {
    this.watched?.move({ type: this.position.returnDelay !== undefined ? 'back' : 'live' })
    // Keep the arrow keys on the tape after the pointer leaves the button.
    const roller = this.renderRoot.querySelector<HTMLElement>('.roller')
    if (roller) focusWindow(roller)
  }
  private key(e: KeyboardEvent) {
    const step = e.shiftKey ? .1 : 1
    switch (e.key) {
      case 'End': case 'Enter': case ' ': this.live(); break
      case 'ArrowLeft': case 'ArrowDown': case 'ArrowRight': case 'ArrowUp':
        this.watched?.move({ type: 'step', seconds: ['ArrowLeft', 'ArrowDown'].includes(e.key) ? -step : step })
        break
      default: return
    }
    e.preventDefault()
    e.stopPropagation()
  }
  protected override render() {
    const { available, behind, returnDelay } = this.position
    const canReturn = returnDelay !== undefined
    const action = canReturn ? 'Back to previous tape position' : 'Return to live sound'
    const state = this.muted ? 'SOUND OFF' : this.paused ? 'PAUSED' :
      this.jog?.state === 'unavailable' ? 'NO TAPE' : !available ? 'WAIT' : behind < .05 ? 'LIVE' : 'PLAY'
    const delay = Math.round(behind * 10) / 10
    const text = `−${Math.floor(delay / 60)}:${(delay % 60).toFixed(1).padStart(4, '0')}`
    return html`<div class="top">
      ${this.onPosition
        ? html`<span class="speed">${available ? `${this.position.speed.toFixed(2)}×` : '–'}</span>`
        : html`<button class="adjust" title=${`Open ${appTitles.scrubz}`} aria-label=${`Open ${appTitles.scrubz} tape settings`}
            @click=${() => emit(this, 'open-scrubz', undefined)}>${appTitles.scrubz}</button>`}
      <button class="counter" title=${canReturn ? `Back to ${returnDelay.toFixed(1)} seconds behind live` : action} ?disabled=${!available} aria-label=${action} @click=${this.counter}>
        <i class=${state === 'LIVE' ? 'on' : ''}></i>${state === 'PLAY' ? text : canReturn ? '↶ Back' : state}
      </button></div>
      <div class="well">
        <div class="roller" role="slider" aria-label="Tape position" title=${advice} aria-description=${advice}
          aria-valuemin=${-available} aria-valuemax="0" aria-valuenow=${-behind}
          aria-valuetext=${state === 'PLAY' ? `${behind.toFixed(1)} seconds behind live` : state}
          aria-disabled=${!available} tabindex=${available ? 0 : -1}
          style=${`--roll:${this.track}px`}
          @pointerdown=${this.down} @pointermove=${this.drag} @pointerup=${this.up}
          @lostpointercapture=${this.cancel} @pointercancel=${this.cancel} @keydown=${inputDispatcher.focused(this.key)}></div>
      </div>`
  }
}
customElements.define('tape-jog', TapeJog)
