import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { inMood } from '@waterfallsim/studio/scene/mood-design'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, type PropertyValues } from 'lit'
import { chantStyle } from '@waterfallsim/studio/scene/chant-score'
import type { ChantReading } from '@waterfallsim/studio/scene/chant'
import { monitorStatus } from '@waterfallsim/studio/ui/monitor-status'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { chantPreview } from '@waterfallsim/studio/ui/chant-preview'
import { drawSinger } from '@waterfallsim/studio/ui/chant-mouth'
import styles from './styles/chant-studio.css'

const vowels = ['oo', 'oh', 'ah', 'eh', 'ee']
const help = 'Slide across to change the vowel. Drag up or down on the lips to transpose. The lower rail changes only the vowel. Use arrows for small steps or Escape to cancel a drag.'
const pitchNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
function pitch(hz: number, sounding: number) {
  const note = Math.round(69 + 12 * Math.log2(hz / 440))
  return `${pitchNames[note % 12]}${Math.floor(note / 12) - 1} · ${+sounding.toFixed(1)} Hz`
}

interface Gesture {
  id: number
  startY: number
  mouth: GestureAxis
  register: GestureAxis
  rail: boolean
  transposed: boolean
}

export class ChantStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly meter: VisibleMeter
  private pair = 0
  private score!: ReturnType<typeof chantPreview>
  private drag: Gesture | undefined
  private drawing = ''

  constructor() {
    super()
    observeSize(this, () => this.paint())
    this.meter = new VisibleMeter(this, 42, () => this.live, () => this.paint())
  }

  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.motion)
  }
  override disconnectedCallback() {
    this.reduced.removeEventListener('change', this.motion)
    this.release()
    super.disconnectedCallback()
  }
  private readonly motion = () => this.requestUpdate()

  private get blocked() {
    const s = this.settings
    return monitorStatus(s, this.running, 'Chant', 'Chant', this.outputs) || (s.audioChant ? '' : 'Raise Level to sing')
  }
  private get live() {
    return !!this.readVoice && !this.reduced.matches && !this.blocked
  }

  protected override willUpdate(changes: PropertyValues<this>) {
    const s = this.settings, old = changes.get('settings')
    if (!this.live) this.pair = 0
    if (!old || this.score.pair !== this.pair ||
        old.audioChantStyle !== s.audioChantStyle || old.audioChantPace !== s.audioChantPace ||
        old.audioTempo !== s.audioTempo || old.audioChantHarmony !== s.audioChantHarmony ||
        old.audioChantReply !== s.audioChantReply ||
        old.audioChantPause !== s.audioChantPause) this.score = chantPreview(s, this.pair)
  }
  protected override updated() {
    this.paint()
  }

  // Keep the authored brass slider under the finger. A second light tracks
  // the vowel after the phrase's contour, including the animated centre.
  private paint() {
    const canvas = this.renderRoot.querySelector<HTMLCanvasElement>('.singer')
    if (!canvas || !this.settings) return
    const s = this.settings
    const read: ChantReading | undefined = this.meter.shown && this.live ? this.readVoice?.() : undefined
    const line = read?.line ?? 0
    const pair = line - line % 2
    if (pair !== this.pair) {
      this.pair = pair
      this.requestUpdate()
    }
    const cursor = this.renderRoot.querySelector<HTMLElement>('.cursor')
    const light = this.renderRoot.querySelector<HTMLElement>('.sounding')
    if (!cursor || !light) return
    const position = read && this.score.position(read)
    cursor.hidden = position === undefined
    if (position !== undefined) cursor.style.left = `${position}%`
    const silent = line % 2 && !s.audioChantReply
    const articulated = silent ? undefined : read?.vowel
    light.hidden = articulated === undefined
    if (articulated !== undefined) light.style.left = `${articulated}%`
    const vowel = articulated ?? s.audioChantMouth
    // Use the real vocal envelope, including the breath between phrases.
    const aperture = Math.min(1, 0.12 + Math.round((silent ? 0 : read?.level ?? 1) * 24) / 24)
    const drawing = [canvas.clientWidth, canvas.clientHeight, devicePixelRatio, vowel,
      s.audioChantHarmonics, s.audioChantBreath, aperture].join('/')
    if (drawing !== this.drawing) {
      this.drawing = drawing
      drawSinger(canvas, vowel, s.audioChantHarmonics, s.audioChantBreath, aperture)
    }
  }

  private shape(mouth?: number, register?: number, event?: PointerEvent | KeyboardEvent) {
    const changes: { audioChantMouth?: number; audioChantRegister?: number } = {}
    if (mouth !== undefined) {
      const value = Math.max(0, Math.min(100, mouth))
      changes.audioChantMouth = this.drag?.mouth.move(value, this.own.audioChantMouth) ?? value
    }
    if (register !== undefined) {
      const value = Math.max(-12, Math.min(12, register))
      changes.audioChantRegister = this.drag?.register.move(value, this.own.audioChantRegister) ?? value
    }
    if (event) for (const key of ['audioChantMouth', 'audioChantRegister'] as const) {
      const value = changes[key]
      if (value === undefined || value === this.own[key]) continue
      if (!this.manual.begin(event, key, this.own[key])) return
      this.manual.move(key, value)
    }
    this.editOwn(changes)
  }
  private start(event: PointerEvent) {
    if (this.drag || event.button !== 0 || !event.isPrimary) return
    const pad = event.currentTarget as HTMLElement
    pad.focus({ preventScroll: true })
    this.gestures.capture(event, () => this.release(), this.cancel)
    this.drag = {
      id: event.pointerId, startY: event.clientY,
      mouth: new GestureAxis(this.own.audioChantMouth), register: new GestureAxis(this.own.audioChantRegister),
      rail: !!(event.target as Element).closest('.ruler'),
      transposed: false,
    }
    this.move(event)
  }
  private move(event: PointerEvent) {
    const drag = this.drag
    if (drag?.id !== event.pointerId) return
    const pad = event.currentTarget as HTMLElement
    const track = pad.querySelector('.track')?.getBoundingClientRect()
    if (!track?.width) return
    const vowel = 100 * (event.clientX - track.left) / track.width
    const delta = drag.rail ? 0 : Math.trunc((drag.startY - event.clientY) / 10)
    if (delta) drag.transposed = true
    this.shape(Math.round(vowel), drag.transposed ? Math.round(drag.register.start + delta) : undefined, event)
  }
  private release() {
    const drag = this.drag
    if (drag) {
      this.manual.end('audioChantMouth')
      if (drag.transposed) this.manual.end('audioChantRegister')
    }
    this.drag = undefined
    const pad = this.renderRoot.querySelector('.pad')
    if (drag && pad?.hasPointerCapture(drag.id)) pad.releasePointerCapture(drag.id)
  }
  private readonly cancel = () => {
    if (!this.drag) return
    const { mouth, register, transposed } = this.drag
    this.release()
    this.shape(mouth.cancel(this.own.audioChantMouth), transposed ? register.cancel(this.own.audioChantRegister) : undefined)
  }
  private end(event: PointerEvent) {
    if (this.drag?.id !== event.pointerId) return
    if (event.type === 'pointerup') this.release()
    else this.cancel()
  }
  private key(event: KeyboardEvent) {
    if (event.metaKey || event.altKey || event.ctrlKey) return
    let mouth = this.own.audioChantMouth, register = this.own.audioChantRegister
    const step = event.shiftKey ? 10 : 1
    switch (event.key) {
      case 'ArrowLeft': mouth -= step; break
      case 'ArrowRight': mouth += step; break
      case 'ArrowUp': register++; break
      case 'ArrowDown': register--; break
      case 'Home': mouth = 0; break
      case 'End': mouth = 100; break
      case 'Escape':
        if (!this.drag) return
        this.cancel()
        break
      default: return
    }
    event.preventDefault()
    event.stopPropagation()
    if (!this.drag && event.key !== 'Escape') this.shape(mouth, register, event)
  }

  private pad() {
    const s = this.settings
    const centre = this.own.audioChantMouth
    const root = inMood(s).audioRoot * 2 ** (s.audioChantRegister / 12)
    return html`
      <div class="pad" tabindex="0" role="group" aria-label="Vowel and register"
        aria-description=${`${help} Vowel centre ${centre}%, register ${this.own.audioChantRegister} semitones.`}
        data-tip=${help} @keydown=${inputDispatcher.focused(this.key)} @pointerdown=${this.start} @pointermove=${this.move}
        @pointerup=${this.end} @pointercancel=${this.end} @lostpointercapture=${this.end}>
        <div class="hints">
          <span><b>↔</b> Drag vowel</span>
          <span class="root" data-tip="Root pitch with the singers’ register applied.">${pitch(root, this.tunedHz(root))}</span>
          <span><b>↕</b> Register</span>
        </div>
        <div class="art">
          <canvas class="singer" aria-hidden="true"></canvas>
        </div>
        <div class="ruler" data-tip="Drag to set the vowel centre. The light follows each syllable. Set Vowel movement to zero to hold a steady vowel.">
          <div class="track" style=${`--centre:${centre}%`}>
            <i class="sounding" hidden></i><i class="handle"></i>
            ${vowels.map((name, i) => html`<span style=${`left:${i * 25}%`}
              ?data-selected=${Math.round(centre / 25) === i}>${name}</span>`)}
          </div>
        </div>
      </div>
    `
  }

  protected override render() {
    const s = this.settings, blocked = this.blocked
    return html`
      <div class="cabinet">
        <header>
          <div class="mark">
            <svg viewBox="0 0 48 44" width="46" height="42" fill="none" stroke="currentColor"
              stroke-linecap="round" role="img" aria-label="Waterfall logo">
              <path d="M8 32a19 19 0 1 1 32 0M13 37q11 8 22 0" stroke-width="1.5" opacity=".75"/>
              <path stroke-width="2.6" d="M11 9h5q12 0 12 12v6M7 14h9q7 0 7 7v8M4 19h10q4 0 4 5v3
                M7 32q4-3 8 0t8 0 8 0 8 0M14 36q4 3 8 0t8 0"/>
              <path fill="currentColor" stroke="none" d="M34 10q.5 5 5 6-4.5 1-5 6-.5-5-5-6 4.5-1 5-6"/>
            </svg>
            <strong>${appTitles.chant}</strong>
          </div>
          <span class="status" ?data-ready=${!blocked}>${blocked || `Tempo · ${Math.round(s.audioTempo)} BPM`}</span>
          <preset-picker .scene=${this.scene} instant compact subject=${appTitles.chant} .bank=${appBanks.chant} .settings=${this.own}></preset-picker>
        </header>
        <section class="performance" aria-label="Vocal performance">
          <div class="source">
            ${this.dial('audioChant', 'Level')}
            ${this.dial('audioChantRegister', 'Register')}
          </div>
          ${this.pad()}
          <div class="vowels">
            ${this.dial('audioChantMouth', 'Vowel centre')}
            ${this.dial('audioChantMotion', 'Vowel movement')}
          </div>
        </section>
        <div class="console">
          <section class="phrase" aria-label="Phrase">
            ${this.indexed('audioChantStyle', 'Chant melody')}
            <div class="music" data-tip="Pitch rises up the staff. Each bar lasts one note. The softer bars show the harmony.">
              ${this.score.graphic}
            </div>
            <p>${chantStyle(s).note}</p>
          </section>
          <section class="voice">
            <h3>Articulation</h3>
            <div class="bank">
              ${this.dial('audioChantBreath', 'Breath')}
              ${this.dial('audioChantHarmonics', 'Harmonics')}
              ${this.dial('audioChantVibrato', 'Vibrato')}
              ${this.dial('audioChantPace', 'Pace')}
              ${this.dial('audioChantLegato', 'Legato')}
              ${this.dial('audioChantTurn', 'Inflection')}
            </div>
          </section>
          <section class="ensemble">
            <h3>Ensemble</h3>
            <div class="bank">
              ${this.dial('audioChantGroup', 'Singers')}
              ${this.dial('audioChantHarmony', 'Harmony')}
              ${this.dial('audioChantReply', 'Answer')}
              ${this.dial('audioChantPause', 'Pause')}
              ${this.dial('audioChantWidth', 'Separation')}
            </div>
          </section>
        </div>
      </div>
    `
  }
}
customElements.define('chant-studio', ChantStudio)
