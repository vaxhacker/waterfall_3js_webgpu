import { html, nothing } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { busAudible, mixKey, mixerBuses, type SpectrumReader } from '../sim/mixer'
import type { FallsAudio } from '../sim/sound'
import {
  auxKey,
  headDials,
  resetTape,
  tapeIds,
  tapeKey,
  tapeNames,
  tapePatch,
  tapePresets,
  tapeSpeeds,
  type TapeHead,
  type TapeId,
  type TapeReturn,
} from '../sim/tape-design'
import { emit, SettingsPanel } from './fields'
import { matchesRecipe } from './recipes'
import './tape-meters'
import './channel-tone'
import './settings-details'
import styles from './styles/tape.css'

const presets = (lane: TapeId) =>
  tapePresets.map(({ patch, ...info }) => ({ ...info, patch: tapePatch(lane, patch) }))
const bank = { Tape: presets('Tape'), TapeA: presets('TapeA'), TapeB: presets('TapeB') }
const tab = { Tape: 'Master', TapeA: 'Return A', TapeB: 'Return B' }
const ipsHints = [
  'Narrow cassette sound',
  'Soft home recording',
  'Warm open reel',
  'Balanced studio recording',
  'Wide mastering pass',
]

/** One head is mounted at a time. Tab changes only change the editor.
 * The three independent audio paths belong to the cue. */
export class TapeStudio extends SettingsPanel {
  static override properties = {
    lane: {},
    running: { type: Boolean },
    spectrum: { attribute: false },
    sampleRate: { type: Number },
  }
  static override styles = [...super.styles, styles]
  declare lane: TapeId
  declare running: boolean
  declare spectrum?: SpectrumReader
  declare sampleRate?: number
  private reader?: FallsAudio['tapeMeter']

