/** The curve of FUMAR0LE with a handle for each vent. Sideways moves the
 * frequency, up and down the peak. */
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, type PropertyValues } from 'lit'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { ventCurve, ventHz, ventPlace, type CurveDials, type VentFrame } from '@waterfallsim/studio/scene/fumarole-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { InsertPad } from '@waterfallsim/studio/ui/insert-pad'
import { clamp } from '@waterfallsim/studio/ui/motion-pad'
import { drawVents, peakDb, plotSpan, plotX, plotY, Steam, type VentView } from '@waterfallsim/studio/ui/vent-scene'
import style from './styles/vent-lens.css'

type Vent = 0 | 1
const letters = ['A', 'B'] as const
const count = 241
const frequencies = Array.from({ length: count }, (_, i) => ventHz(i / (count - 1)))
/** How many places to each side share one step of the spectrum. At the bottom a
 * step is wide, and would stand there as a stair. */
// On the log axis i ≈ 240 ln(f/20) / ln(1000). A 12 Hz neighborhood therefore
// spans roughly 240 × 12 / (f ln(1000)) positions to either side. The integer
// radius is 20 at 20 Hz, 2 at 200 Hz and 0 at 2 kHz.
const stair = Int16Array.from(frequencies, hz => Math.min(20, 12 / hz * count / Math.log(1000)))

export const hertz = (hz: number) => hz >= 10000 ? (hz / 1000).toFixed(1) + ' kHz' : Math.round(hz) + ' Hz'

class VentLens extends InsertPad {
  static override styles = [...super.styles, style]
  static override properties = { ...super.properties, rate: { type: Number }, hear: { attribute: false } }
  declare rate: number
  /** Fills the levels along the scale. False while nothing runs. */
  declare hear: (bins: Float32Array) => boolean
  protected readonly label = 'FUMAR0LE curve'
  protected readonly help = 'Drag a vent sideways for its frequency and up for its peak. Arrow keys do the same. Hold Shift for fine steps.'
  protected override get interval() { return 33 }
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly repaint = () => this.requestUpdate()
  private readonly steam = new Steam()
  private readonly bins = new Float32Array(count)
  private readonly warmth = [0, 0]
  private readonly view = {
    middle: new Float32Array(count), left: new Float32Array(count), right: new Float32Array(count),
    heat: new Float32Array(count), apart: false,
  }
  private picked: Vent = 0
  private readonly separation: [number, number] = [0, 0]

  private source: Float32Array | undefined

  constructor() {
    super()
    // Keep the device status current without animating or opening the spectrum analyser.
    new VisibleMeter(this, 200, () => this.active && this.reduced.matches, () => this.sample())
  }

