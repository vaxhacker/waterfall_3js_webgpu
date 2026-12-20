import { html, type PropertyDeclarations } from 'lit'
import type { FieldReader } from '../sim/field-monitor'
import { busAudible, type MeterReader } from '../sim/mixer'
import { InstrumentPanel } from './instrument-panel'
import { capsules } from './field-capsules'
import './field-screen'
import styles from './styles/field-recorder.css'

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
      return Math.max(s.audioMixFieldRoom, s.audioMixFieldTapeA, s.audioMixFieldTapeB) <= -60
        ? 'Dry and sends off' : 'Dry off · check sends'
    }
    return ''
  }

  protected override render() {
    const s = this.settings
    const block = this.status()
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
      <field-screen .readField=${this.running ? this.readField : undefined}
        .meterLevels=${this.running ? this.meterLevels : undefined}></field-screen>
      <div class="gain">${this.dial('audioField', 'Field level')}</div>
      <footer>
        <span>Field level mixes in a loop of recorded water.</span>
        <span class="swell" data-tip=${water}>${s.audioSwell ? `Swell ${s.audioSwell}% · ${s.audioCycle.toFixed(1)} s` : 'Swell off'}</span>
      </footer>
    </div>`
  }
}
customElements.define('field-recorder', FieldRecorder)