  constructor() {
    super()
    this.lane = 'Tape'
    this.compactSliders = true
  }
  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-audio', (audio: FallsAudio) => {
      this.reader = audio.tapeMeter
    })
  }

  private change(lane: TapeId) {
    this.lane = lane
    emit(this, 'select-tape', lane)
  }
  private status() {
    const s = this.settings,
      id = this.lane
    if (id === 'Tape') return s.audioTapeBypass >= 0.5 ? 'Bypassed' : !s.audioTapeMix ? 'Mix at zero' : ''
    if (s[auxKey(id, 'Mute')] >= 0.5) return 'Muted'
    if (s[auxKey(id, 'Level')] <= -60) return 'Level off'
    if (s[auxKey(id, 'Solo')] < 0.5 && Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= 0.5)
      return 'Other return soloed'
    return mixerBuses.some((b) => s[mixKey(b.id, id)] > -60 && busAudible(s, b.id)) ? '' : 'No open sends'
  }

  private selectPreset() {
    const items = bank[this.lane]
    const index = items.findIndex(({ patch }) => matchesRecipe(this.settings, patch))
    const apply = (i: number) => this.tune({ ...items[(i + items.length) % items.length]!.patch })
    const previous = () => apply(index < 0 ? -1 : index - 1)
    const selected = items[index]
    const hint =
      selected?.description ??
      'Choose the speed, valves, magnetic color and motion together. Routing stays put.'
    return html`<div class="presets">
      <button type="button" aria-label="Previous tape preset" aria-description="Apply the previous tape sound."
        @click=${previous}>‹</button>
      <select aria-label="Tape preset" data-tip=${hint} aria-description=${hint}
        @change=${(e: Event) => apply(Number((e.target as HTMLSelectElement).value))}>
        <option value="-1" disabled ?selected=${index < 0}>Choose preset</option>
        ${items.map(({ name }, i) => html`<option value=${i} .selected=${index === i}>${name}</option>`)}
      </select>
      <button type="button" aria-label="Next tape preset" aria-description="Apply the next tape sound."
        @click=${() => apply(index + 1)}>›</button>
    </div>`
  }

  private power() {
    const id = this.lane
    const key = id === 'Tape' ? 'audioTapeBypass' : auxKey(id, 'Mute')
    const on = this.settings[key] < 0.5
    const toggle = id === 'Tape' ? (on ? 'Bypass' : 'Engage') : on ? 'Mute' : 'Unmute'
    const tip =
      id === 'Tape'
        ? 'Compare with the original mix. The tape returns keep their own settings.'
        : 'Mute this entire return, including its room send. Source sends stay in place.'
    return html`<button type="button" class="power" aria-label=${toggle + ' ' + tapeNames[id]}
      aria-description=${tip} aria-pressed=${on}
      @click=${() => this.tune({ [key]: on ? 1 : 0 })}><i></i>${toggle}</button>`
  }

  private sourceSends(lane: TapeReturn) {
    const s = this.settings
    const clear = () => {
      const patch: Partial<typeof s> = {}
      for (const { id } of mixerBuses) patch[mixKey(id, lane)] = -60
      this.tune(patch)
    }
    const sources = mixerBuses.filter(
      ({ sources, id }) =>
        s[mixKey(id, lane)] > -60 ||
        sources.some((key) => s[key] > 0 && (key !== 'audioMacaw' || s.birds > 0)),
    )
    const solo = auxKey(lane, 'Solo')
    return html`<div class="sources" role="group" aria-label=${'Send to ' + tapeNames[lane]}>
      <span>Send to ${lane.slice(-1)}</span>
      ${sources.map(({ id, name }) => {
        const key = mixKey(id, lane)
        const on = s[key] > -60
        const hint = on
          ? 'Switch off this send. Fine-tune it under Source sends.'
          : 'Send at −12 dB. Use Source sends to fine-tune or modulate it.'
        return html`<button type="button" aria-pressed=${on}
          aria-label=${name + ' to ' + tapeNames[lane]} aria-description=${hint}
          @click=${() => this.tune({ [key]: on ? -60 : -12 })}>${name}${on ? ' ' + s[key].toFixed(1) : ''}</button>`
      })}
      <button type="button" aria-pressed=${s[solo] >= 0.5} aria-label=${'Solo ' + tab[lane]}
        aria-description="Listen to the soloed tape returns alone. Channel solos still choose their sources."
        @click=${() => this.tune({ [solo]: s[solo] >= 0.5 ? 0 : 1 })}>Solo</button>
      <button type="button" aria-description="Turn every source send to this return off."
        @click=${clear}>Clear sends</button>
    </div>`
  }

  private motion(key: keyof TapeHead) {
    return this.dial(tapeKey(this.lane, key), headDials.controls[key][0])
  }
  private head() {
    const id = this.lane
    const s = this.settings
    const key = tapeKey(id, 'Speed')
    const value = s[key]
    return html`
      <tape-meters .lane=${id} .running=${this.running} .status=${this.status()} .reader=${this.reader}
        .speed=${value} .pre=${s[tapeKey(id, 'TubePre')]} .post=${s[tapeKey(id, 'TubePost')]}></tape-meters>
      <div class="speed">
        <div class="stops" role="group" aria-label="Standard tape speeds">
          ${tapeSpeeds.map(
            (ips, i) => html`<button type="button" aria-label=${ips + ' IPS'}
            aria-description=${ipsHints[i] + '. Set speed without shifting the music’s key.'}
            aria-pressed=${value === ips}
            @click=${() => this.tune({ [key]: ips })}>${ips}</button>`,
          )}
        </div>
        ${this.slider(key, 'Tape speed')}
      </div>
      <div class="row tone">
        ${this.motion('TubePre')}${this.motion('Saturation')}${this.motion('Bias')}
        ${this.motion('Bump')}${this.motion('TubePost')}${this.motion('Trim')}
      </div>
      <div class="row">
        ${this.motion('Wow')}${this.motion('Flutter')}${this.motion('Warble')}
        ${this.motion('Wear')}${this.motion('Hiss')}
        ${id === 'Tape' ? this.dial('audioTapeMix', 'Tape mix') : this.dial(auxKey(id, 'Level'), 'Return level')}
      </div>
    `
  }

  private routing(id: TapeId) {
    if (id === 'Tape')
      return html`
      <div class="routing">
        ${this.slider('audioTapeBypass', 'Bypass')}
        <small>Master tape runs after the two returns and before Output EQ. Input EQ only shapes the sidechain detector.</small>
      </div>`
    return html`
      <div class="routing">
        ${this.slider(auxKey(id, 'Pan'), 'Return pan')}
        ${this.slider(auxKey(id, 'Room'), 'Room send')}
        ${this.slider(auxKey(id, 'Mute'), 'Mute')}
        ${this.slider(auxKey(id, 'Solo'), 'Solo')}
      </div>
      <settings-details heading="Return EQ">
        <channel-tone .settings=${this.settings} .pins=${this.pins}
          .strip=${{ id, name: tapeNames[id] }} .sampleRate=${this.sampleRate} .spectrum=${this.spectrum}></channel-tone>
      </settings-details>
      <settings-details heading="Source sends">
        <small>Each channel’s EQ and pan feed the fully wet return, even with Dry gain off. The return passes through Master tape and Output EQ.</small>
        <div class="routing">
          ${mixerBuses.map(({ id: bus, name }) => this.slider(mixKey(bus, id), name + ' send'))}
        </div>
      </settings-details>`
  }

  protected override render() {
    const id = this.lane
    return html`
      <div class="tabs" role="group" aria-label="Tape signal path">
        ${tapeIds.map(
          (item) => html`<button type="button" data-tape=${item} aria-pressed=${id === item}
          aria-label=${tapeNames[item]}
          aria-description=${
            item === 'Tape'
              ? 'Process the entire mix before Output EQ.'
              : 'Edit this separate wet return and choose which channels feed it.'
          }
          @click=${() => this.change(item)}>${tab[item]}</button>`,
        )}
      </div>
      ${id === 'Tape' ? nothing : this.sourceSends(id)}
      <div data-panel=${tapeNames[id]}>
        <div class="deck">
          <div class="head">
            <div class="title"><b>Cascɐdè</b> <span>Stereo tape</span></div>
            ${this.selectPreset()}
            <div class="actions">
              ${this.power()}
              <button type="button" aria-label=${'Reset ' + tapeNames[id]}
                aria-description="Restore the selected tape and its output controls. Keep all source sends."
                @click=${() => this.tune(resetTape(id))}>Reset</button>
            </div>
          </div>
          ${keyed(id, this.head())}
        </div>
        ${keyed(id, this.routing(id))}
      </div>
    `
  }
}
customElements.define('tape-studio', TapeStudio)
