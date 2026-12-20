import { html, nothing } from 'lit'
import { areaPresets, areaReverb, echoKeys } from '../sim/environmental-design'
import { anySolo, busAudible, mixerBuses, mixKey } from '../sim/mixer'
import { reverbAdvice, reverbDefaults, reverbPresets, rooms, type ReverbSettings } from '../sim/reverb-design'
import type { Settings } from '../sim/settings'
import type { Sidechain } from '../sim/sidechain'
import { auxKey, tapeReturns } from '../sim/tape-design'
import './environmental'
import { emit, type Field, SettingsPanel } from './fields'
import './device-strip'
import { returnStatus } from './return-status'
import './reverb-scope'
import styles from './styles/reverb-device.css'

export const reverbKeys = Object.keys(reverbDefaults) as (keyof ReverbSettings)[]
export const areaKeys = Object.keys(areaReverb.defaults) as (keyof typeof areaReverb.defaults)[]

const spaces = Array.from(new Set(rooms.map((room) => room.group)), (group) => ({
  group,
  choices: rooms.map((room, index) => ({ ...room, index })).filter((room) => room.group === group),
}))

// Area recipes preserve the current IR and modulation rate. Convolution
// recipes include all the scene defaults. Keep those scopes distinct.
const programs = [
  ...Object.entries(reverbPresets).map(([name, patch]) => ({
    name, patch: { ...patch, audioReturnReverbBypass: 0 }, group: 'Impulse responses',
    description: `${rooms[patch.audioRoom]?.name ?? 'Impulse'} · ${patch.audioReverb}% mix · ${patch.audioTail} s tail. Resets scene reflections.`,
  })),
  ...Object.entries(areaPresets).map(([name, patch]) => ({
    name, patch: { ...patch, audioReturnReverbBypass: 0 }, group: 'Scene reflections',
    description: `Scene only · ${patch.audioReverb}% mix. Sets timing and surfaces. Keeps the impulse and modulation rate.`,
  })),
]

// This counts available routes, independent of dry gain and source level.
// The strip meters remain the authority on signal activity.
function roomSends(s: Settings) {
  const solo = anySolo(s)
  const sources = mixerBuses.filter(({ id }) => busAudible(s, id, solo))
  const returnsOnly = tapeReturns.some((id) => s[auxKey(id, 'Solo')] >= 0.5)
  const direct = returnsOnly ? 0 : sources.filter(({ id }) => s[mixKey(id, 'Room')] > -60).length
  const returns = tapeReturns.filter((lane) =>
    s[auxKey(lane, 'Room')] > -60 && s[auxKey(lane, 'Mute')] < 0.5 && s[auxKey(lane, 'Level')] > -60 &&
    (!returnsOnly || s[auxKey(lane, 'Solo')] >= 0.5) && sources.some(({ id }) => s[mixKey(id, lane)] > -60),
  )
  return direct + returns.length
}

