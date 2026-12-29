import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { channelIndicator } from '@waterfallsim/studio/ui/channel-indicator'
import { channelStatus } from '@waterfallsim/studio/ui/channel-status'
import { html, type PropertyDeclarations } from 'lit'
import '@waterfallsim/studio/ui/field-mic-desk'
import { fieldRecordings, fieldRegion } from '@waterfallsim/studio/scene/field-design'
import type { FieldReader } from '@waterfallsim/studio/scene/field-monitor'
import type { MeterReader } from '@waterfallsim/studio/scene/mixer'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { advice } from '@waterfallsim/studio/ui/advice'
import { recordingTrace } from '@waterfallsim/studio/ui/recording-trace'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'
import '@waterfallsim/studio/ui/face-picker'
import '@waterfallsim/studio/ui/field-screen'
import styles from './styles/field-recorder.css'

const recordings = fieldRecordings.map(({ file, name, channels }, index): FaceChoice => ({
  id: String(index), label: name, sample: recordingTrace(file),
  group: channels === 4 ? 'Quad' : 'Stereo',
}))
const water = 'Tidal swell and Wave period on the Falls strip also shape the level and brightness of this loop.'

/** Playback of the scene's water recording. No input devices or transport. */
export class FieldRecorder extends InstrumentPanel {
  static override properties: PropertyDeclarations = {
    readField: { attribute: false },
    meterLevels: { attribute: false },
    desk: { state: true },
  }
  static override styles = [...super.styles, styles]
  declare readField?: FieldReader
  declare meterLevels?: MeterReader
  private declare desk?: boolean

  protected override willUpdate() {
    // Decide once, before the first paint. A setting jump or an explicit
    // choice of Tape must survive live updates and edits to the rack.
    this.desk ??= this.own.audioFieldRigEnable >= .5 || fieldRecordings[Math.round(this.own.audioFieldTake)]?.channels === 4
  }

  openSetting(key: string) {
    this.desk = /^audioField(Mic|Rig)/.test(key)
    if (key === 'audioNightBank' || key === 'audioNightGlass') {
      void this.updateComplete.then(() => {
        const details = this.renderRoot.querySelector('details')
        if (details) details.open = true
      })
    }
  }

  private status() {
    const s = this.settings
    return channelStatus(s, this.running, 'Field', s.audioField ? '' : 'Raise Field level', 'Recording strip', this.outputs)
  }

  private limit(event: CustomEvent) {
    const { audioFieldIn: start, audioFieldOut: end } = event.detail
    if (start >= this.own.audioFieldOut) {
      event.stopPropagation()
      this.tune({ audioFieldIn: this.own.audioFieldOut - 1 })
    } else if (end <= this.own.audioFieldIn) {
      event.stopPropagation()
      this.tune({ audioFieldOut: this.own.audioFieldIn + 1 })
    }
  }

  protected override render() {
    const s = this.settings
    const block = this.status()
    const cut = fieldRegion(this.own)
    const take = Math.round(this.own.audioFieldTake)
    return html`<div class="case">
      <header>
        <h2>
          <svg viewBox="0 0 45 26" fill="none" aria-hidden="true">
            <path d="M0 22H45" stroke="#2a241e" stroke-width="3"/>
            <path d="M4 13H41" stroke="#c54916" stroke-width="12"/>
            <circle cx="12" cy="11" r="11" fill="#c54916"/>
            <circle cx="33" cy="11" r="11" fill="#c54916"/>
            <path d="M12 11H33" stroke="#2c231d" stroke-width="4.5"/>
            <circle cx="12" cy="11" r="5.6" fill="#f6eedc"/><circle cx="33" cy="11" r="5.6" fill="#f6eedc"/>
          </svg>
          ${appTitles.field}
        </h2>
        <small>FR-08</small>
        ${channelIndicator(s, 'Field', block)}
      </header>
      <nav aria-label="${appTitles.field} panels">
        <button type="button" aria-pressed=${!this.desk} @click=${() => { this.desk = false }}>Tape</button>
        <button type="button" aria-pressed=${this.desk} @click=${() => { this.desk = true }}>Microphones</button>
      </nav>
      <field-screen .scene=${this.scene} .sounding=${fieldRegion(s)} ?hidden=${this.desk} .readField=${this.running && !this.desk ? this.readField : undefined}
        .take=${take} .liveTake=${Math.round(s.audioFieldTake)} .region=${cut} .meterLevels=${this.running ? this.meterLevels : undefined}>
        <div class="gain" slot="gain">${this.dial('audioField', 'Field level')}</div>
        <div class="pick device-choice" slot="pick">
          <div class="take">
            <span data-tip=${advice.audioFieldTake}>Recording</span>
            <face-picker waveforms label="Recording" setting="audioFieldTake"
              .hint=${advice.audioFieldTake} .options=${recordings} .value=${String(take)}
              @choose=${(e: CustomEvent<string>) => this.tune({ audioFieldTake: Number(e.detail) })}>
            </face-picker>
          </div>
          ${this.routing('audioFieldTake', 'Recording')}
        </div>
      </field-screen>
      <field-mic-desk .scene=${this.scene} ?hidden=${!this.desk} .active=${this.desk} .settings=${s} .base=${this.own}
        .running=${this.running} .readField=${this.readField} .pins=${this.pins}></field-mic-desk>
      <footer>
        <details>
          <summary data-tip="Set loop points and fades or blend Night glass into the instruments. Double-click a dial to restore its default.">
            Loop &amp; fades · Night glass
            <span class="swell" data-tip=${water}>${s.audioSwell ? `Swell ${s.audioSwell}% · ${s.audioCycle.toFixed(1)} s` : 'Swell off'}</span>
          </summary>
          <div class="glass-bank">
            ${this.indexed('audioNightBank', 'Night glass bank')}
            <span>Legowelt · ${s.audioNightBank >= .5 ? 'Frog plucks, mutant drums and robot grains' : 'Metal bells, harp and ice grains'}</span>
          </div>
          <div class="trim" @tune=${this.limit}>
            ${this.dial('audioFieldIn', 'Loop in')}
            ${this.dial('audioFieldOut', 'Loop out')}
            ${this.dial('audioFieldAttack', 'Fade in')}
            ${this.dial('audioFieldRelease', 'Fade out')}
            ${this.dial('audioNightGlass', 'Night glass')}
          </div>
        </details>
      </footer>
    </div>`
  }
}
customElements.define('field-recorder', FieldRecorder)
