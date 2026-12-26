import { html, LitElement, nothing } from 'lit'
import { isReturn, trackName } from '../sim/insert-design'
import type { MeterId } from '../sim/mixer-design'
import type { Settings } from '../sim/settings'
import type { FallsAudio } from '../sim/sound'
import { signalPath } from '../sim/signal-path'
import { foundation } from './foundation'
import { monitorStatus } from './monitor-status'
import { VisibleMeter } from './visible-meter'
import styles from './styles/signal-check.css'
import './audio-status'

/** Read-only. The host decides when to mount it. Never start a context here. */
export class SignalCheck extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    audio: { attribute: false }, settings: { attribute: false }, track: {}, paused: { type: Boolean },
  }
  declare audio?: Pick<FallsAudio, 'state' | 'timing' | 'meterLevels' | 'lost' | 'readField'>
  declare settings: Settings
  declare track: MeterId
  declare paused: boolean
  private snapshot?: { track: MeterId; rows: ReturnType<typeof signalPath> } | undefined
  private last = 0
  private late = 0
  private readonly meter = new VisibleMeter(this, 250, () => !!this.audio && !this.paused, () => {
    const now = performance.now()
    this.late = this.last ? Math.max(0, Math.round(now - this.last - 250)) : 0
    this.last = now
    const { audio, track } = this
    this.snapshot = audio?.state === 'running' ? { track, rows: signalPath(track, audio.meterLevels) } : undefined
    this.requestUpdate()
  }, () => { this.snapshot = undefined; this.last = this.late = 0 })

  private peak(value: number) {
    const text = !Number.isFinite(value) || value < 0 ? 'Invalid' : value === 0 ? '−∞' : (20 * Math.log10(value)).toFixed(1)
    return html`<td class=${value >= 1 || text === 'Invalid' ? 'warn' : ''}>${text}</td>`
  }
  protected override render() {
    const { audio, track, settings } = this
    const live = audio?.state === 'running' && !this.paused && this.meter.shown
    const timing = audio?.timing
    const rows = live && this.snapshot?.track === track ? this.snapshot.rows : undefined
    const reason = audio?.lost ? 'Output disconnected' : this.paused ? 'Paused' :
      audio?.state !== 'running' ? 'Playback ' + (audio?.state ?? 'off') :
      track === 'Master' || isReturn(track) ? '' : monitorStatus(settings, true, track, trackName(track))
    const field = live && track === 'Field' ? audio.readField() : undefined
    return html`<section aria-label="Signal check">
      <strong>${trackName(track)} · Signal check</strong>
      ${reason ? html`<p class="warn">${reason}</p>` : nothing}
      ${field ? html`<p>${field.state === 'loop' && field.unavailable ? 'Fallback recording' : field.state}
        · Mic room ${field.source?.room ?? 'off'}${field.source?.impulse ? ' · Scene IR' : ''}</p>` : nothing}
      ${rows ? html`<table>
        <thead><tr><th>Peak · dBFS</th><th>Left</th><th>Right</th></tr></thead>
        <tbody>${rows.map(({ name, peaks }) => html`
          <tr><th scope="row">${name}</th>${this.peak(peaks[0])}${this.peak(peaks[1])}</tr>`)}</tbody>
      </table>
      <small>Sampled peaks. Returns and Master include other strips. A hot stage can be quieter at the output.</small>` : nothing}
      <audio-status .audio=${audio} .timing=${timing} .paused=${this.paused}></audio-status>
      ${timing ? html`<p>Worklet loads failed ${timing.failedInstalls} ·
        ${timing.underrunDuration === undefined ? 'Dropouts unreported' :
          'Audio missed ' + (1000 * timing.underrunDuration).toFixed(1) + ' ms'} since start</p>` : nothing}
      ${live && this.late > 50 ? html`<small>UI update ${this.late} ms late. Audio has its own clock.</small>` : nothing}
    </section>`
  }
}
customElements.define('signal-check', SignalCheck)
