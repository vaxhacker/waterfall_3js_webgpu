import meterStyles from './styles/stereo-meter.css'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { MeterId, MeterReader, MeterStage } from '@waterfallsim/studio/scene/mixer'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { peakDb, sampleTogether, VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

const floor = -60
const channels = [0, 1] as const
const percent = (db: number) => (100 * (db - floor)) / (6 - floor)
const scale = html`<div class="scale" aria-hidden="true">
  ${[-60, -48, -36, -24, -12, 0].map(db =>
    html`<span style=${`left:${percent(db)}%`}>${db}</span>`)}
</div><span class="unit" aria-hidden="true">dBFS</span>`

// A reusable stereo peak meter. Read the live audio graph only while this
// view has a reader. Local animation never requests a settings-panel render.
export class StereoMeter extends LitElement {
  static override properties = {
    bus: {}, stage: {}, label: {}, reader: { attribute: false },
    graduated: { type: Boolean }, vertical: { type: Boolean },
  }
  declare bus: MeterId
  declare stage?: MeterStage
  declare label: string
  declare reader?: MeterReader
  declare graduated?: boolean
  declare vertical?: boolean
  private previous = 0
  private levels: [number, number] = [floor, floor]
  private holds: [number, number] = [floor, floor]
  private until: [number, number] = [0, 0]
  private rails: { rail: HTMLElement, fill: HTMLElement, hold: HTMLElement, value?: string }[] = []
  private paintedPeak: number | undefined
  private readout: HTMLElement | null = null
  private meter?: VisibleMeter

  static override styles = [meterStyles]
  protected override willUpdate() {
    // A desk often opens paused. Start watching the window only once a
    // reader arrives, then keep its visibility known for immediate resume.
    if (!this.reader) return
    this.meter ??= new VisibleMeter(this, 33, () => !!this.reader, () => this.tick(performance.now()), () => {
      if (this.paintedPeak === floor) return
      this.removeAttribute('data-active')
      this.paintedPeak = undefined
    }, sampleTogether)
  }
  protected override firstUpdated() {
    const element = requiredElements(this.renderRoot)
    this.rails = Array.from(element('.rows').querySelectorAll<HTMLElement>('.rail'), rail => ({
      rail, fill: element('.fill', rail), hold: element('.hold', rail),
    }))
  }
  protected override updated(changed: PropertyValues<this>) {
    this.readout = this.vertical || this.hasAttribute('compact') ? null : this.renderRoot.querySelector<HTMLElement>('.db')
    this.holds.fill(floor)
    this.previous = 0
    if (changed.has('vertical')) this.paintedPeak = undefined
    if (!this.reader && this.paintedPeak !== floor) this.tick(performance.now())
  }
  private tick(now: number) {
    // A silent pair is already in its reset position on resume.
    const first = !this.previous && this.paintedPeak !== floor
    // Five seconds at 38 dB/s exceeds the full 66 dB scale. The first reading can
    // therefore clear even a maximum level left over from the previous source.
    const elapsed = first ? 5 : (now - this.previous) / 1000
    this.previous = now
    const signal = this.reader?.(this.bus, this.stage)
    for (const i of channels) {
      const bar = this.rails[i]
      if (!bar) continue
      const { rail, fill, hold } = bar
      const db = peakDb(signal?.[i])
      const level = Math.max(db, this.levels[i] - 38 * elapsed)
      // The hold uses the entire interval that crosses the 850 ms deadline. One
      // second after a 0 dBFS peak followed by silence, the bar reaches −38 dB.
      // The marker reaches −21 with a single update, or −4.2 with ten evenly
      // spaced updates.
      const held = this.holds[i]
      if (level >= held || !signal) {
        this.holds[i] = level
        this.until[i] = now + 850
      } else if (now >= this.until[i]) this.holds[i] = Math.max(level, this.holds[i] - 21 * elapsed)
      // Most desk channels are silent. Skip identical DOM writes between samples.
      if (!first && level === this.levels[i] && held === this.holds[i]) continue
      if (first || held !== this.holds[i]) {
        const empty = 100 - percent(this.holds[i])
        hold.style.transform = this.vertical ? `translateY(${empty}%)` : `translateX(${-empty}%)`
      }
      if (!first && level === this.levels[i]) continue
      const empty = 100 - percent(level)
      fill.style.clipPath = this.vertical ? `inset(${empty}% 0 0 0)` : `inset(0 ${empty}% 0 0)`
      const value = level.toFixed(1)
      if (value !== bar.value || (level === floor) !== (this.levels[i] === floor)) {
        bar.value = value
        rail.setAttribute('aria-valuenow', value)
        rail.setAttribute('aria-valuetext', level <= floor ? 'Silent' : `${value} dBFS`)
      }
      this.levels[i] = level
    }
    const peak = Math.max(this.holds[0], this.holds[1])
    // Both channels can change under a held peak without changing the readout.
    const previous = first ? undefined : this.paintedPeak
    if (peak === previous) return
    this.paintedPeak = peak
    // Keep the small layer through the peak's decay. Silent and hidden
    // strips release it even while the rest of the console is running.
    const active = peak > floor
    if (previous === undefined || active !== (previous > floor)) this.toggleAttribute('data-active', active)
    if (this.readout) {
      const text = peak <= floor ? '−∞' : peak.toFixed(1)
      if (this.readout.textContent !== text) this.readout.textContent = text
      const hot = peak >= 0
      if (previous === undefined || hot !== (previous >= 0)) this.readout.classList.toggle('hot', hot)
    }
  }
  protected override render() {
    return guard([this.label, this.vertical, this.graduated], () => html`
      <div class="rows">
        ${['left', 'right'].map(
          (side) => html`
            <div
              class="rail"
              role="meter"
              aria-label=${`${this.label} ${side} peak`}
              aria-valuemin="-60"
              aria-valuemax="6"
              aria-valuenow="-60"
            >
              <span class="fill"></span>
              <span class="hold"></span>
            </div>
          `,
        )}
      </div>
      ${this.vertical ? nothing : html`<span class="db" aria-hidden="true">−∞</span>`}
      ${this.graduated ? scale : nothing}`)
  }
}
customElements.define('stereo-meter', StereoMeter)
