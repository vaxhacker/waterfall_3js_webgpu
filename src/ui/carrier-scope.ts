import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, svg } from 'lit'
import { carrierDepth, type Carrier } from '@waterfallsim/studio/scene/carrier'
import type { MeterReader } from '@waterfallsim/studio/scene/mixer'
import { optics, sector } from '@waterfallsim/studio/ui/carrier-optics'
import { emit } from '@waterfallsim/studio/ui/events'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { harmonicDrag } from '@waterfallsim/studio/ui/harmonic-drag'
import { position, noteName } from '@waterfallsim/studio/ui/carrier-tuning'
import { peakDb as db, VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/carrier-scope.css'

const beatPeriod = (hz: number) => !hz ? 'Unison' : hz > 1 ? `${Math.round(1000 / hz)} ms` : `${Number((1 / hz).toFixed(2))} s`

const ticks = Array.from({ length: 12 }, (_, i) => svg`<path transform=${`rotate(${51.6 - 103.2 * i / 11})`}
  d=${i === 10 ? 'M114 0h7' : 'M114 0h3'}/>`)

function meter(side: number, peak: number) {
  const level = db(peak)
  const ear = side < 0 ? 'Left' : 'Right'
  return svg`<g transform=${`scale(${side} 1)`} role="meter" aria-label=${`${ear} dry peak`}
      aria-valuemin="-60" aria-valuemax="6" aria-valuenow=${level.toFixed(1)}
      aria-valuetext=${level <= -60 ? 'Silent' : `${level.toFixed(1)} dBFS`}>
    <g stroke="currentColor" opacity=".7">${ticks}</g>
    <path class="rail" d="M68 86A110 110 0 0 0 68 -86"/>
    <path class="peak" d="M68 86A110 110 0 0 0 68 -86"
      pathLength="66" stroke-dasharray=${`${level + 60} 66`} />
  </g>`
}

const scopeTip = 'Drag across the flower for pitch, up for richer overtones. Pitch eases toward octaves and fifths of the shared root. Shift for fine control. Arrow keys also work. Escape cancels.'
const pairTip = 'Target frequencies before glide and sweep. The beat period is the time for the two tones to line up again. Lower Spread to hear their pulses together.'

/** Animation is a preview of the beat and sweep rates, never an audio
 * clock. Only the outer meters use measured samples from the Carrier bus. */
class CarrierScope extends ScenePart {
  static override properties = {
    base: { attribute: false },
    pair: { attribute: false }, root: { type: Number }, status: {}, reader: { attribute: false },
  }
  static override styles = styles
  declare pair: Carrier
  declare base?: Carrier
  private get written() { return this.base ?? this.pair }
  declare root?: number
  declare status: string
  declare reader?: MeterReader
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly redraw = () => this.requestUpdate()
  private readonly meter = new VisibleMeter(this, 50, () => !this.status && !!this.reader && !this.motion.matches, () => this.tick())
  private peaks: ReturnType<MeterReader> | undefined
  private last = 0
  private beat = 0
  private sweep = 0
  private pitch = 0

  private gesture: {
    target: SVGSVGElement
    id: number
    x: number
    y: number
    span: number
    fine: number
    pitch: (step:number)=>number
    hz: GestureAxis
    blend: GestureAxis
  } | undefined

  private change(pitch:number, blend:number, event?:PointerEvent|KeyboardEvent) {
    const patch: Partial<Carrier> = {}
    if (pitch !== this.written.audioCarrierHz) patch.audioCarrierHz = pitch
    if (blend !== this.written.audioCarrierBlend) patch.audioCarrierBlend = blend
    for (const key of ['audioCarrierHz', 'audioCarrierBlend'] as const) {
      const value = patch[key]
      if (value === undefined) continue
      if (event && !this.hands.begin(event, key, this.written[key])) return
      this.hands.move(key, value)
    }
    if (Object.keys(patch).length) emit(this,'tune',patch)
  }

  private press(event: PointerEvent) {
    if (this.gesture || !event.isPrimary || event.button !== 0) return
    const target = event.currentTarget as SVGSVGElement
    const rect = target.getBoundingClientRect()
    const span = Math.min(rect.width, rect.height * 256/232)
    if (span <= 0) return
    const { audioCarrierHz, audioCarrierBlend } = this.written
    this.gesture = {
      target, span, id:event.pointerId, x:event.clientX, y:event.clientY, fine:event.shiftKey ? .12 : 1,
      hz: new GestureAxis(audioCarrierHz), blend: new GestureAxis(audioCarrierBlend), pitch:harmonicDrag(audioCarrierHz,this.root ?? 110),
    }
    target.focus({preventScroll:true})
    this.gestures.capture(event, () => this.finish())
    event.preventDefault()
    window.addEventListener('blur',this.finish)
    this.requestUpdate()
  }

  private move(event: PointerEvent) {
    const drag=this.gesture
    if (!drag || drag.id !== event.pointerId) return
    const x=event.clientX-drag.x, y=drag.y-event.clientY
    const scale=drag.fine/drag.span
    const hz = drag.pitch((Math.abs(x)<2 ? 0 : x) * scale * 24)
    const blend=drag.blend.start+(Math.abs(y)<2 ? 0 : Math.round(y*scale*172))
    this.change(drag.hz.move(hz, this.written.audioCarrierHz),
      drag.blend.move(Math.min(100, Math.max(0, blend)), this.written.audioCarrierBlend), event)
  }

  private readonly finish = (event?: Event) => {
    const drag=this.gesture
    if (!drag || (event instanceof PointerEvent && event.pointerId !== drag.id)) return
    this.hands.end('audioCarrierHz')
    this.hands.end('audioCarrierBlend')
    this.gesture=undefined
    window.removeEventListener('blur', this.finish)
    if (drag.target.hasPointerCapture(drag.id)) drag.target.releasePointerCapture(drag.id)
    if (event?.type === 'pointercancel' || event instanceof KeyboardEvent)
      this.change(drag.hz.cancel(this.written.audioCarrierHz), drag.blend.cancel(this.written.audioCarrierBlend))
    this.requestUpdate()
  }

  private key(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    if (this.gesture && event.key === 'Escape') {
      this.finish(event)
    } else if (!this.gesture && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)) {
      const sign = event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : -1
      const {audioCarrierHz: hz, audioCarrierBlend: blend} = this.written
      if (event.key === 'ArrowUp' || event.key === 'ArrowDown')
        this.change(hz,Math.max(0,Math.min(100,blend+sign*(event.shiftKey?1:5))), event)
      else this.change(harmonicDrag(hz,this.root ?? 110)(sign*(event.shiftKey?.1:1)), blend, event)
    } else return
    event.stopPropagation()
    event.preventDefault()
  }

  override connectedCallback() {
    super.connectedCallback()
    this.motion.addEventListener('change', this.redraw)
  }

  override disconnectedCallback() {
    this.finish()
    this.motion.removeEventListener('change', this.redraw)
    this.peaks = undefined
    super.disconnectedCallback()
  }

  // Only read the analyser on the meter's own timer. Modulation can
  // replace the panel settings much more often than its 20 Hz cadence.
  private tick() {
    const now = performance.now()
    const dt = this.last && now - this.last < 200 ? (now - this.last) / 1000 : 0
    this.last = now
    this.peaks = this.reader?.('Carrier')
    const { audioCarrierOffset: offset, audioCarrierHz: target, audioCarrierGlide: glide } = this.pair
    // Echo the source's pitch smoothing on visible edits. Reopening the
    // window starts at the current target, without simulating a new attack.
    // Each update multiplies the remaining pitch error by exp(−4.6 dt/glide). The
    // factors multiply across frames. After one glide time exp(−4.6) ≈ .01005
    // remains, since ln(100) ≈ 4.605.
    this.pitch = dt && glide ? target + (this.pitch - target) * Math.exp(-dt * 4.6 / glide) : target
    // Keep fast detunings legible without high-rate flashes.
    // An 8 Hz difference still reads as a 125 ms beat. Only the animation slows to
    // a 500 ms period.
    this.beat = offset ? (this.beat + dt * Math.min(2, offset)) % 1 : 0
    this.sweep = (this.sweep + dt / this.pair.audioCarrierCycle) % 1
    this.requestUpdate()
  }

  protected override render() {
    const s = this.pair
    const { audioCarrierHz: hz, audioCarrierOffset: offset } = s
    const peaks = this.meter.shown && !this.status && !this.motion.matches ? this.peaks : undefined
    const { centre, amount } = carrierDepth(s.audioCarrierSweep)
    const sweep = peaks ? centre + amount * Math.sin(this.sweep * 2 * Math.PI) : 1
    const radius = .89 + Math.log2(sweep) * .065
    const blend = s.audioCarrierBlend / 100
    const angle = (position(peaks ? this.pitch : hz) - .5) * sector * .88
    const turn = (peaks ? this.beat : Math.sqrt(offset / 32) * .78) * sector
    const energy = peaks ? (db(Math.max(...peaks)) + 60) / 66 : 0
    const state = this.status || (this.motion.matches ? 'Reduced motion'
      : !peaks ? 'Preview' : db(Math.max(...peaks)) <= -60 ? 'Dry below −60 dB' : 'Dry · dBFS')
    return html`
      <div class="pair" data-tip=${pairTip}>
        <span class="first">Tone I<b>${hz.toFixed(1)} <i>Hz</i></b></span>
        <span>Beat<b>${beatPeriod(offset)}</b></span>
        <span class="second">Tone II<b>${(hz + offset).toFixed(1)} <i>Hz</i></b></span>
      </div>
      <svg viewBox="-128 -116 256 232" role="group" aria-label="Two-tone preview and dry peaks"
        tabindex="0" aria-description=${scopeTip} data-tip=${scopeTip}
        @pointerdown=${this.press} @pointermove=${this.move} @pointerup=${this.finish}
        @lostpointercapture=${this.finish} @pointercancel=${this.finish} @keydown=${inputDispatcher.focused(this.key)}
        ?data-grabbed=${!!this.gesture}>
        <rect x="-128" y="-116" width="256" height="232" fill="transparent" stroke="none"/>
        ${optics}
        ${[-1, 1].map((side, i) => svg`
          <g class=${i ? 'second' : 'first'}>
            <g class="flower" stroke=${i ? 'url(#flame)' : 'url(#prism)'}
              transform=${`translate(${side * s.audioCarrierWidth * .105} 0) scale(${radius}) rotate(${angle + (i ? sector / 2 + turn : 0)})`}>
              <use href="#flower"/>
              <use class="harmonics" href="#overtone" opacity=${blend}
                transform=${`rotate(${sector / 2}) scale(${.48 + blend * .32})`}/>
            </g>
            ${meter(side, peaks?.[i] ?? 0)}
          </g>`)}
        <circle r="23" fill="#130926" stroke="none" opacity=".75"/>
        <use href="#corona" transform=${`rotate(${angle - turn})`}/>
        <circle r=${29 + energy * 16} fill="url(#heart)" stroke="none"/>
        <g class="axes" aria-hidden="true">
          <path d="M-28 0H-18M28 0H18M0 -28V-18M0 28V18M-23 -4L-28 0 -23 4M23 -4L28 0 23 4M-4 -23L0 -28 4 -23M-4 23L0 28 4 23"/>
        </g>
        <path class="star" d="M0 -13Q1 -1 15 0Q1 1 0 13Q-1 1 -15 0Q-1-1 0 -13"/>
      </svg>
      <div class="status">
        <span class="first">L ${peaks ? db(peaks[0]).toFixed(1) : ''}</span>
        <b>${this.gesture ? `${noteName(hz)} · Overtone ${Math.round(blend*100)}%` : state}</b>
        <span class="second">${peaks ? db(peaks[1]).toFixed(1) : ''} R</span>
      </div>
    `
  }
}
customElements.define('carrier-scope', CarrierScope)
