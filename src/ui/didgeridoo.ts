import { html, svg, type PropertyValues } from 'lit'
import { dronePitch, dronePresets, tongueAttack, tongueBand } from '../sim/didgeridoo-design'
import { busAudible } from '../sim/mixer'
import { StrikePanel } from './strike-panel'
import { VisibleMeter } from './visible-meter'
import { drawMouth, mouthBounds } from './didgeridoo-mouth'
import styles from './styles/didgeridoo.css'

const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
const steps = Array.from({ length: 16 }, (_, i) => i)
const percent = (v: number) => Math.max(0, Math.min(100, Math.round(v)))
const mouthHint = 'Drag left or right for Vowel and up or down for Breath. Use the arrow keys, or Shift with arrows for bigger changes. Escape cancels a drag.'

class WindDrone extends StrikePanel {
  static override styles = [...super.styles, styles]
  private drag: { id: number; vowel: number; breath: number } | undefined
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly resized = new ResizeObserver(() => this.paint())
  private get blocked() {
    const s = this.settings
    if (!this.running || !s) return 'Audio off or paused'
    if (!s.audioDidgeridoo) return 'Raise Level to play'
    if (!s.audioLevel) return 'Master at zero'
    if (s.audioMixDidgeridooMute >= 0.5) return 'Strip muted'
    if (!busAudible(s, 'Didgeridoo')) return 'Other strip soloed'
    return ''
  }

