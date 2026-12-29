import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, type PropertyValues } from 'lit'
import { brand } from '@waterfallsim/studio/app/brand'
import { RainBed, type Bead } from '@waterfallsim/studio/scene/rainmaker-bed'
import { rainmaker } from '@waterfallsim/studio/scene/rainmaker-design'
import type { VoiceReading } from '@waterfallsim/studio/scene/voice'
import { monitorStatus } from '@waterfallsim/studio/ui/monitor-status'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { HeldSettings } from '@waterfallsim/studio/ui/held-value'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { RainGlass } from '@waterfallsim/studio/ui/rainmaker-glass'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/rainmaker.css'

const [, min, max, step] = rainmaker.controls.audioRainmakerTilt
const tip = 'Drag either end up or down, tap a side or use ← and →. Double-click or press Enter to center.'
type RainReading = VoiceReading & Partial<Pick<RainBed, 'moving' | 'lights'>>
type Grip = { id: number; tilt: GestureAxis; x: number; y: number; side: number; axis?: 'x' | 'y' }

export class RainmakerStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  private grip: Grip | undefined
  private readonly held = new HeldSettings(this, this.gestures)
  private readonly glass = new RainGlass()
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly preview = new RainBed()
  private readonly beads: Bead[] = []
  private previewStarted = 0
  private steeringUntil = 0
  private lastFrame: RainReading | undefined
  private parkedAngle: number | undefined
  private readonly size = new ResizeObserver(() => {
    const plate = this.renderRoot.querySelector<HTMLCanvasElement>('.plate')
    const tube = this.renderRoot.querySelector<HTMLCanvasElement>('.tube')
    if (!plate || !tube) return
    this.glass.resize(plate, tube)
    this.draw()
  })

  constructor() {
    super()
    new VisibleMeter(this, 32, () => !this.reduced.matches && (this.live || this.previewStarted > 0), () => this.draw(true))
  }
  private get angle() {
    return this.held.value('audioRainmakerTilt', this.settings.audioRainmakerTilt)
  }
  private get live() {
    return !!(this.running && (this.settings.audioRainmaker || this.settings.routes.audioRainmaker))
  }
  private readonly motionChanged = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.motionChanged)
    void this.updateComplete.then(() => {
      const canvas = this.renderRoot.querySelector('.tube')
      if (canvas && this.isConnected) this.size.observe(canvas)
    })
  }
  override disconnectedCallback() {
    this.grip = undefined
    this.previewStarted = 0
    this.lastFrame = undefined
    this.size.disconnect()
    this.reduced.removeEventListener('change', this.motionChanged)
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    const before = changed.get('settings')
    if (this.live || this.reduced.matches) this.previewStarted = 0
    if (before && this.settings.audioRainmakerTilt !== before.audioRainmakerTilt) {
      // Follow the hand until previously scheduled frames have sounded.
      this.steeringUntil = performance.now() + 165
      if (!this.live && !this.reduced.matches) this.previewStarted = performance.now()
    }
  }
  protected override updated() {
    this.draw()
  }

  // Live positions come exclusively from the audio clock. While silent,
  // the same rolling model previews a hand gesture with no oscillation.
  private draw(tick = false) {
    const s = this.settings
    const tube = this.renderRoot.querySelector<HTMLCanvasElement>('.tube')
    const display = this.renderRoot.querySelector<HTMLElement>('.activity')
    if (!tube || !display) return
    const frame: RainReading | undefined = this.live && !this.reduced.matches ? this.readVoice?.() : undefined
    if (frame?.points) this.lastFrame = frame
    else {
      this.preview.load(s)
      if (this.lastFrame?.points) {
        this.preview.park(this.lastFrame.points)
        this.parkedAngle = this.lastFrame.phase
        this.lastFrame = undefined
      }
      if (tick && this.previewStarted) {
        for (let i = 0; i < 4; i++) this.preview.step(s, 0, 0.008)
        if (performance.now() - this.previewStarted > 200 && !this.preview.moving) {
          this.previewStarted = 0
          this.requestUpdate()
        }
      }
      this.preview.copy(this.beads)
    }
    if (this.live || this.reduced.matches || this.previewStarted) this.parkedAngle = undefined
    const hand = this.grip || performance.now() < this.steeringUntil
    const angle = hand ? this.angle : frame?.phase ?? this.parkedAngle ?? this.angle
    const lights = frame?.lights ?? (this.previewStarted ? this.preview.lights : undefined)
    this.glass.draw(tube, angle, frame?.points ?? this.beads, lights)
    const moving = frame?.moving ?? (this.previewStarted ? this.preview.moving : 0)
    const status = this.reduced.matches ? 'Reduced motion'
      : this.live && !frame ? 'Waiting for audio'
      : moving ? `${moving} rolling · ${angle.toFixed(1)}°`
      : this.live ? 'Settled · tilt back' : 'Drag either end ↕'
    if (display.textContent !== status) display.textContent = status
  }

  private start(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || this.grip) return
    event.preventDefault()
    const el = event.currentTarget as HTMLInputElement
    this.held.press(event, 'audioRainmakerTilt', this.angle)
    el.focus({ preventScroll: true })
    this.gestures.capture(event, () => { this.grip = undefined })
    const box = el.getBoundingClientRect()
    this.grip = {
      id: event.pointerId, tilt: new GestureAxis(this.own.audioRainmakerTilt), x: event.clientX, y: event.clientY,
      side: event.clientX < box.left + box.width / 2 ? -1 : 1,
    }
  }
  private move(event: PointerEvent) {
    const grip = this.grip
    if (event.pointerId !== grip?.id) return
    const el = event.currentTarget as HTMLInputElement
    const box = el.getBoundingClientRect()
    if (!box.width || !box.height) return
    const dx = event.clientX - grip.x, dy = event.clientY - grip.y
    if (!grip.axis && Math.hypot(dx, dy) > 3) grip.axis = Math.abs(dy) >= Math.abs(dx) ? 'y' : 'x'
    const range = max - min
    if (grip.axis) {
      const distance = grip.axis === 'y' ? grip.side * dy / (0.64 * box.height) : dx / (box.width * 0.7)
      this.tilt(grip.tilt.start + range * distance * (event.shiftKey ? 0.2 : 1), grip.tilt)
    } else if (event.type === 'pointerup') {
      this.tilt(range * ((event.clientX - box.left) / box.width - 0.5))
    }
  }
  private tilt(value: number, axis?: GestureAxis) {
    const bounded = Math.min(max, Math.max(min, Math.round(value / step) * step))
    const angle = axis ? axis.move(bounded, this.own.audioRainmakerTilt) : bounded
    this.held.move('audioRainmakerTilt', angle)
    if (angle !== this.own.audioRainmakerTilt) this.tune({ audioRainmakerTilt: angle })
  }
  private keys(event: KeyboardEvent) {
    this.held.key(event, 'audioRainmakerTilt', this.angle)
    if (event.key === 'Enter') {
      event.preventDefault()
      this.tilt(0)
    } else if (event.key === 'Escape' && this.grip) {
      event.stopPropagation()
      const own = this.grip.tilt.cancel(this.own.audioRainmakerTilt)
      this.grip = undefined
      if (own !== this.own.audioRainmakerTilt) this.tune({ audioRainmakerTilt: own })
      this.held.end('audioRainmakerTilt')
    }
  }

  protected override render() {
    const s = this.settings, { angle } = this
    const saved = this.own.audioRainmakerTilt
    const cycle = (60 * s.audioRainmakerCycle / s.audioTempo).toFixed(1)
    const arc = (max - Math.abs(angle)) * s.audioRainmakerRock / 100
    const blocked = !this.running ? 'Audio idle' : !this.live ? 'Raise Level to play'
      : monitorStatus(s, this.running, 'Rainmaker', 'Strip', this.outputs)
    const status = blocked || (arc <= Math.abs(angle) ? 'Hand pour' : 'Rocking')
    return html`<div class="case">
      <header>
        <div class="name">
          <svg viewBox="0 0 44 58" width="44" height="58" aria-hidden="true" fill="none" stroke="currentColor">
            <path d="M22 2L42 29L22 56L2 29Z M22 9L37 29L22 49L7 29Z" />
            <path d="M22 16C22 16 14 26 14 31A8 8 0 0 0 30 31C30 26 22 16 22 16Z M17 30Q17 35 22 36"/>
            <circle cx="22" cy="27" r="2" fill="currentColor" />
          </svg>
          <div><span>${brand.wordmark}</span><strong>${appTitles.rainmaker}</strong></div>
        </div>
        <preset-picker .scene=${this.scene} instant compact subject=${appTitles.rainmaker} .bank=${appBanks.rainmaker} .settings=${this.own}></preset-picker>
      </header>
      <div class="stage">
        <canvas class="plate" aria-hidden="true"></canvas>
        <canvas class="tube" aria-hidden="true"></canvas>
        <input type="range" aria-label="Tilt" aria-description=${tip} data-tip=${tip}
          aria-valuetext=${saved === angle ? `${saved}°` : `${saved}° · Live ${angle}°`} data-setting="audioRainmakerTilt" min=${min} max=${max} step=${step} .value=${String(saved)}
          @pointerdown=${this.start} @pointermove=${this.move} @pointerup=${this.move}
          @lostpointercapture=${(e: PointerEvent) => { if (this.grip?.id === e.pointerId) this.grip = undefined }}
          @dblclick=${() => this.tilt(0)} @keydown=${inputDispatcher.focused(this.keys)}
          @input=${(e: Event) => {
            const input = e.target as HTMLInputElement
            // Chrome also moves a native range to wherever a finger lands.
            if (this.grip) input.valueAsNumber = saved
            else this.tilt(input.valueAsNumber)
          }} />
      </div>
      <div class="rail">
        <div class="tilt">
          <span data-tip=${rainmaker.advice.audioRainmakerTilt}>Tilt</span>
          ${this.rangeReading('audioRainmakerTilt', 'Tilt', saved, n => `${n.toFixed(Number.isInteger(n * 2) ? 1 : 2)}°`)}
          <button type="button" aria-label="Center Tilt" @click=${() => this.tilt(0)}>Center</button>
          ${this.routing('audioRainmakerTilt', 'Tilt')}
        </div>
        <output class="activity" aria-live="off"></output>
        <span class="status" ?data-live=${!blocked}>${status}</span>
      </div>
      <div class="bank">
        <section class="motion">
          <h3>Motion</h3>
          ${this.dial('audioRainmakerRock', 'Rock')}${this.dial('audioRainmakerCycle', 'Cycle')}
        </section>
        <section class="inside">
          <h3>Beads &amp; shell</h3>
          ${this.dial('audioRainmakerBeads', 'Beads')}${this.dial('audioRainmakerFlow', 'Flow')}
          ${this.dial('audioRainmakerRattle', 'Rattle')}${this.dial('audioRainmakerBody', 'Body')}
        </section>
        <section class="output">
          <h3>Output</h3>
          ${this.dial('audioRainmakerWidth', 'Width')}${this.dial('audioRainmaker', 'Level')}
        </section>
      </div>
      <p>${!s.audioRainmakerRock ? 'Rock is off. Lower the empty end to play again.'
        : arc <= Math.abs(angle) ? 'Tilt holds one end down. Press Center to resume rocking.'
        : `One cycle takes ${cycle} s at ${s.audioTempo} BPM. Set Rock to zero for a single pour.`}</p>
    </div>`
  }
}
customElements.define('rainmaker-studio', RainmakerStudio)