export class ReverbDevice extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    enabled: { type: Boolean },
    paused: { type: Boolean },
    inspecting: { state: true },
  }
  declare enabled?: boolean
  declare paused?: boolean
  declare private inspecting: Field | undefined
  private previousArea = 100
  private chain?: Sidechain

  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-chain', (chain: Sidechain) => {
      this.chain = chain
    })
  }

  /** Search can show a dormant parameter without changing how it sounds. */
  inspect(field?: Field) {
    const s = this.base
    const active = field === 'audioRoom' ? s.audioArea < 100
      : field === 'audioWanderRate' ? s.audioWander > 0
      : s.audioArea > 0
    this.inspecting = active ? undefined : field
  }

  // Automation may cross zero without changing the authored switch or
  // replacing the value recalled on the next press.
  private get base() {
    return this.chain?.base?.() ?? this.settings
  }
  private toggleArea() {
    const amount = this.base.audioArea
    if (amount > 0) this.previousArea = amount
    this.tune({ audioArea: amount > 0 ? 0 : this.previousArea })
  }

  private space() {
    const index = Math.round(this.settings.audioRoom)
    const room = rooms[index]
    return html`<div class="programs">
      ${this.base.audioArea < 100 || this.inspecting === 'audioRoom' ? html`
      <div class="space">
      <label for="space">Reverb space <span>${room?.group}</span></label>
      <select id="space" data-setting="audioRoom" aria-label="Reverb space"
        aria-description=${`Change the impulse immediately. ${reverbAdvice.audioRoom}`}
        @change=${(event: Event) => {
          const audioRoom = Number((event.currentTarget as HTMLSelectElement).value)
          if (audioRoom !== this.base.audioRoom) this.tune({ audioRoom })
        }}>
        ${spaces.map(({ group, choices }) => html`<optgroup label=${group}>
          ${choices.map(({ name, index: id, description }) => html`
            <option value=${id} .selected=${index === id} title=${description}>${id} · ${name}</option>
          `)}
        </optgroup>`)}
      </select>
      ${this.routing('audioRoom', 'Reverb space')}
      </div>` : html`<div class="space inactive">
        <span>Saved impulse</span>
        <strong>${room?.name}</strong>
        <span>Lower Area blend to hear it.</span>
      </div>`}
    </div>`
  }

  private output() {
    const on = this.base.audioArea > 0
    return html`<div class="output">
      <div class="pair">
        ${this.dial('audioReverb', 'Reverb mix')}
        ${this.dial('audioArea', 'Area blend')}
      </div>
      <button type="button" class="toggle with-switch" aria-label="Use scene reflections"
        aria-pressed=${on} @click=${this.toggleArea}
        aria-description="Switch to the scene acoustics below or restore the impulse alone. Keeps the last active area blend.">
        <span class="switch"></span>Scene reflections <b>${on ? 'On' : 'Off'}</b>
      </button>
    </div>`
  }

  private feedback() {
    const s = this.settings
    const sends = roomSends(s)
    const room = rooms[Math.round(s.audioRoom)]
    const route = s.audioReturnReverbBypass >= 0.5 ? 'Bypassed' : returnStatus(s, 'TapeB')
    const warning = !s.audioLevel ? 'Raise Master level'
      : this.paused ? 'Playback paused'
      : !this.enabled ? 'Sound off · enable in Mixer'
      : undefined
    const shared = !s.audioReverb ? 'Dry Room' : !sends ? 'No Room sends'
      : `${sends} open Room ${sends === 1 ? 'send' : 'sends'}`
    const status = `B · ${route || 'Wet only'}  /  ${shared}`
    return html`<div class="feedback">
      <span class="signal" ?data-warning=${!!warning || !!route && (!s.audioReverb || !sends)}>
        ${warning ?? status}
      </span>
      <span>${s.audioArea >= 100
        ? this.inspecting === 'audioRoom'
          ? 'Scene only. Lower Area blend to hear the selected impulse.'
          : 'Scene only · use the echo map below to hear each reflection.'
        : `${s.audioArea > 0 ? 'Impulse + scene' : room?.file ? 'Measured' : 'Synthesized'} · ${room?.description ?? 'Select a reverb space.'}`}</span>
    </div>`
  }

  private controls() {
    const s = this.settings
    return html`<div class="controls">
      <section class="reflections" aria-label="Reflections">
        <h3>Reflections <span>Tail up to 60 s</span></h3>
        <div class="four">
          ${this.dial('audioSize', 'Room size')}
          ${this.dial('audioTail', 'Tail extension')}
          ${this.dial('audioEarly', 'Early reflections')}
          ${this.dial('audioDiffusion', 'Diffusion')}
        </div>
      </section>
      <section aria-label="Stereo">
        <h3>Stereo</h3>
        <div class="pair">
          ${this.dial('audioWidth', 'Width')}
          ${this.dial('audioStereoOffset', 'Stereo offset')}
        </div>
      </section>
      <section class="time" aria-label="Pre-delay">
        <h3>Pre-delay <span>1/32 at ${Math.round(s.audioTempo)} BPM</span></h3>
        <div class="pair">
          ${this.dial('audioPredelay', 'Pre-delay')}
          ${this.dial('audioDelayBeats', '32nd notes')}
        </div>
      </section>
      <section class="tone" aria-label="Tone">
        <h3>Tone</h3>
        <div class="pair">
          ${this.dial('audioLowCut', 'Low cut')}
          ${this.dial('audioDamping', 'Cutoff')}
        </div>
      </section>
      <section class="motion" aria-label="Tail modulation">
        <h3>Motion</h3>
        <div class="pair">
          ${this.dial('audioWander', 'Mod depth')}
          ${this.base.audioWander || this.inspecting === 'audioWanderRate'
            ? html`<div>${this.dial('audioWanderRate', 'Modulation rate')}
                ${!this.base.audioWander ? html`<small>Raise Mod depth to hear the rate.</small>` : nothing}</div>`
            : html`<div class="inactive">
              <svg width="58" height="16" viewBox="0 0 58 16" aria-hidden="true">
                <path d="M1 8q7-13 14 0t14 0t14 0t14 0" fill="none" stroke="currentColor" stroke-width="2"/>
              </svg>
              Raise Mod depth to set the rate.
            </div>`}
        </div>
      </section>
    </div>`
  }

  private scene() {
    const active = this.base.audioArea > 0
    if (!active && !areaKeys.some((key) => key === this.inspecting && key !== 'audioArea')) return nothing
    return html`<section class="scene" aria-label="Area acoustics">
      <h3>Area acoustics <span>${this.settings.audioArea
        ? 'Reflections follow the scene geometry.'
        : 'Raise Area blend to hear scene reflections.'}</span></h3>
      <div class="geometry">
        ${active ? html`<environmental-meter room .enabled=${this.enabled}></environmental-meter>` : nothing}
        <div class="placement">
          <div class="four">
            ${this.dial('audioListen', 'Camera listening')}
            ${this.dial('audioImmersion', 'Listening depth')}
            ${this.dial('audioAbsorb', 'Surface loss')}
            ${this.dial('audioScatter', 'Area scatter')}
          </div>
          <section aria-label="Place source">
            <h3>Place source</h3>
            <div class="sliders">${this.sliders('audioSourceX', 'audioSourceY', 'audioSourceZ')}</div>
          </section>
          <section aria-label="Reflection levels">
            <h3>Reflection levels</h3>
            <div class="sliders">${this.sliders(...echoKeys)}</div>
          </section>
        </div>
      </div>
    </section>`
  }

  protected override render() {
    return html`<device-strip label="Reverb" field="audioReturnReverbBypass" .enabled=${this.settings.audioReturnReverbBypass < 0.5}
      hint="Turn reverb on or off for Return B. The separate Room sends keep their space and balance."
      subject="Reverb" .recipes=${programs} .settings=${this.base}
      @power-change=${(e: CustomEvent<boolean>) => this.tune({ audioReturnReverbBypass: +!e.detail })}>
      <div slot="modulation">${this.routing('audioReturnReverbBypass', 'Reverb bypass')}</div>
      <small class="scope">Return B is fully wet. Space and timing also shape Room sends. Reverb mix sets the Room balance.</small>
    </device-strip>
    <div class="rack">
      <div class="console">
        ${this.space()}
        <reverb-scope .settings=${this.settings} .chain=${this.chain}></reverb-scope>
        ${this.output()}
      </div>
      ${this.feedback()}
      ${this.controls()}
      ${this.scene()}
    </div>`
  }
}
customElements.define('reverb-device', ReverbDevice)
