import { html, LitElement, svg } from 'lit'
import { drumDials, drumLooks, drumScore, drumLanes, drumVoices, playBreak } from '../sim/break-score'
import type { Settings } from '../sim/settings'
import { SettingsPanel } from './fields'
import { foundation } from './foundation'
import './settings-details'
import './recipes'
import { VisibleMeter } from './visible-meter'
import styles from './styles/break-editor.css'

class BreakRoll extends LitElement {
  static override properties = { score: { attribute: false }, clock: { attribute: false } }
  static override styles = [...foundation, styles]
  declare score: Settings
  declare clock?: () => number
  private step = -1
  constructor() {
    super()
    new VisibleMeter(
      this,
      32,
      () => !!this.clock,
      () => {
        const next = this.clock?.() ?? -1
        if (next === this.step) return
        const previous = this.step
        this.step = next
        // The score stays fixed for two bars. Move only the playhead on a hit.
        if (next >> 5 !== previous >> 5) this.requestUpdate()
        else this.renderRoot.querySelector('.playhead')?.setAttribute('x', String(54 + 10 * (next % 32)))
      },
    )
  }
  protected override render() {
    const s = this.score
    const step = this.clock ? this.step : -1
    const start = Math.max(0, step >> 5) * 32
    const hits: ReturnType<typeof svg>[] = []
    const counts = [0, 0, 0]
    for (let i = 0; i < 32; i++) {
      playBreak(s, start + i, (voice, fraction, level) => {
        counts[voice]!++
        const offset = 54 + 10 * i
        const h = Math.min(14, Math.max(2, level * 14))
        hits.push(
          svg`<rect class=${'lane' + voice} x=${offset + 1 + fraction * 18} y=${19 + 19 * voice - h} width=${fraction ? 2 : 4} height=${h} opacity=${Math.min(1, 0.46 + level * 0.57)} rx="1"/>`,
        )
      })
    }
    const summary = drumLanes.map((lane, i) => lane.name + ' ' + counts[i]).join(', ')
    return html`<svg viewBox="0 0 377 62" role="img"
    aria-label=${drumScore(s).name + ' over two bars. ' + summary + '.'}
    data-tip="Two bars. Taller bars are louder. Clusters are doubles and rolls. The vertical line marks the sounding step.">
    ${drumVoices.map((i) => svg`<text x="6" y=${16 + 19 * i}>${drumLanes[i].name}</text>`)}
    ${Array.from({ length: 8 }, (_, i) => svg`<rect x=${54 + 40 * i} width="39" y="3" height="56" fill="currentColor" opacity=${i === 0 || i === 4 ? 0.145 : 0.062}/>`)}
    ${hits}
    <rect class="playhead" x=${54 + 10 * (step % 32)} width="9" y="2" height="58" visibility=${step < 0 ? 'hidden' : 'visible'}/>
  </svg>`
  }
}
customElements.define('break-roll', BreakRoll)

export class BreakEditor extends SettingsPanel {
  static override properties = { clock: { attribute: false } }
  static override styles = [...super.styles, styles]
  declare clock?: () => number
  protected override render() {
    const s = this.settings
    return html`
    <strong>Drum patterns</strong>
    <break-roll .score=${s} .clock=${this.clock}></break-roll>
    <recipe-buttons grid subject="drum pattern" .settings=${s} .recipes=${drumLooks} .base=${drumDials.defaults}></recipe-buttons>
    ${this.slider('audioBreakPattern', 'Pattern · ' + drumScore(s).name)}
    ${this.sliders('audioBeat', 'audioBreaks')}
    <small>Use Kick, Snare or Hi-hat on a pink dot to follow the rhythm, even with sound off.</small>
    <settings-details heading="Breaks & fills">
      ${this.sliders('audioBreakShift', 'audioBreakSeed', 'audioBreakGhost', 'audioBreakFall')}
    </settings-details>
    <settings-details heading="Kit balance">
      ${this.sliders('audioBreakKick', 'audioBreakSnare', 'audioBreakHats', 'audioBreakRate', 'audioBreakDecay')}
    </settings-details>`
  }
}
customElements.define('break-editor', BreakEditor)
