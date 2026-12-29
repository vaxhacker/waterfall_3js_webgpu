import { html, LitElement, nothing } from 'lit'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import styles from './styles/audio-status.css'

function format(seconds: number | undefined) {
  return seconds !== undefined && Number.isFinite(seconds) && seconds >= 0
    ? `${(1000 * seconds).toFixed(1)} ms` : 'Unreported'
}

class AudioStatus extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    compact: { type:Boolean }, audio: { attribute:false }, timing: { attribute:false }, paused: { type:Boolean },
  }
  declare compact: boolean
  declare audio: FallsAudio
  declare timing: FallsAudio['timing']
  declare paused: boolean

  protected override render() {
    const t = this.timing
    const state = this.paused && t ? 'Paused' : this.audio?.state ?? 'off'
    const drops = t && 'underruns' in t && typeof t.underruns === 'number' ? t.underruns : undefined
    const gaps = drops === undefined ? nothing : html`<span data-tip="Playback interruptions reported by the browser since the audio context started.">Dropouts ${drops}</span>`
    if (this.compact) {
      if (!t) return nothing
      return html`<div class="latency" aria-label="Audio latency">
        <span data-tip="Audio device output latency. Excludes input, processing and DSP lookahead.">Output ${format(t.output)}</span>
        <span data-tip="Browser processing latency.">Processing ${format(t.base)}</span>
        ${gaps}
      </div>`
    }
    return html`<section aria-label="Audio performance">
      <header><strong>Audio</strong>${gaps}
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
