import { html, LitElement, nothing } from 'lit'
import type { FallsAudio } from '../sim/sound'
import { foundation } from './foundation'
import styles from './styles/audio-status.css'

function format(seconds: number | undefined) {
  return seconds !== undefined && Number.isFinite(seconds) && seconds >= 0
    ? `${(1000 * seconds).toFixed(1)} ms` : 'Unreported'
}

class AudioStatus extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    audio: { attribute:false }, timing: { attribute:false }, paused: { type:Boolean },
  }
  declare audio: FallsAudio
  declare timing: FallsAudio['timing']
  declare paused: boolean

  protected override render() {
    const t = this.timing
    const state = this.paused && t ? 'Paused' : this.audio?.state ?? 'off'
    return html`<section aria-label="Audio performance">
      <header><strong>Audio</strong>
        <span>${state}${t ? ' · '+ (t.rate/1000) + ' kHz' : ''}</span></header>
      ${t ? html`<dl>
        <div data-tip="Browser estimate for moving sound out of the Web Audio graph.">
          <dt>Processing</dt><dd>${format(t.base)}</dd>
        </div>
        <div data-tip="Estimated time between the browser's output and the audio device.">
          <dt>Output</dt><dd>${format(t.output)}</dd>
        </div>
        <div data-tip=${`Strip ${format(t.sources)} + returns ${format(t.returns)} + Master ${format(t.master)}. Excludes external input, reverb, echo and the device.`}>
          <dt>Lookahead</dt><dd>${format(t.sources+t.returns+t.master)}</dd>
        </div>
      </dl>
      ${t.worklets ? nothing : html`<small>AudioWorklet unavailable. Glue and tape processing are bypassed.</small>`}`
       : html`<small>Enable sound to see timing and sample rate.</small>`}
    </section>`
  }
}
customElements.define('audio-status',AudioStatus)
