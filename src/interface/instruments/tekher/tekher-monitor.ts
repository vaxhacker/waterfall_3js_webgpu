import { html, LitElement } from 'lit'
import type { TekherDesign } from '../../../simulation/instruments/tekher/tekher-design'
import { nextCollision, tekherStep } from '../../../simulation/instruments/tekher/tekher-pattern'
import type { VoiceReading } from '../../../simulation/sound/voice'
import { foundation } from '../../controls/foundation'
import styles from './tekher-monitor.css'
import { VisibleMeter } from '../../controls/visible-meter'

const historyHint = 'The strip shows 32 shared sixteenths. An outline is a future candidate. A slash marks a skip. Filled bars count strikes. Preview simulates a gate pass.'
const peakHint = 'Peak of either ear at the source, before mixer mute, solo, fader and effects.'

/** Poll only the read-only strip. Clock lanes, dials and exact editors
 * never refresh because of a meter reading or a new gate event. */
class TekherMonitor extends LitElement {
  static override properties = {
    settings: { attribute: false }, running: { type: Boolean }, reader: { attribute: false },
    position: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare settings: TekherDesign
  declare running: boolean
  declare reader?: () => VoiceReading | undefined
  declare position: (step: number) => void
  private readonly meter = new VisibleMeter(this, 60, () => !!this.running)
  private step = -1

  protected override updated() {
    this.position(this.step)
  }

  protected override render() {
    const s = this.settings
    const reading = this.meter.shown && this.running ? this.reader?.() : undefined
    const points = reading?.points
    const step = points?.at(-1)?.[0] ?? -1
    const live = step >= 0
    const from = live ? Math.max(0, Math.floor(step / 16) * 16 - 16) : 0
    const next = nextCollision(s, live ? step + 1 : 1)
    this.step = step
    const level = reading?.level ?? 0
    const db = Math.max(-60, 20 * Math.log10(level))
    const marks = Array.from({ length: 32 }, (_, i) => {
      const k = from + i
      const recent = live && k <= step
      const count = recent ? points?.find(([at]) => at === k)?.[1] ?? 0 : tekherStep(s, k).count
      const shape = !count ? '' : live && !recent ? 'waiting' : count < 0 ? 'skip' : 'hit'
      return html`<span class=${k === step ? 'head' : ''}><i class=${shape} style=${`--n:${count}`}></i></span>`
    })
    return html`<div class="monitor">
      <div class="phase" data-tip="Steps until the two counters next fire together, before Gate. Preview counts from step zero.">
        <strong>${live ? `Step ${step % 16 + 1}` : 'Preview'}</strong>
        ${next === undefined ? 'No overlap' : `A+B in ${next - Math.max(step, 0)}`}
      </div>
      <div class="history" role="img" aria-label=${live ? 'Live gate events' : 'Preview of gate events'}
        data-tip=${historyHint} aria-description=${historyHint}>
        <div class="events" aria-hidden="true">${marks}</div>
        <div class="legend">
          <b>Gate</b><span>□ Pending</span><span>∕ Skip</span><span>▮ Hit</span>
        </div>
      </div>
      <div class="peak" role="meter" aria-label="Source peak" aria-valuemin="-60" aria-valuemax="0"
        aria-valuenow=${db.toFixed(1)} aria-description=${peakHint} data-tip=${peakHint}>
        <div>Peak <strong>${db > -60 ? db.toFixed(1) : '−∞'} dB</strong></div>
        <div class="bar" style=${`--power:${(60 + db) / 60 * 100}%`}></div>
      </div>
    </div>`
  }
}
customElements.define('tekher-monitor', TekherMonitor)
