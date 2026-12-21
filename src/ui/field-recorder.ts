import { html, type PropertyDeclarations } from 'lit'
import { fieldRecordings, fieldRegion } from '../sim/field-design'
import type { FieldReader } from '../sim/field-monitor'
import { busAudible, type MeterReader } from '../sim/mixer'
import { InstrumentPanel } from './instrument-panel'
import { capsules } from './field-capsules'
import './field-screen'
import styles from './styles/field-recorder.css'

const titles = fieldRecordings.map(take => take.name)
const water = 'Tidal swell and Wave period on the Falls strip also shape the level and brightness of this loop.'

/** Playback of the scene's water recording. No input devices or transport. */
export class FieldRecorder extends InstrumentPanel {
  static override properties: PropertyDeclarations = {
    readField: { attribute: false },
    meterLevels: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare readField?: FieldReader
  declare meterLevels?: MeterReader

  private status() {
    const s = this.settings
    if (!this.running) return 'Audio off or paused'
    if (!s.audioLevel) return 'Master level at zero'
    if (s.audioMixFieldMute >= 0.5) return 'Recording strip muted'
    if (!busAudible(s, 'Field')) return 'Another strip soloed'
    if (!s.audioField) return 'Raise Field level'
    if (Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= 0.5) return 'Return soloed'
    if (s.audioMixFieldDry <= -60) {
      return Math.max(s.audioMixFieldTapeA, s.audioMixFieldTapeB) <= -60
        ? 'Dry and sends off' : 'Dry off · check sends'
    }
    return ''
  }

  private limit(event: CustomEvent) {
    const { audioFieldIn: start, audioFieldOut: end } = event.detail
    if (start >= this.settings.audioFieldOut) {
      event.stopPropagation()
      this.tune({ audioFieldIn: this.settings.audioFieldOut - 1 })
    } else if (end <= this.settings.audioFieldIn) {
      event.stopPropagation()
      this.tune({ audioFieldOut: this.settings.audioFieldIn + 1 })
    }
  }

  protected override render() {
    const s = this.settings
    const block = this.status()
    const cut = fieldRegion(s)
    return html`<div class="case">
      <div class="mount" aria-hidden="true">${capsules}</div>
      <header>
        <h2>
          <svg viewBox="0 0 38 32" fill="none" stroke="currentColor" stroke-width="3.5" aria-hidden="true">
            <path d="M2 12v8m6-13v18m6-23v28m6-21v14m6-18v22m6-16v10"/>
          </svg>
          Field recorder
        </h2>
        <span class="status" role="status" ?data-ready=${!block}>${block || 'Audio running'}</span>
      </header>
      <div class="pick">${this.indexed('audioFieldTake', 'Recording', titles)}</div>
      <field-screen .readField=${this.running ? this.readField : undefined}
        .take=${Math.round(s.audioFieldTake)} .region=${cut} .meterLevels=${this.running ? this.meterLevels : undefined}></field-screen>
      <div class="gain">${this.dial('audioField', 'Field level')}</div>
      <footer>
        <details>
          <summary data-tip="Adjust loop points and fades precisely or drag the handles on the display. Double-click a dial to restore its default.">
            Loop &amp; fades <span class="cut">${cut.start}–${cut.end}%</span>
            <span class="swell" data-tip=${water}>${s.audioSwell ? `Swell ${s.audioSwell}% · ${s.audioCycle.toFixed(1)} s` : 'Swell off'}</span>
          </summary>
          <div class="trim" @tune=${this.limit}>
            ${this.dial('audioFieldIn', 'Loop in')}
            ${this.dial('audioFieldOut', 'Loop out')}
            ${this.dial('audioFieldAttack', 'Fade in')}
            ${this.dial('audioFieldRelease', 'Fade out')}
          </div>
        </details>
      </footer>
    </div>`
  }
}
customElements.define('field-recorder', FieldRecorder)