  constructor() {
    super()
    new VisibleMeter(this, 48, () => !this.blocked && !this.reduced.matches, () => this.paint())
  }

  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.motion)
    this.resized.observe(this)
  }
  override disconnectedCallback() {
    this.reduced.removeEventListener('change', this.motion)
    this.resized.disconnect()
    this.drag = undefined
    super.disconnectedCallback()
  }
  private readonly motion = () => {
    this.requestUpdate()
    this.paint()
  }
  protected override updated(changes: PropertyValues<this>) {
    const before = changes.get('settings')
    const s = this.settings
    if (!before || changes.has('running') || s.audioDidgeridoo !== before.audioDidgeridoo
      || s.audioDidgeridooAccents !== before.audioDidgeridooAccents
      || s.audioLevel !== before.audioLevel || busAudible(s, 'Didgeridoo') !== busAudible(before, 'Didgeridoo')
      || s.audioDidgeridooBreath !== before.audioDidgeridooBreath || s.audioDidgeridooVowel !== before.audioDidgeridooVowel
      || s.audioDidgeridooBore !== before.audioDidgeridooBore || s.audioDidgeridooVoice !== before.audioDidgeridooVoice
      || s.audioDidgeridooLips !== before.audioDidgeridooLips) this.paint()
  }
  private paint() {
    const canvas = this.renderRoot.querySelector('canvas')
    if (!canvas?.clientWidth || !this.settings) return
    const live = !this.blocked && !this.reduced.matches
    const voice = live ? this.readVoice?.() : undefined
    drawMouth(canvas, this.settings, voice)
    const current = live ? Math.floor(this.beatClock?.() ?? -1) % 16 : -1
    const leds = this.renderRoot.querySelectorAll('.pulses i')
    leds.forEach((el, i) => { el.classList.toggle('current', current === i) })
  }
  private move(event: PointerEvent) {
    if (event.pointerId !== this.drag?.id) return
    const box = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const pad = mouthBounds(box.width, box.height)
    const vowel = percent(100 * (event.clientX - box.left - pad.left) / pad.width)
    const breath = percent(100 - 100 * (event.clientY - box.top - pad.top) / pad.height)
    this.changeMouth(vowel, breath)
  }
  private down(event: PointerEvent) {
    if (event.button !== 0 || this.drag || !event.isPrimary) return
    const target = event.currentTarget as HTMLElement
    target.setPointerCapture(event.pointerId)
    this.drag = { id: event.pointerId, vowel: this.settings.audioDidgeridooVowel, breath: this.settings.audioDidgeridooBreath }
    this.move(event)
  }
  private up(event: PointerEvent) {
    if (this.drag?.id === event.pointerId) this.drag = undefined
  }
  private key(event: KeyboardEvent) {
    if (event.metaKey || event.altKey || event.ctrlKey) return
    const delta = event.shiftKey ? 10 : 1
    let vowel = this.settings.audioDidgeridooVowel, breath = this.settings.audioDidgeridooBreath
    switch (event.key) {
      case 'ArrowLeft': vowel -= delta; break
      case 'ArrowRight': vowel += delta; break
      case 'ArrowUp': breath += delta; break
      case 'ArrowDown': breath -= delta; break
      case 'Escape':
        if (!this.drag) return
        vowel = this.drag.vowel
        breath = this.drag.breath
        this.drag = undefined
        break
      default: return
    }
    event.stopPropagation()
    event.preventDefault()
    this.changeMouth(percent(vowel), percent(breath))
  }
  private changeMouth(vowel: number, breath: number) {
    if (vowel === this.settings.audioDidgeridooVowel && breath === this.settings.audioDidgeridooBreath) return
    this.tune({ audioDidgeridooVowel: vowel, audioDidgeridooBreath: breath })
  }
  private hit(event: PointerEvent) {
    if (event.button !== 0 || this.blocked) return
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    this.playNote(0, 0.23 + 0.77 * (event.clientX - rect.left) / rect.width)
  }

  protected override render() {
    const s = this.settings
    const hz = dronePitch(s.audioRoot, s.audioDidgeridooTune)
    const midi = Math.round(69 + 12 * Math.log2(hz / 440))
    const blocked = this.blocked
    const accentTip = blocked || 'Tap the left end for a soft tongue attack or the right for a strong one. Space or Enter plays a firm accent.'
    return html`<div class="face">
      <header>
        <div class="pitch">
          <svg viewBox="0 0 54 40" width="54" height="40" fill="none" stroke="currentColor" aria-hidden="true">
            ${steps.slice(0, 10).map(i => svg`<ellipse cx=${5 + 4 * i} cy="20" rx=${2 + i * 0.74} ry=${5 + i * 1.38}/>`)}
          </svg>
          <strong>${names[midi % 12]}${Math.floor(midi / 12) - 1}</strong>
          <div class="frequency">
            <span>${hz.toFixed(1)} Hz</span>
            <span class="status" ?data-on=${!blocked}>${blocked || 'Sustaining'}</span>
          </div>
        </div>
        <preset-picker instant compact subject="Didgeridoo" .recipes=${dronePresets} .settings=${s}></preset-picker>
      </header>
      <div class="body">
        <div class="source">
          ${this.dial('audioDidgeridoo', 'Level')}
          ${this.dial('audioDidgeridooTune', 'Tune')}
        </div>
        <section class="screen" aria-label="Mouth">
          <div class="scales">
            <span><span class="drag">Drag</span> ↔ Vowel</span>
            <span>↕ Breath</span>
            <span class="band" data-tip="Centre of the bright band set by Vowel. The breath and accents sweep it while playing.">
              <span class="drag">Band </span>${Math.round(tongueBand(s.audioDidgeridooVowel))} Hz
            </span>
          </div>
          <div class="pad"><canvas tabindex="0" role="group" aria-label="Mouth pad"
            aria-description=${`${mouthHint} Vowel ${s.audioDidgeridooVowel}%, breath ${s.audioDidgeridooBreath}%.`}
            data-tip=${mouthHint} @pointerdown=${this.down} @pointermove=${this.move}
            @lostpointercapture=${this.up} @pointerup=${this.up} @pointercancel=${this.up} @keydown=${this.key}></canvas></div>
          <button class="accent" ?disabled=${blocked} aria-label="Tap accent"
            aria-description=${accentTip} data-tip=${accentTip} @pointerdown=${this.hit}
            @click=${(e: MouseEvent) => { if (!e.detail && !this.blocked) this.playNote(0, 0.86) }}>
            <span>Soft</span><b>Tap accent</b><span>Hard</span>
          </button>
          ${this.strike('audioDidgeridooStrike')}
        </section>
        <div class="air">
          ${this.dial('audioDidgeridooVowel', 'Vowel')}
          ${this.dial('audioDidgeridooBreath', 'Breath')}
        </div>
      </div>
      <div class="banks">
        <section>
          <h3>Resonance</h3>
          <div class="bank">
            ${this.dial('audioDidgeridooLips', 'Lips')}
            ${this.dial('audioDidgeridooBore', 'Bore')}
            ${this.dial('audioDidgeridooVoice', 'Voice')}
          </div>
        </section>
        <section class="motion">
          <h3>Rhythm
            <span class="pulses" data-tip="Each bright mark is an automatic accent in this bar. Set Accents to zero to hold the drone.">
              ${s.audioDidgeridooAccents
                ? steps.map(i => html`<i ?data-on=${tongueAttack(i, s.audioDidgeridooPulses)}></i>`)
                : html`<small>Auto accents off</small>`}
            </span>
          </h3>
          <div class="bank">
            ${this.dial('audioDidgeridooCircle', 'Cheek swell')}
            ${this.dial('audioDidgeridooAccents', 'Accents')}
            ${this.dial('audioDidgeridooPulses', 'Pulses / bar')}
          </div>
        </section>
      </div>
    </div>`
  }
}
customElements.define('wind-drone', WindDrone)
