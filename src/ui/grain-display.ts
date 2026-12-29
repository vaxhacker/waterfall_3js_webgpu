import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { watchTuning } from '@waterfallsim/studio/ui/concert-tuning'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { LitElement, html, nothing, svg, type PropertyValues } from 'lit'
import { grainFigure, grainRate } from '@waterfallsim/studio/scene/grain-score'
import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { emit } from '@waterfallsim/studio/ui/events'
import { SceneGesture } from '@waterfallsim/studio/ui/scene-gesture'
import { HeldSettings } from '@waterfallsim/studio/ui/held-value'
import { drawCloud } from '@waterfallsim/studio/ui/grain-cloud'
import { peakDb, VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/grain-display.css'

const states = { rolling: 'Rolling', held: 'Frozen', arming: 'Filling', loading: 'Starting', unavailable: 'Live unavailable' }
const cloudTip = 'Window preview. Attack and plateau shape the bright profile. Scatter widens the cloud and the grain rate sets the number of contours.'
const scrubTip = 'Drag to scrub or use the arrow keys. Escape undoes a drag. The shaded band includes scatter.'
const dryTip = 'Left and right dry peaks on the Grains strip, before Master.'
const cloudKeys = ['audioGrainHold', 'audioGrainRise', 'audioGrainBurst', 'audioSpread', 'audioDensity',
  'audioGrainStride', 'audioGrainRoll', 'audioTempo'] as const

function waveform(peaks: Float32Array) {
  let path = ''
  for (const [i, peak] of peaks.entries()) {
    const height = 15 * Math.min(1, Math.sqrt(2 * peak))
    path += `M${(i + 0.5) * 600 / peaks.length} ${16 - height}v${height * 2}`
  }
  return path
}

function peakBar(side: string, peak = 0) {
  const db = peakDb(peak)
  return html`<div role="meter" aria-label=${`${side} dry peak`} aria-valuemin="-60" aria-valuemax="6"
    aria-valuenow=${db.toFixed(1)} aria-valuetext=${db <= -60 ? 'Below −60 dB' : `${db.toFixed(1)} dBFS`}>
    <i style=${`clip-path:inset(0 ${100 * (6 - db) / 66}% 0 0)`}></i>
  </div>`
}

type Scrub = { target: HTMLElement; id: number; axis: GestureAxis; span: number }

/** Only the two displays follow the audio clock. Reading the worklet,
 * the channel meters and the figure stops independently on scroll. */
class GrainDisplay extends LitElement {
  static override properties = {
    scene: { attribute: false }, score: { attribute: false }, authored: { attribute: false }, running: { type: Boolean }, status: {},
    reader: { attribute: false }, levels: { attribute: false },
  }
  static override styles = styles
  declare score: AudioDesign
  declare authored: number
  declare scene?: object | undefined
  private readonly gestures = new SceneGesture(this)
  private readonly hands = new HeldSettings(this, this.gestures)
  declare running: boolean
  declare status: string
  declare reader?: FallsAudio['grainMeter']
  declare levels?: FallsAudio['meterLevels']
  private history: ReturnType<FallsAudio['grainMeter']>
  private peaks: ReturnType<FallsAudio['meterLevels']> | undefined
  private drag?: Scrub
  private pendingCloud = false
  private readonly meter = new VisibleMeter(this, 80,
    () => this.pendingCloud || this.running && !!((this.reader && this.score.audioGrainLive) || (this.levels && !this.status)),
    () => {
      if (this.pendingCloud) this.paint()
      this.history = this.running && this.score.audioGrainLive ? this.reader?.() : undefined
      this.peaks = this.running && !this.status ? this.levels?.('Grains') : undefined
      this.requestUpdate()
    })

  override disconnectedCallback() {
    this.finish()
    this.history = this.peaks = undefined
    super.disconnectedCallback()
  }

  protected override willUpdate() {
    if (!this.running || !this.score.audioGrainLive) this.history = undefined
    if (this.status) this.peaks = undefined
  }

  protected override updated(changes: PropertyValues<this>) {
    if (!changes.has('score')) return
    const previous = changes.get('score')
    if (!previous || cloudKeys.some((key) => this.score[key] !== previous[key])) {
      // Paint the first frame immediately. While out of view, coalesce
      // changes into one refresh when the visible meter wakes up.
      if (!previous || this.meter.shown) this.paint()
      else this.pendingCloud = true
    }
  }

  private paint() {
    this.pendingCloud = false
    const canvas = this.renderRoot.querySelector('canvas')
    if (canvas) drawCloud(canvas, this.score)
  }

  private setPosition(value: number) {
    const rounded = Math.min(100, Math.max(0, Math.round(value)))
    const audioPlayhead = this.drag ? this.drag.axis.move(rounded, this.authored) : rounded
    this.hands.move('audioPlayhead', audioPlayhead)
    if (audioPlayhead !== this.authored) emit(this, 'tune', { audioPlayhead })
  }

  private readonly finish = (event?: Event) => {
    const drag = this.drag
    if (!drag || (event instanceof PointerEvent && event.pointerId !== drag.id)) return
    delete this.drag
    this.hands.end('audioPlayhead')
    if (drag.target.hasPointerCapture(drag.id)) drag.target.releasePointerCapture(drag.id)
  }

  private scrub(event: PointerEvent, span: number) {
    if (event.type === 'pointerdown') {
      if (!event.isPrimary || event.button !== 0 || event.ctrlKey || this.drag || span >= 1) return
      const target = event.currentTarget as HTMLElement
      if (!target.getBoundingClientRect().width || !this.hands.press(event, 'audioPlayhead', this.authored)) return
      target.focus({ preventScroll: true })
      this.gestures.capture(event, this.finish)
      this.drag = { id: event.pointerId, axis: new GestureAxis(this.authored), target, span }
    }
    const drag = this.drag
    if (!drag || drag.id !== event.pointerId) return
    const rect = drag.target.getBoundingClientRect()
    if (rect.width) {
      const x = (event.clientX - rect.left) / rect.width
      // The pointer follows the slice center. Subtract half its width to get the
      // start, then divide by the distance a start can travel. At span = 1 that
      // distance vanishes, which is why pointer-down rejects a full slice.
      this.setPosition(100 * (x - drag.span / 2) / (1 - drag.span))
    }
  }

  private key(e: KeyboardEvent, full: boolean) {
    if (e.key === 'Escape' && this.drag) {
      const original = this.drag.axis.cancel(this.authored)
      this.finish()
      // Restore the exact scene value, including any fractional edit. The
      // live readout already includes the modulation that will resume.
      if (original !== this.authored) emit(this, 'tune', { audioPlayhead: original })
    } else {
      if (full || e.altKey || e.ctrlKey || e.metaKey) return
      const value = this.hands.value('audioPlayhead', this.authored)
      if (!e.key.startsWith('Arrow') && e.key !== 'Home' && e.key !== 'End') return
      if (!this.hands.key(e, 'audioPlayhead', value)) return
      switch (e.key) {
        case 'ArrowUp':
        case 'ArrowRight': this.setPosition(value + 1); break
        case 'ArrowDown':
        case 'ArrowLeft': this.setPosition(value - 1); break
        case 'Home': this.setPosition(0); break
        case 'End': this.setPosition(100); break
        default: return
      }
    }
    e.preventDefault()
    e.stopPropagation()
  }

  protected override render() {
    const s = this.score
    const live = s.audioGrainLive > 0
    const meter = this.meter.shown ? this.history : undefined
    const peaks = this.meter.shown ? this.peaks : undefined
    const ms = Math.min(s.audioGrainHistory, (meter?.seconds || 4) * 1000)
    const state = !live ? 'Field recording' : meter ? states[meter.state] : this.running ? 'Waiting' : 'Falls preview'
    const elapsed = meter?.seconds ? `${(ms / 1000).toFixed(2)} s` : ''
    const rate = grainRate(s)
    // At +12 semitones a 125 ms grain reads 250 ms of history. In a one-second
    // capture that leaves 750 ms for possible starts. Without scatter, a 25%
    // playhead covers 187.5 through 437.5 ms.
    const span = live ? Math.min(1, s.audioGrainSize * rate / ms) : 0
    const scatter = s.audioSpread / 200
    const position = s.audioPlayhead / 100
    const from = Math.max(0, position - scatter) * (1 - span)
    const to = Math.min(1, position + scatter) * (1 - span) + span
    const unavailable = meter?.state === 'unavailable'
    const blocked = unavailable ? 'Set Live waterfall to 0% for Field'
      : span === 1 ? 'Full slice · shorten Grain length' : ''
    const marker = live ? 'The bracket marks a slice before scatter and burst tuning.' : 'The line marks the selected starting point.'
    const tip = unavailable ? 'Live capture needs AudioWorklet. Set Live waterfall to zero to use the recording.'
      : blocked ? 'Shorten Grain length or increase Capture history to scrub. Frozen water may need a new capture.' : `${marker} ${scrubTip}`
    const scrub = (e: PointerEvent) => this.scrub(e, span)
    const source = live ? 'Falls history' : 'Field position'
    const label = `${source} · ${state} ${elapsed} · sample position ${s.audioPlayhead}%`
    return html`<div class="scope">
      <div class="readout">
        <b>${state}</b>${elapsed}
        <span class="status" role="status">${this.status || 'Dry peaks'}</span>
        <div class="meters" data-tip=${dryTip}>
          ${peakBar('Left', peaks?.[0])}${peakBar('Right', peaks?.[1])}
        </div>
      </div>
      <div class="plot" data-tip=${cloudTip}>
        <canvas role="img" aria-label=${`Grain window · attack ${s.audioGrainRise}% · plateau ${s.audioGrainHold}%`}
          aria-description=${cloudTip} width="1200" height="184"></canvas>
        <span>${s.audioGrainSize} ms</span><span>${rate.toFixed(2)}×</span>
      </div>
      <div class="legend">
        <span>${blocked || '↔ Drag to scrub'}</span>
        ${blocked ? nothing : html`<span>${s.audioPlayhead}% · ${s.audioReverse}% reverse</span>`}
      </div>
      <div class="scrub" role="slider" aria-label="Scrub sample" tabindex=${blocked ? -1 : 0}
        aria-valuenow=${s.audioPlayhead} aria-valuetext=${`${s.audioPlayhead}%`}
        aria-disabled=${!!blocked} aria-description=${tip} data-tip=${tip}
        @pointerdown=${blocked ? nothing : scrub} @pointermove=${scrub}
        @pointerup=${this.finish} @pointercancel=${this.finish} @lostpointercapture=${this.finish}
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.key(e, !!blocked))} @blur=${this.finish}>
        <svg viewBox="0 0 600 32" preserveAspectRatio="none" role="img" aria-label=${label}>
          <path d="M0 16H600" stroke="currentColor" opacity=".5" />
          <rect x=${600 * from} width=${600 * (to - from)} height="32" fill="url(#spread)" />
          ${meter?.seconds ? svg`<path class="trace" d=${waveform(meter.peaks)} />` : nothing}
          <defs>
            <pattern id="spread" width="8" height="8" patternUnits="userSpaceOnUse">
              <path d="M-1 1L1 -1M-1 9L9 -1M7 9L9 7" stroke="currentColor" stroke-width="3" opacity=".35"/>
            </pattern>
          </defs>
        </svg>
        <i class="bracket" style=${`left:${100 * position * (1 - span)}%;width:${100 * span}%`}></i>
      </div>
    </div>`
  }
}
customElements.define('grain-display', GrainDisplay)

class GrainFigure extends LitElement {
  private readonly referenceHz = watchTuning(this)
  static override properties = {
    score: { attribute: false }, clock: { attribute: false }, running: { type: Boolean }, pressed: { attribute: false },
  }
  static override styles = styles
  declare score: AudioDesign
  declare running: boolean
  declare pressed?: number
  declare clock?: () => number | undefined
  private readonly meter = new VisibleMeter(this, 50, () =>
    this.running && !!this.clock && !!this.score.audioGrainBurst && this.pressed === undefined)
  protected override render() {
    const s = this.score
    const { name, steps } = grainFigure(s)
    const held = this.pressed !== undefined
    const tick = this.meter.shown && this.running && !held && s.audioGrainBurst ? this.clock?.() ?? -1 : -1
    const step = Math.floor(tick / Math.round(s.audioGrainStride)) % steps.length
    const dx = 360 / steps.length
    const height = Math.max(12, ...steps.map((p) => Math.abs(p ?? 0)))
    const idle = !s.audioGrainBurst || held
    const tip = held ? 'Release the pad to return to the figure.'
      : !s.audioGrainBurst ? 'Raise Burst mix to hear this figure.' : 'The bright step follows the straight sixteenth clock. Thin lines indicate rests.'
    return html`<div class="figure" ?data-idle=${idle} data-tip=${`${name} · ${tip}`}>
      <div class="readout">
        <b>${held ? `Pad +${this.pressed}` : s.audioGrainBurst ? `${steps.length} steps` : 'Burst mix off'}</b>
        <span>${s.audioTempo} BPM · ${+(s.audioRoot * this.referenceHz() / 440).toFixed(1)} Hz</span>
      </div>
      <svg viewBox="0 0 360 40" preserveAspectRatio="none" role="img" aria-label=${`${name} · ${steps.length} steps`}>
        ${steps.map((pitch, i) => svg`<g ?data-now=${i === step}>
          <rect class="slot" x=${dx * i} width=${dx * 0.91} height="40"/>
          <rect class=${pitch == null ? 'rest' : 'note'} x=${dx * i} y=${18 - (pitch ?? 0) * 15 / height}
            width=${dx * 0.91} height=${pitch == null ? 1 : 5}/>
        </g>`)}
      </svg>
    </div>`
  }
}
customElements.define('grain-figure', GrainFigure)
