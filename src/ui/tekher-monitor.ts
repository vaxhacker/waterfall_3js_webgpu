import { html, LitElement } from 'lit'
import type { TekherDesign } from '@waterfallsim/studio/scene/tekher-design'
import { nextCollision, tekherLoopLength, tekherStep } from '@waterfallsim/studio/scene/tekher-pattern'
import type { VoiceReading } from '@waterfallsim/studio/scene/voice'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import styles from './styles/tekher-monitor.css'
import { peakDb, VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'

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
    const frozen = !!s.audioTekherLoop
    const length = tekherLoopLength(s)
    // Hold the recording still while the cursor plays through it. During
    // recording leave space for upcoming steps when the loop is short.
    const head = frozen ? step % length : step
    const from = frozen ? 0 : Math.max(0, Math.min(Math.floor(step / 16) * 16 - 16, step - length + 1))
    const start = Math.max(0, head - from + 1 - length)
    const next = nextCollision(s, live ? step + 1 : 1)
    this.step = step
    const level = reading?.level ?? 0
    const db = Math.min(0, peakDb(level))
    const marks = Array.from({ length: 32 }, (_, i) => {
      const k = from + i
      const recent = !frozen && live && k <= step
      const count = recent ? points?.find(([at]) => at === k)?.[1] ?? 0 : tekherStep(s, k).count
      const shape = !count ? '' : live && !frozen && !recent ? 'waiting' : count < 0 ? 'skip' : 'hit'
      return html`<span class=${k === head ? 'head' : ''}><i class=${shape} style=${`--n:${count}`}></i></span>`
    })
    return html`<div class="monitor" ?data-held=${frozen}>
      <div class="phase" data-tip="Next clock overlap before Gate, or the next held joint hit while frozen.">
        <strong>${live ? `Step ${head % (frozen ? length : 16) + 1}` : 'Preview'}</strong>
        ${next === undefined ? 'No overlap' : `A+B in ${next - Math.max(step, 0)}`}
      </div>
      <slot></slot>
      <div class="history" role="img" aria-label=${live ? 'Live gate events' : 'Preview of gate events'}
        data-tip=${historyHint} aria-description=${historyHint}>
        <div class="events" aria-hidden="true">
          ${marks}
          <div class="span" style=${`left:${start * 100 / 32}%;width:${length * 100 / 32}%`}></div>
        </div>
      </div>
      <div class="legend">
        <b>${frozen ? 'Held' : 'Loop'} ${length}</b>
        <span>□ Pending</span><span>∕ Skip</span><span>▮ Hit</span>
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
