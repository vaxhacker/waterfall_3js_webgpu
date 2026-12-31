import { html, nothing, svg } from 'lit'
import { areaPresets, areaReverb, echoKeys } from '@waterfallsim/studio/scene/environmental-design'
import { deviceKeys, isReturn, localPatch, trackName, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { insertBlock } from '@waterfallsim/studio/ui/channel-status'
import { irModes, liveProgram, reverbAdvice, reverbDefaults, reverbPresets, rooms, type ReverbSettings } from '@waterfallsim/studio/scene/reverb-design'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import type { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import '@waterfallsim/studio/ui/environmental'
import { emit, type Field, SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { PanelOutput } from '@waterfallsim/studio/ui/panel-output'
import type { Recipe } from '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/device-strip'
import type { Bus } from '@waterfallsim/studio/scene/mixer'
import { fedProperty, returnStatus } from '@waterfallsim/studio/ui/return-status'
import { RackConnection } from '@waterfallsim/studio/ui/rack-audio'
import '@waterfallsim/studio/ui/reverb-scope'
import { tankNames, tankNotes } from '@waterfallsim/studio/scene/vintage-room-design'
import { valveBank } from '@waterfallsim/studio/ui/valve-bank'
import chassis from './styles/valve-bank.css'
import { tankDrawing, visibleTank } from '@waterfallsim/studio/ui/tank-drawing'
import styles from './styles/reverb-device.css'

type RoomKey = keyof ReverbSettings
type Frame = ReverbSettings & { audioTempo: number }
export const reverbKeys = Object.keys(reverbDefaults) as RoomKey[]
export const areaKeys = Object.keys(areaReverb.defaults) as (keyof typeof areaReverb.defaults)[]

const spaces = Array.from(new Set(rooms.map((room) => room.group)), (group) => ({
  group,
  choices: rooms.map((room, index) => ({ ...room, index })).filter((room) => room.group === group),
}))

const digital = spaces.find(({ group }) => group === '1980s digital')?.choices ?? []
const digitalBank = `${digital[0]?.index}–${digital.at(-1)?.index}`

// Return B owns the original keys. Every optional insert gets its own
// addresses, including on Return B itself. Recipes always leave Mix intact.
const banks = new Map<TrackId | undefined, Recipe[]>()
function programs(track?: TrackId) {
  let bank = banks.get(track)
  if (bank) return bank
  const recall = (patch: Partial<ReverbSettings>) =>
    track ? localPatch(track, { ...patch, audioReverbBypass: 0 }) : { ...patch, audioReturnReverbBypass: 0 }
  bank = [
    ...Object.entries(reverbPresets).map(([name, patch]) => {
      const space = rooms[patch.audioRoom]!
      return {
        name,
        patch: recall(patch),
        group: patch.audioTankModel ? 'Vintage spaces' : space.program || space.group === '1980s digital' ? space.group : 'Impulse responses',
        description: patch.audioTankModel ? tankNotes[patch.audioTankModel]! : space.program ? space.description
          : `Powers on ${space.name} with ${patch.audioTail} s tail extension. Resets scene reflections.`,
      }
    }),
    ...Object.entries(areaPresets).map(([name, patch]) => ({
      name,
      patch: recall(patch),
      group: 'Scene reflections',
      description: 'Sets scene timing and surfaces. Keeps the impulse and modulation rate.',
    })),
  ]
  banks.set(track, bank)
  return bank
}

// Two seven-segment digits identify the saved impulse, even at 100% Area.
const segments = ['M3 2h9', 'M13 4v8', 'M13 15v8', 'M3 25h9', 'M2 15v8', 'M2 4v8', 'M3 13.5h9']
const numerals = [63, 6, 91, 79, 102, 109, 125, 7, 127, 111].map((mask) =>
  segments.map((d, i) => svg`<path d=${d} opacity=${mask & (1 << i) ? 1 : 0.09}/>`),
)

// The return and inserts can share a visit, and the same rack element can
// follow several visits. Remember the last blend at each authored address.
const blends = new WeakMap<object, Map<Field, number>>()


export class ReverbDevice extends SettingsPanel {
  static override styles = [...super.styles, styles, chassis]
  static override properties = {
    enabled: { type: Boolean },
    paused: { type: Boolean },
    fed: fedProperty,
    authored: { attribute: false },
    track: {},
    inspecting: { state: true },
  }
  declare enabled?: boolean
  declare paused?: boolean
  /** See returnStatus. */
  declare fed?: readonly Bus[] | undefined
  declare track?: TrackId
  declare authored?: Settings
  declare private inspecting: Field | undefined
  private readonly outputs = new PanelOutput(this)
  private chain?: Sidechain
  // Only a rack can override the silent scene preview. Master
  // follows the shared output while returns and inserts follow their deck.
  private readonly rack = new RackConnection(this, RackConnection.nearest)
  private readonly readValves = () => this.rack.current?.roomValves?.(this.track)
  private readonly readArea = (local?: Frame) => {
    const deck = this.track === 'Master' ? undefined : this.rack.current
    const world = deck?.area ?? this.chain?.area
    return local ? world?.forReverb(local) : world
  }

  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-chain', (chain: Sidechain) => {
      this.chain = chain
    })
  }

  private get base() {
    return this.authored ?? this.chain?.base?.() ?? this.settings
  }
  protected override get writtenDials() { return this.base }
  private key(key: RoomKey) {
    return this.track ? deviceKeys(this.track)[key] : key
  }
  private get bypass() {
    return this.track ? deviceKeys(this.track).audioReverbBypass : 'audioReturnReverbBypass'
  }
  private frame(): Frame {
    if (!this.track) return this.settings
    const keys = deviceKeys(this.track)
    const frame = { audioTempo: this.settings.audioTempo } as Frame
    for (const key of reverbKeys) frame[key] = this.settings[keys[key]]
    return frame
  }
  private knob(key: RoomKey, label: string) {
    return this.dial(this.key(key), label)
  }

  /** Search reveals a dormant setting without changing the sound. */
  inspect(field?: Field) {
    const active =
      field === this.key('audioRoom')
        ? this.base[this.key('audioArea')] < 100
        : field === this.key('audioWanderRate')
          ? this.base[this.key('audioWander')] > 0
          : this.base[this.key('audioArea')] > 0
    this.inspecting = active && !String(field).includes('IR') ? undefined : field
  }
  private toggleArea() {
    const key = this.key('audioArea')
    const amount = this.base[key]
    const visit = this.editVisit ?? this
    if (amount > 0) {
      const saved = blends.get(visit) ?? new Map<Field, number>()
      saved.set(key, amount)
      blends.set(visit, saved)
    }
    this.tune({ [key]: amount > 0 ? 0 : blends.get(visit)?.get(key) ?? 100 })
  }

  private space(s: Frame) {
    const key = this.key('audioRoom')
    const index = Math.round(this.base[key])
    const room = rooms[index]
    const parked = !!visibleTank(s) && s.audioTankBlend === 100
    const show = this.base[this.key('audioArea')] < 100 || this.inspecting === key
    return html`<div class="programs">
      <div class="register">
        <svg aria-hidden="true" viewBox="0 0 34 27" width="47" height="37" stroke="currentColor" stroke-width="2.5">
          ${numerals[Math.floor(index / 10)]}
          <g transform="translate(18)">${numerals[index % 10]}</g>
        </svg>
        <div><strong>${show && !parked ? 'Reverb space' : 'Saved impulse'}</strong>
        <small>${parked ? 'Lower Tank blend' : room?.group}</small></div>
      </div>
      ${
        show
          ? html`
        <select id="space" data-setting=${key} aria-label="Reverb space"
          aria-description=${`Choose an impulse or network. At 100% tank, lower Tank blend to hear it. Spaces ${digitalBank} are 1980s digital programs. ${reverbAdvice.audioRoom}`}
          @change=${(event: Event) => {
            const audioRoom = Number((event.currentTarget as HTMLSelectElement).value)
            if (audioRoom !== this.base[key]) this.tune({ [key]: audioRoom })
          }}>
          ${spaces.map(
            ({ group, choices }) => html`<optgroup label=${group}>
            ${choices.map(
              ({ name, index: id, description }) => html`
              <option value=${id} .selected=${index === id} title=${description}>${id} · ${name}</option>
            `,
            )}
          </optgroup>`,
          )}
        </select>
        ${this.routing(key, 'Reverb space')}`
          : html`<div class="inactive">
          <strong>${room?.name}</strong>Lower Area blend to hear it.
        </div>`
      }
    </div>`
  }

  private output() {
    const on = this.base[this.key('audioArea')] > 0
    return html`<div class="output">
      <div class="pair">
        ${this.knob('audioArea', 'Area blend')}
        ${
          this.track
            ? this.dial(deviceKeys(this.track).audioReverbMix, 'Reverb mix')
            : html`<div class="fixed"><span>Return B</span><b>100%</b>Wet</div>`
        }
      </div>
      <button type="button" class="toggle" aria-label="Use scene reflections"
        aria-pressed=${on} @click=${this.toggleArea}
        aria-description="Switch to the scene acoustics below or restore the selected space. Keeps the last active area blend.">
        Scene reflections <b>${on ? 'On' : 'Off'}</b>
      </button>
    </div>`
  }

  private feedback(s: Frame) {
    const id = this.track
    const live = this.settings
    const room = rooms[Math.round(s.audioRoom)]
    const route =
      live[this.bypass] >= 0.5
        ? 'Bypassed'
        : id && !live[deviceKeys(id).audioReverbMix]
          ? 'Mix at zero'
          : !id || isReturn(id)
            ? returnStatus(live, id ?? 'TapeB', this.fed)
            : insertBlock(live, id)
    const warning = !this.outputs.destination
      ? this.outputs.muteReason('Raise Master level')
      : this.paused
        ? 'Playback paused'
        : !this.enabled
          ? 'Sound off · enable in Mixer'
          : undefined
    const status = route || (id ? trackName(id) + ' · Insert' : 'Return B · Reverb')
    return html`<div class="feedback">
      <span class="signal" ?data-warning=${!!warning || !!route}>${warning ?? status}</span>
      <span>${
        s.audioArea >= 100
          ? this.inspecting === this.key('audioRoom')
            ? 'Scene only. Lower Area blend to hear the selected impulse.'
            : 'Scene only · use the echo map below to hear each reflection.'
          : visibleTank(s)
            ? `${tankNames[Math.round(s.audioTankModel)]} · ${Math.round(s.audioTankBlend)}% tank${s.audioTankBlend < 100 ? ' + ' + room?.name : ''}${s.audioArea ? ' + scene' : ''}`
            : `${s.audioArea > 0 ? room?.program ? 'Network + scene' : 'Impulse + scene' : room?.program ? 'Live network' : room?.file ? 'Measured' : 'Synthesized'} · ${room?.description ?? 'Select a reverb space.'}`
      }</span>
    </div>`
  }

  private fader(key: RoomKey, label: string) {
    const field = this.key(key)
    const [, low, high] = controls[field]
    const position = (this.settings[field] - low) / (high - low)
    return html`<div class="rail" style=${`--position:${position}`}>${this.dial(field, label)}</div>`
  }

  private tank(s: Frame) {
    const model = Math.round(s.audioTankModel)
    const status = s.audioArea >= 100 ? 'Scene only · lower Area blend to hear the tank.'
      : model && !s.audioTankBlend ? 'Raise Tank blend to hear this vintage space.'
      : model && typeof AudioWorkletNode === 'undefined' ? 'AudioWorklet unavailable · playing the selected impulse.'
      : !model && liveProgram(s) ? 'The selected live network is active. Choose a vintage space to blend it in.'
      : tankNotes[model]
    return html`<section class="tanks" aria-label="Vintage spaces">
      <h3>Vintage spaces <span>${status}</span></h3>
      <div class="selection">
        <div class="diagram">${tankDrawing(model)}<b>${tankNames[model]}</b></div>
        ${this.indexed(this.key('audioTankModel'), 'Vintage space')}
        <div class="four">
          ${this.knob('audioTankBlend', 'Tank blend')}
          ${this.knob('audioTankDecay', 'Tank decay')}
          ${this.knob('audioTankDark', 'Darkness')}
          ${this.knob('audioTankMotion', 'Motion')}
        </div>
      </div>
      ${valveBank([{ label: 'SEND', model: s.audioTankValve, drive: s.audioTankGrid }], s.audioTankCathode, s.audioTankSag,
        this.enabled && !this.paused && this.settings[this.bypass] < .5 && visibleTank(s) ? this.readValves : undefined,
        this.indexed(this.key('audioTankValve'), 'Valve'),
        this.knob('audioTankGrid', 'Grid'), this.knob('audioTankCathode', 'Cathode'), this.knob('audioTankSag', 'Sag'))}
    </section>`
  }

  private controls(s: Frame) {
    const wander = this.base[this.key('audioWander')]
    return html`<div class="controls">
      <section class="reflections" aria-label="Reflections">
        <h3>Reflections <span>Tail up to 60 s</span></h3>
        <div class="four">
          ${this.fader('audioSize', 'Room size')}
          ${this.fader('audioTail', liveProgram(s) ? 'Decay' : 'Tail extension')}
          ${this.fader('audioEarly', 'Early reflections')}
          ${this.fader('audioDiffusion', 'Diffusion')}
        </div>
      </section>
      <section aria-label="Stereo">
        <h3>Stereo</h3>
        <div class="pair">
          ${this.fader('audioWidth', 'Width')}
          ${this.fader('audioStereoOffset', 'Stereo offset')}
        </div>
      </section>
      <section class="time" aria-label="Pre-delay">
        <h3>Pre-delay <span>${Math.round(this.settings.audioTempo)} BPM</span></h3>
        <div class="pair">
          ${this.knob('audioPredelay', 'Pre-delay')}
          ${this.beatStrip(this.key('audioDelayBeats'), 'Beat delay')}
        </div>
      </section>
      <section aria-label="Tone">
        <h3>Tone</h3>
        <div class="pair">
          ${this.knob('audioLowCut', 'Low cut')}
          ${this.knob('audioDamping', 'Cutoff')}
        </div>
      </section>
      <section class="motion" aria-label="Tail modulation">
        <h3>Motion</h3>
        <div class="pair">
          ${this.knob('audioWander', 'Mod depth')}
          ${
            wander || this.inspecting === this.key('audioWanderRate')
              ? html`<div>${this.knob('audioWanderRate', 'Modulation rate')}
                ${!wander ? html`<small>Raise Mod depth to hear the rate.</small>` : nothing}</div>`
              : html`<div class="inactive">
              <svg width="58" height="16" viewBox="0 0 58 16" aria-hidden="true">
                <path d="M1 8q7-13 14 0t14 0t14 0t14 0" fill="none" stroke="currentColor" stroke-width="2"/>
              </svg>
              Raise Mod depth to set the rate.
            </div>`
          }
        </div>
      </section>
    </div>`
  }

  private evolving(s: Frame) {
    const mode = Math.round(s.audioIRMode)
    const show = !!mode || reverbKeys.some(k => k.startsWith('audioIR') && this.key(k) === this.inspecting)
    const menu = (key: 'audioIRMode' | 'audioIRTarget', choices: readonly string[]) => {
      const field = this.key(key), label = controls[key][0]
      return html`<div class="ir-menu">
        <label>${label}
          <select data-setting=${field} aria-label=${label} data-tip=${reverbAdvice[key]}
            @change=${(e: Event) => this.tune({ [field]: Number((e.currentTarget as HTMLSelectElement).value) })}>
            ${choices.map((name, i) => html`<option value=${i} .selected=${i === Math.round(s[key])}>${name}</option>`)}
          </select>
        </label>${this.routing(field, label)}
      </div>`
    }
    const latch = (key: 'audioIRHold' | 'audioIRFreeze') => {
      const field = this.key(key), label = controls[key][0]
      return html`<div class="ir-switch">
        <button class="toggle" data-setting=${field} aria-pressed=${s[key] >= .5}
          aria-label=${label} data-tip=${reverbAdvice[key]} aria-description=${reverbAdvice[key]}
          @click=${() => this.tune({ [field]: this.base[field] >= .5 ? 0 : 1 })}>
          ${label} <b>${s[key] >= .5 ? 'On' : 'Off'}</b>
        </button>${this.routing(field, label)}
      </div>`
    }
    return html`<section class="ir" aria-label="Evolving convolution">
      ${menu('audioIRMode', irModes)}
      ${show ? html`
        ${mode !== 2 || this.inspecting === this.key('audioIRTarget')
          ? menu('audioIRTarget', rooms.slice(0, 20).map(r => r.name)) : nothing}
        ${mode === 2 || this.inspecting === this.key('audioIRHold') ? latch('audioIRHold') : nothing}
        ${latch('audioIRFreeze')}
        <div class="ir-controls">
          ${this.knob('audioIRMorph', 'IR morph')}
          ${this.knob('audioIRPosition', 'IR position')}
          ${this.knob('audioIRGrain', 'IR granulation')}
        </div>
        <small>${!mode ? 'Select a source to hear these settings.' : s.audioArea >= 100
          ? 'Lower Area blend to hear the rooms.' : mode === 2
            ? 'B uses 0.5 s of this input. Hold keeps it until release. Audio is temporary.'
            : 'Map a slow LFO to IR morph to move between A and B.'}</small>
      ` : html`<small>Blend a second space or capture this input.</small>`}
    </section>`
  }

  private scene(s: Frame) {
    const active = this.base[this.key('audioArea')] > 0
    if (!active && !areaKeys.some((key) => this.key(key) === this.inspecting && key !== 'audioArea')) return nothing
    const sliders = (...keys: RoomKey[]) => keys.map((key) => this.slider(this.key(key), controls[key][0]))
    return html`<section class="scene" aria-label="Area acoustics">
      <h3>Area acoustics <span>${
        s.audioArea ? 'Reflections follow the scene geometry.' : 'Raise Area blend to hear scene reflections.'
      }</span></h3>
      <div class="geometry">
        ${
          active
            ? html`<environmental-meter .readArea=${this.readArea} .visit=${this.editVisit}
                .local=${this.track ? s : undefined}></environmental-meter>`
            : nothing
        }
        <div class="placement">
          <div class="four">
            ${this.knob('audioListen', 'Camera listening')}
            ${this.knob('audioImmersion', 'Listening depth')}
            ${this.knob('audioAbsorb', 'Surface loss')}
            ${this.knob('audioScatter', 'Area scatter')}
          </div>
          <section aria-label="Place source">
            <h3>Place source</h3>
            <div class="sliders">${sliders('audioSourceX', 'audioSourceY', 'audioSourceZ')}</div>
          </section>
          <section aria-label="Reflection levels">
            <h3>Reflection levels</h3>
            <div class="sliders">${sliders(...echoKeys)}</div>
          </section>
        </div>
      </div>
    </section>`
  }

  protected override render() {
    const s = this.frame()
    const title = this.track ? 'Reverb insert' : 'Reverb'
    const owner = this.track ? trackName(this.track) : 'Return B'
    return html`<div class="rack">
      <div class="plate">
        <svg aria-hidden="true" width="37" height="16" viewBox="0 0 37 16">
          <path fill="currentColor" d="M0 16 7 0H13L6 16ZM9 16 16 0H22L15 16ZM18 16 25 0H31L24 16Z"/>
        </svg>
        Stereo reverb
        <b class="family" ?data-active=${s.audioArea < 100 && (!visibleTank(s) || s.audioTankBlend < 100) && rooms[Math.round(s.audioRoom)]?.group === '1980s digital'}
          data-tip=${`Reverb space · ${digital.map(room => room.index + ' ' + room.name).join(' · ')}`}>
          1980s digital · ${digitalBank}
        </b>
        <span>${owner} · ${this.track ? 'Insert' : 'Wet return'}</span>
      </div>
      <device-strip .label=${title} .field=${this.bypass}
        .hint=${`Turn ${title} on or off for ${owner}.`}
        .subject=${title} .recipes=${programs(this.track)} .settings=${this.base}>
        <div slot="modulation">${this.routing(this.bypass, 'Reverb bypass')}</div>
      </device-strip>
      <div class="console">
        ${this.space(s)}
        <reverb-scope .settings=${s} .local=${!!this.track} .readArea=${this.readArea}></reverb-scope>
        ${this.output()}
      </div>
      ${this.feedback(s)}
      ${this.tank(s)}
      ${this.controls(s)}
      ${this.evolving(s)}
      ${this.scene(s)}
    </div>`
  }
}
customElements.define('reverb-device', ReverbDevice)
