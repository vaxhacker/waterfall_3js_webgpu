import { html, nothing, svg, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { echoPresets, echoTime, returnEcho, stereoEcho } from '@waterfallsim/studio/scene/return-design'
import { thirtySeconds } from '@waterfallsim/studio/ui/beat-dial'
import { gridSeconds, hasTaps, multitap, tapFields, tapGrids, tapKey, tapNumbers, type TapField, type TapNumber } from '@waterfallsim/studio/scene/multitap-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { OutputDevice } from '@waterfallsim/studio/ui/output-device'
import { PanelOutput } from '@waterfallsim/studio/ui/panel-output'
import { returnStatus } from '@waterfallsim/studio/ui/return-status'
import '@waterfallsim/studio/ui/stereo-meter'
import '@waterfallsim/studio/ui/tap-ruler'
import '@waterfallsim/studio/ui/tap-play'
import { emit } from '@waterfallsim/studio/ui/events'
import { mixerBuses, mixKey, busAudible, anySolo } from '@waterfallsim/studio/scene/mixer'
import styles from './styles/echo-device.css'

const divisions = [0, 1, 2, 3, 4, 5, 6, 7, 8]
const ticks = divisions.map(i => svg`<path d=${`M${25 + i * 44} 7v78`} />`)

/** A constant, mono strike predicts the stereo pattern before filtering
 * and tape. The separate level meter reads the actual post-fader audio. */
export class EchoDevice extends OutputDevice {
  static override styles = [...super.styles, styles]
  static override properties = { ...super.properties, live: { attribute: false } }
  declare live?: Settings
  private readonly outputs = new PanelOutput(this, () => this.live ?? this.settings)
  private tap: TapNumber = 3
  private lane: TapField = 'Level'
  private editing = false
  private inspecting: boolean | undefined

  // Search can inspect a dormant bank without changing the sound.
  inspect(field: string) {
    this.inspecting = Object.hasOwn(multitap.defaults, field) ? true
      : Object.hasOwn(stereoEcho.defaults, field) ? false : undefined
    if (this.inspecting) this.editing = true
    for (const n of tapNumbers) {
      const lane = tapFields.find(name => tapKey(n, name) === field)
      if (lane) {
        this.tap = n
        this.lane = lane
        break
      }
    }
    this.requestUpdate()
  }

  protected override willUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('settings')
    if (previous && previous.audioReturnEchoMode !== this.settings.audioReturnEchoMode)
      this.inspecting = undefined
  }

  private pattern(seconds: number) {
    const s = this.live ?? this.settings
    const cross = s.audioReturnEchoCross / 100
    const feedback = s.audioReturnEchoFeedback / 100
    let left = 1, right = 1 - 0.75 * cross
    const dots = divisions.slice(1).map(i => {
      const x = 25 + i * 44
      // Height encodes the square root of amplitude. The first right repeat at
      // full bounce gets ¼ amplitude and draws half as tall as the left.
      const a = 44 - Math.sqrt(left) * 30, b = 48 + Math.sqrt(right) * 30
      const pair = svg`<g>
        <path class="left" d=${`M${x} 44V${a}`} />
        <path class="right" d=${`M${x} 48V${b}`} />
      </g>`
      // Adding the next two amplitudes multiplies L+R by feedback. Subtracting
      // multiplies L−R by feedback × (1−2 × cross). At 50% the sides agree on the
      // second pair. Above that they take turns leading.
      const next = feedback * ((1 - cross) * left + cross * right)
      right = feedback * ((1 - cross) * right + cross * left)
      left = next
      return pair
    })
    return html`<div class="pattern">
      <div class="legend"><span>Repeat preview</span><span>8 × ${Math.round(seconds * 1000)} ms</span></div>
      <svg viewBox="0 0 400 94" role="img" aria-label="Left and right repeats for a single centre hit"
        data-tip="A mono hit before filtering and tape. Each pair shows the predicted left and right levels.">
        <g class="grid">${ticks}<path d="M25 46h360 M25 16h360 M25 76h360"/></g>
        <g class="stems">${dots}</g>
        <text x="3" y="27">L</text><text x="3" y="75">R</text>
      </svg>
    </div>`
  }

  private status(multi: boolean) {
    const s = this.live ?? this.settings
    if (s.audioReturnEchoBypass >= 0.5) return 'Bypassed'
    if ((s.audioReturnEchoMode >= 0.5) !== multi) return multi ? 'Stereo mode' : 'Multitap mode'
    if (multi && !hasTaps(s)) return 'All taps down'
    const reason = returnStatus(s, 'TapeA')
    if (multi && this.running && this.outputs.notice) return this.outputs.notice
    if (reason === 'No open sends') return multi ? 'No input send' : 'Open a send to A'
    if (reason) return reason
    if (!this.running) return 'Playback stopped'
    return this.outputs.destination ? 'Wet only' : this.outputs.muteReason('Master level 0')
  }

  private signal(multi: boolean) {
    return html`<div class="signal">
      <span>Return A · dBFS</span>
      <stereo-meter bus="TapeA" label="Return A" .reader=${this.running ? this.audio?.meterLevels : undefined}></stereo-meter>
      <strong class="status">${this.status(multi)}</strong>
    </div>`
  }

  private audition(s: Settings) {
    const reason = returnStatus(s, 'TapeA')
    const solo = anySolo(s)
    const audible = mixerBuses.filter((b) => busAudible(s, b.id, solo))
    const bus = audible.find((b) => b.sources.some((k) => s[k] > 0))
    const tune = (patch: Partial<Settings>) => emit(this, 'tune', patch)
    if (s.audioReturnEchoMode < 0.5) return nothing
    if (s.audioReturnEchoBypass >= 0.5)
      return html`<button @click=${() => tune({ audioReturnEchoBypass: 0 })}>Turn on echo</button>`
    if (reason === 'Muted') return html`<button @click=${() => tune({ audioTapeAMute: 0 })}>Unmute A</button>`
    if (reason === 'Level off')
      return html`<button @click=${() => tune({ audioTapeALevel: -9 })}>Set A to −9 dB</button>`
    if (reason === 'Other return soloed')
      return html`<button @click=${() => tune({ audioTapeASolo: 1 })}>Solo A too</button>`
    if (!hasTaps(s) || (this.running && !this.outputs.destination)) return nothing
    const send = (reason === 'No open sends' || reason === 'Sources off') && bus
      ? html`<button @click=${() => tune({ [mixKey(bus.id, 'TapeA')]: -12 })}>Send ${bus.name} to A · −12 dB</button>`
      : nothing
    const ping = this.running
      ? html`<button title="Hear a test strike through Return A without opening a send" @click=${() => {
          const audio = this.audio
          audio?.ping({ area: audio.area, mode: 'mix', track: 'TapeA', previewTaps: true })
        }}>Ping return</button>`
      : html`<button @click=${() => emit(this, 'toggle-audio', null)}>Enable sound</button>`
    return html`${ping}${send}`
  }
  private multitap() {
    const live = this.live ?? this.settings
    const read = this.running && live.audioReturnEchoBypass < 0.5 && live.audioReturnEchoMode >= 0.5
      ? this.audio?.tapMeter : undefined
    return html`<section class="chassis multi" aria-label="Return A multitap echo">
      <div class="actions">
        ${this.audition(live)}
        <button aria-expanded=${this.editing} @click=${()=>{this.editing=!this.editing;this.requestUpdate()}}>${this.editing?'Show pads':'Edit taps'}</button>
      </div>
      <tap-play ?hidden=${this.editing} .settings=${this.writtenDials} .live=${live} .scene=${this.sliderVisit} .read=${this.editing?undefined:read}></tap-play>
      ${!this.editing?this.signal(true):html`<div class="sequencer">
        <div class="screen">
          <tap-ruler .scene=${this.sliderVisit} .settings=${this.writtenDials} .live=${live}
            .read=${read} .selected=${this.tap} .lane=${this.lane}
            @tap-select=${(e: CustomEvent<TapNumber>) => { this.tap = e.detail; this.requestUpdate() }}
            @lane-select=${(e: CustomEvent<TapField>) => { this.lane = e.detail; this.requestUpdate() }}>
          </tap-ruler>
          ${this.signal(true)}
        </div>
        <div class="transport" role="group" aria-label="All taps">
          ${this.beatDial('audioReturnEchoGrid', 'Grid', tapGrids, gridSeconds(live) * 1000, live)}
          ${this.indexed('audioReturnEchoPingPong', 'Ping-pong')}
          ${this.dial('audioReturnEchoSwing', 'Swing')}
          ${this.dial('audioReturnEchoRegen', 'Feedback')}
          ${this.indexed('audioReturnEchoLoopTone', 'Tap tone')}
        </div>
      </div>
      <div class="bank" role="group" aria-label=${`Tap ${this.tap} settings`}
        data-tap-label=${`Tap ${String(this.tap).padStart(2, '0')}`}>
        ${keyed(this.tap, tapFields.map(field =>
          this.dial(tapKey(this.tap, field), field === 'Feedback' ? 'Tap feedback' : field)))}
      </div>`}
    </section>`
  }

  private stereo() {
    const s = this.live ?? this.settings
    const delay = echoTime(s)
    return html`<section class="chassis" aria-label="Return A stereo echo">
        <div class="screen">
          <div class="clock">
            <span>Delay time</span>
            <output aria-label="Total echo time">${Math.round(delay * 1000)}<small>ms</small></output>
            <span>${Math.round(s.audioTempo)} BPM · 20 ms min</span>
          </div>
          ${this.pattern(delay)}
          ${this.signal(false)}
        </div>
        <div class="bank">
          ${this.beatDial('audioReturnEchoBeats', '32nd notes', thirtySeconds, delay * 1000, s)}
          ${this.dial('audioReturnEchoMs', 'Offset')}
          ${this.dial('audioReturnEchoFeedback', 'Feedback')}
          ${this.dial('audioReturnEchoCross', 'Bounce')}
          ${this.dial('audioReturnEchoLowCut', 'Low cut')}
          ${this.dial('audioReturnEchoHighCut', 'High cut')}
        </div>
      </section>
    `
  }

  protected override render() {
    const s = this.settings
    const multi = s.audioReturnEchoMode >= 0.5
    const shown = this.inspecting ?? multi
    return html`
      <device-strip label="Echo" subject="Return A Echo" field="audioReturnEchoBypass"
        .hint=${returnEcho.advice.audioReturnEchoBypass}
        .settings=${this.base ?? s} .recipes=${echoPresets}
        @recipe-applied=${(e: CustomEvent<string>) => {
          this.inspecting = undefined
          const choice = echoPresets.find(item => item.name === e.detail)
          if (choice && 'audioReturnEchoGrid' in choice.patch) {
            const pattern = choice.patch
            this.tap = tapNumbers.find(n => pattern[tapKey(n, 'Level')] > 0) ?? 1
          }
          this.requestUpdate()
        }}>
        <div slot="modulation">${this.routing('audioReturnEchoBypass', 'Echo bypass')}</div>
        ${this.indexed('audioReturnEchoMode', 'Echo mode')}
      </device-strip>
      ${shown !== multi ? html`<div class="inspecting">
        <span>Stored ${shown ? 'Multitap' : 'Stereo'} settings. Change Echo mode to hear edits.</span>
        <button aria-description="Return to the selected mode without changing the sound."
          @click=${() => { this.inspecting = undefined; this.requestUpdate() }}>Show ${multi ? 'Multitap' : 'Stereo'}</button>
      </div>` : nothing}
      ${shown ? this.multitap() : this.stereo()}
    `
  }
}
customElements.define('echo-device', EchoDevice)