  private resetHeat(source?: Float32Array) {
    this.source = source
    this.steam.clear()
    this.warmth.fill(0)
    this.view.heat.fill(0)
    // A new live source has already supplied its first spectrum.
    if (!source) this.bins.fill(0)
  }
  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.repaint)
  }
  override disconnectedCallback() {
    this.reduced.removeEventListener('change', this.repaint)
    this.resetHeat()
    this.steam.valley.release()
    super.disconnectedCallback()
  }
  private keysOf(vent: Vent) {
    const keys = this.keys, letter = letters[vent]
    return { shape: keys[`audioVentShape${letter}`], hz: keys[`audioVentHz${letter}`], peak: keys[`audioVentPeak${letter}`] }
  }
  /** This strip's dials under the names the curve knows. */
  private get frame() {
    const s = this.shown, k = this.keys
    return {
      audioVentShapeA: s[k.audioVentShapeA], audioVentHzA: s[k.audioVentHzA], audioVentPeakA: s[k.audioVentPeakA],
      audioVentShapeB: s[k.audioVentShapeB], audioVentHzB: s[k.audioVentHzB], audioVentPeakB: s[k.audioVentPeakB],
      audioVentRoute: s[k.audioVentRoute], audioVentSpread: s[k.audioVentSpread], audioVentMix: s[k.audioVentMix],
    } satisfies CurveDials & Partial<VentFrame>
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    if (changed.has('scene') || changed.has('track') || (this.source && (!this.active || this.reduced.matches))) this.resetHeat()
  }
  protected override watch() { return this.active && !this.reduced.matches }
  protected override draw(c: CanvasRenderingContext2D, w: number, h: number, dirty: boolean) {
    const calm = this.reduced.matches
    if (!dirty && calm) return
    const frame = this.frame, { view } = this
    const reading = this.active && !calm ? this.sample() : undefined
    const values = reading?.state === 'active' ? reading.values : undefined
    const moving = !!values?.[0]
    // Left and right of each vent, from the sound itself while it runs.
    const spread = 2 ** (frame.audioVentSpread / 2)
    const hz = moving ? [values[0]!, values[1]!, values[2]!, values[3]!]
      : [frame.audioVentHzA / spread, frame.audioVentHzA * spread, frame.audioVentHzB / spread, frame.audioVentHzB * spread]
    const middle = [Math.sqrt(hz[0]! * hz[1]!), Math.sqrt(hz[2]! * hz[3]!)] as const
    ventCurve(frame, middle, frequencies, this.rate, view.middle)
    view.apart = Math.abs(frame.audioVentSpread) > .08
    if (view.apart) {
      ventCurve(frame, [hz[0]!, hz[2]!], frequencies, this.rate, view.left)
      ventCurve(frame, [hz[1]!, hz[3]!], frequencies, this.rate, view.right)
    }

    const heard = moving && this.hear(this.bins)
    const source = heard ? values : undefined
    if (source !== this.source) this.resetHeat(source)
    for (let i = 0; i < count; i++) {
      let goal = 0
      if (heard) {
        const first = Math.max(0, i - stair[i]!), last = Math.min(count - 1, i + stair[i]!)
        for (let j = first; j <= last; j++) goal += this.bins[j]!
        goal /= last - first + 1
      }
      // A constant target leaves 60% of the gap after each rising update and 86%
      // on the way down. These are fractions per repaint, so the decay in seconds
      // depends on how often this view draws.
      view.heat[i] = calm ? 0 : view.heat[i]! + (goal - view.heat[i]!) * (goal > view.heat[i]! ? .4 : .14)
    }
    const vents = [0, 1].map(vent => {
      const place = ventPlace(middle[vent]!), at = Math.round(clamp(place, 0, 1) * (count - 1))
      let near = 0
      for (let i = Math.max(0, at - 9); i <= Math.min(count - 1, at + 9); i++) near = Math.max(near, view.heat[i]!)
      this.warmth[vent] = this.warmth[vent]! + (clamp((near - .2) * 1.9, 0, 1) - this.warmth[vent]!) * .08
      return [place, ventPlace(hz[2 * vent]!), ventPlace(hz[2 * vent + 1]!)] as const
    })
    const open = [Math.round(frame.audioVentShapeA) > 0, Math.round(frame.audioVentShapeB) > 0]
    const steam = this.warmth.map((warmth, vent) => open[vent] ? warmth : 0)
    drawVents(c, w, h, { ...view, vents, open, steam } satisfies VentView, this.steam, performance.now(), ventPlace)

    const handles = this.handles
    const center = (vent: Vent) => {
      const { hz, peak } = this.keysOf(vent)
      return { x: plotX(ventPlace(this.shown[hz]), w), y: plotY(peakDb(this.shown[peak]), h) }
    }
    // Keep any initial separation under the finger for the whole drag.
    // Only the buttons move. The curve and deltas use the true settings.
    const other = this.picked === 0 ? 1 : 0
    const fixed = center(this.picked), free = center(other)
    if (this.dragging) fixed.x = clamp(fixed.x + this.separation[this.picked], 20, w - 20)
    else this.separation[this.picked] = 0
    let shift = 0
    if (Math.abs(fixed.x - free.x) < 48 && Math.abs(fixed.y - free.y) < 48) {
      const right = free.x > fixed.x || (free.x === fixed.x && other === 1)
      shift = fixed.x - free.x + (fixed.x < 68 || (fixed.x <= w - 68 && right) ? 48 : -48)
    }
    this.separation[other] = shift
    handles.item(this.picked).style.transform = `translate(${fixed.x}px, ${fixed.y}px)`
    handles.item(other).style.transform = `translate(${free.x + shift}px, ${free.y}px)`
    this.readout(middle.map((now, i) => open[i] ? `${i + 1}  ${hertz(now)}` : '').filter(Boolean).join('     '))
  }
  private get handles() { return this.renderRoot.querySelectorAll<HTMLButtonElement>('button') }

  private grab(vent: Vent, event: PointerEvent) {
    if (this.dragging || !event.isPrimary || event.button || event.ctrlKey) return
    this.picked = vent
    this.start(event)
    this.handles[vent]?.focus({ preventScroll: true })
  }
  protected override stop(event?: PointerEvent | KeyboardEvent) {
    const shifted = this.dragging && this.separation[this.picked]
    super.stop(event)
    if (shifted && !this.dragging) this.requestUpdate()
  }
  /** A press beside the handles takes the nearer one, and does not move it yet. */
  private readonly press = (event: PointerEvent) => {
    const box = this.getBoundingClientRect(), x = (event.clientX - box.left) / box.width * this.clientWidth
    const far = ([0, 1] as const).map(vent => Math.abs(x - plotX(ventPlace(this.settings[this.keysOf(vent).hz]), this.clientWidth)))
    this.grab(far[1]! < far[0]! ? 1 : 0, event)
  }
  protected override drag(x: number, y: number, w: number, h: number) {
    const { track } = this, { hz, peak } = this.keysOf(this.picked)
    const from = this.settings[hz], height = this.settings[peak], { across, up } = plotSpan(w, h)
    return (px: number, py: number) => {
      if (track !== this.track) return
      const patch: Partial<Settings> = {}
      const next = px === x ? from : Math.round(ventHz(ventPlace(from) + (px - x) / across))
      const rise = py === y ? height : Math.round(clamp(height + 100 * (y - py) / up, 0, 100))
      if (next !== this.settings[hz]) patch[hz] = next
      if (rise !== this.settings[peak]) patch[peak] = rise
      return Object.keys(patch).length ? patch : undefined
    }
  }
  protected override nudge(dx: number, dy: number) {
    const { hz, peak } = this.keysOf(this.picked), from = this.settings[hz]
    if (!dx) return { [peak]: clamp(this.settings[peak] + (Math.abs(dy) < 1 ? Math.sign(dy) : dy * 5), 0, 100) }
    // A semitone, and at least one step.
    const next = Math.round(from * 2 ** (dx / 12))
    return { [hz]: clamp(next === from ? from + Math.sign(dx) : next, 20, 20000) }
  }
  protected override render() {
    const s = this.settings
    return html`<canvas role="img" aria-label=${this.label} aria-describedby="feedback"
        @pointerdown=${this.press} @pointermove=${this.move} @pointerup=${this.stop}
        @pointercancel=${this.stop} @lostpointercapture=${this.stop}></canvas>
      ${([0, 1] as const).map(vent => {
        const { shape, hz, peak } = this.keysOf(vent)
        return html`<button type="button" class=${'vent' + (vent + 1)} ?data-off=${Math.round(s[shape]) === 0}
          aria-roledescription="XY control" aria-label=${`Vent ${vent + 1}, ${hertz(s[hz])}, peak ${Math.round(s[peak])}%`}
          aria-description=${this.help} data-tip=${this.help}
          @pointerdown=${(event: PointerEvent) => this.grab(vent, event)}
          @pointermove=${this.move} @pointerup=${this.stop}
          @pointercancel=${this.stop} @lostpointercapture=${this.stop}
          @focus=${() => { this.picked = vent }}
          @keydown=${inputDispatcher.focused(this.key)}>${vent + 1}</button>`
      })}
      <span id="feedback"></span>`
  }
}
customElements.define('vent-lens', VentLens)
