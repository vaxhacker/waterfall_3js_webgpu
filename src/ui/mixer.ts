import mixerSkin from './styles/mixer.css'
import mixStripStyles from './styles/mix-strip.css'
import stripStyles from './styles/mixer-common.css'
import { html, nothing } from 'lit'
import {
  anySolo,
  busAudible,
  clearSwitches,
  mixKey,
  mixerBuses,
  mixerDefaults,
  mixerPresets,
  resetStrip,
  type MeterReader,
  type SpectrumReader,
  type Strip,
} from '../sim/mixer'
import { emit, SettingsPanel } from './fields'
import { faderModes, type FaderMode } from './audio-fader'
import type { FallsAudio } from '../sim/sound'
import './recipes'
import './stereo-meter'
import './channel-tone'
import './equalizer'

// A strip can be embedded on its own. Every edit, including each compact
// switch, emits the same settings patch a pin or automation slider would.
export class MixStrip extends SettingsPanel {
  static override properties = {
    strip: { attribute: false },
    mode: {},
    selected: { type: Boolean, reflect: true },
    detailView: { type: Boolean },
    reader: { attribute: false },
    expanded: { type: Boolean },
    editingSources: { state: true },
    showTone: { state: true },
  }
  declare strip: Strip
  declare selected?: boolean
  declare detailView?: boolean
  declare mode?: FaderMode
  declare reader?: MeterReader
  declare expanded?: boolean
  declare private editingSources?: boolean
  declare private showTone?: boolean

  static override styles = [...super.styles, stripStyles, mixStripStyles]

  private gate(field: 'Mute' | 'Solo') {
    const { id, name } = this.strip
    const key = mixKey(id, field)
    const on = this.settings[key] >= 0.5
    const label = field + ' ' + name
    return html`<button
      class=${field.toLowerCase()}
      aria-pressed=${on}
      aria-label=${label}
      data-tip=${label}
      @click=${() => this.tune({ [key]: on ? 0 : 1 })}
    >
      ${field[0]}
    </button>`
  }
  protected override render() {
    const { id, name, sources } = this.strip
    const s = this.settings
    const pan = Math.round(s[mixKey(id, 'Pan')])
    const room = s[mixKey(id, 'Room')]
    const off = !sources.some((key) => s[key] > 0 && (key !== 'audioMacaw' || s.birds > 0))
    const open = busAudible(s, id)
    const status = !open
      ? s[mixKey(id, 'Mute')] >= 0.5
        ? 'Muted'
        : 'Solo excluded'
      : off
        ? 'Sources off'
        : ''
    if (this.mode) {
      const primary = sources[0]
      const level = s[mixKey(id, this.mode)]
      return html`
        <button class="name" aria-pressed=${!!this.selected} title=${'Edit ' + name + ' sources and automation'}
          aria-label=${'Select ' + name + ' channel'}
          @click=${() => emit(this, 'select-strip', this.strip)}>${name}</button>
        <stereo-meter compact .reader=${this.reader} .bus=${id} .label=${name + ' dry'}></stereo-meter>
        <audio-fader .strip=${this.strip} .mode=${this.mode} .value=${level}
          ?muted=${!open || off}></audio-fader>
        <div class="head">${this.gate('Mute')}${this.gate('Solo')}</div>
        ${
          off
            ? html`<button class="wake" title=${'Bring in ' + name + ' at 20%'}
            aria-label=${'Activate ' + name + ' source'}
            @click=${() => this.tune({ [primary]: 20 })}>+ In</button>`
            : html`<small class="active" title=${status}>${!open ? 'Muted' : 'On'}</small>`
        }
      `
    }
    return html`
      <div class="head">
        <button
          class=${open ? '' : 'muted'}
          aria-label=${'Edit ' + name + ' channel'}
          aria-controls="more"
          aria-expanded=${!!this.expanded}
          @click=${() => (this.expanded = !this.expanded)}
        >
          ${name}
        </button>
        ${this.detailView ? nothing : html`${this.gate('Mute')}${this.gate('Solo')}`}
      </div>
      <stereo-meter .reader=${this.reader} .bus=${id} .label=${name + ' dry'}></stereo-meter>
      ${this.slider(mixKey(id, 'Dry'), this.detailView ? name + ' automation' : 'Dry gain')}
      <small class="readout">
        ${status ? status + ' · ' : ''}${pan ? (pan < 0 ? 'L ' : 'R ') + Math.abs(pan) : 'Centre'} · Send
        ${room <= -60 ? 'off' : room.toFixed(1) + ' dB'}
      </small>
      <div class="more" id="more" ?hidden=${!this.expanded}>
        ${this.slider(mixKey(id, 'Pan'), 'Pan')} ${this.slider(mixKey(id, 'Room'), 'Room send')}
        <div class="grid">
          <button
            aria-label=${name + ' source levels'}
            aria-expanded=${!!this.editingSources}
            @click=${() => (this.editingSources = !this.editingSources)}
          >
            Sources
          </button>
          <button aria-label=${'Reset ' + name + ' channel'} @click=${() => this.tune(resetStrip(id))}>
            Reset strip
          </button>
        </div>
        ${
          this.editingSources
            ? html`<div class="sources">
                ${this.sliders(...sources)}
                ${id === 'Birds' && !s.birds ? html`<small>Add macaws in Voices to hear their flybys.</small>` : nothing}
              </div>`
            : nothing
        }
        ${
          this.detailView
            ? nothing
            : html`<details class="tone" @toggle=${(e: Event) => {
                this.showTone = (e.currentTarget as HTMLDetailsElement).open
              }}>
          <summary>${name} EQ</summary>
          ${this.showTone ? html`<channel-tone .settings=${s} .strip=${this.strip} .pins=${this.pins}></channel-tone>` : nothing}
        </details>`
        }
        <details>
          <summary>Automate mute and solo</summary>
          <small>Map the switches like any other slider. At 1 the switch is on.</small>
          ${this.slider(mixKey(id, 'Mute'), 'Mute')} ${this.slider(mixKey(id, 'Solo'), 'Solo')}
        </details>
      </div>
    `
  }
}
customElements.define('mix-strip', MixStrip)

class SoundMixer extends SettingsPanel {
  static override properties = {
    reader: { attribute: false },
    floating: { type: Boolean },
    audioState: {},
    paused: { type: Boolean },
    selection: { state: true },
    spectrum: { attribute: false },
    sampleRate: { type: Number },
    eqOpen: { state: true },
    mode: { state: true },
  }
  declare floating?: boolean
  declare audioState?: FallsAudio['state']
  declare paused?: boolean
  declare private selection: Strip | undefined
  declare private mode: FaderMode
  declare spectrum?: SpectrumReader
  declare sampleRate?: number
  declare private eqOpen: boolean

  constructor() {
    super()
    this.mode = 'Dry'
    this.eqOpen = true
  }
  declare reader?: MeterReader
  static override styles = [...super.styles, stripStyles, mixerSkin]
  private desk() {
    const s = this.settings
    const state = this.audioState
    const action =
      state === 'off'
        ? 'Enable audio'
        : state === 'starting'
          ? 'Cancel audio'
          : state === 'running'
            ? 'Mute audio'
            : 'Resume audio'
    const selected = this.selection
    return html`
      <div class="output">
        <button @click=${() => emit(this, 'toggle-audio', null)}>${action}</button>
        ${this.slider('audioLevel', 'Master')}
        <stereo-meter bus="Master" label="Master" .reader=${this.reader}></stereo-meter>
      </div>
      ${
        this.paused
          ? html`<small>Playback paused. Press Space to resume the scene and its sound.</small>`
          : state !== 'running' && state !== 'off'
            ? html`<small>Audio ${state}. ${state === 'starting' ? '' : 'Resume to reconnect this browser.'}</small>`
            : s.audioLevel === 0
              ? html`<small>Master volume is at zero.</small>`
              : nothing
      }
      <div class="modes">
        ${(Object.keys(faderModes) as FaderMode[]).map(
          (k) => html`<button
            aria-pressed=${this.mode === k} @click=${() => {
              this.mode = k
            }}>${faderModes[k]}</button>`,
        )}
        <button aria-expanded=${this.eqOpen} aria-controls="graph" @click=${() => {
          this.eqOpen = !this.eqOpen
        }}>EQ</button>
        <button ?disabled=${!mixerBuses.some(({ id }) => s[mixKey(id, 'Mute')] >= 0.5)} @click=${() => this.tune(clearSwitches('Mute'))}>Clear mutes</button>
        <button ?disabled=${!anySolo(s)} @click=${() => this.tune(clearSwitches('Solo'))}>Clear solos</button>
      </div>
      <div class="console" @select-strip=${(e: CustomEvent<Strip>) => {
        this.selection = this.selection === e.detail ? undefined : e.detail
        this.eqOpen = true
      }}>
        ${mixerBuses.map(
          (strip) => html`<mix-strip
          console role="group" aria-label=${strip.name + ' channel'} .strip=${strip}
          .selected=${strip === selected} .mode=${this.mode} .reader=${this.reader} .settings=${s}
        ></mix-strip>`,
        )}
      </div>
      <div id="graph" ?hidden=${!this.eqOpen}>
        ${
          this.eqOpen
            ? selected
              ? html`<channel-tone .settings=${s} .strip=${selected} .compactSliders=${true}
              .spectrum=${this.spectrum} .sampleRate=${this.sampleRate}></channel-tone>`
              : html`<eq-studio bus="audio" floating .settings=${s} .compactSliders=${true}
              .spectrum=${this.spectrum} .sampleRate=${this.sampleRate}></eq-studio>`
            : nothing
        }
      </div>
      ${
        selected
          ? html`<mix-strip class="selected-strip" detailView role="group" aria-label=${selected.name + ' details'}
        .strip=${selected} .settings=${s} .expanded=${true} .compactSliders=${true}
        .reader=${this.reader}></mix-strip>`
          : nothing
      }
      <small>${selected ? 'Select ' + selected.name + ' again for master EQ.' : 'Select a channel to shape its EQ and sources.'} Double-click a fader to reset it.</small>
    `
  }
  protected override render() {
    const s = this.settings
    if (this.floating) return this.desk()
    return html`
      <div class="title"><strong>Master output</strong><small>Peak · dBFS</small></div>
      <stereo-meter bus="Master" label="Master" .reader=${this.reader}></stereo-meter>
      <div class="legend" aria-hidden="true">
        <span>−60</span><span>−42</span><span>−24</span><span>−6</span><span>+6</span>
      </div>
      <small
        >Open a channel for pan, room send and sources. M mutes both paths. S solos one or more
        channels.</small
      >
      <div class="grid">
        <button
          ?disabled=${!mixerBuses.some(({ id }) => s[mixKey(id, 'Mute')] >= 0.5)}
          @click=${() => this.tune(clearSwitches('Mute'))}
        >
          Clear mutes
        </button>
        <button ?disabled=${!anySolo(s)} @click=${() => this.tune(clearSwitches('Solo'))}>Clear solos</button>
      </div>
      <details>
        <summary>Balances and reset</summary>
        <small
          >Choose a balance without changing instruments, switches or effects. Unity restores all faders and
          pans.</small
        >
        <recipe-buttons
          grid
          subject="Channel balances"
          .recipes=${mixerPresets}
          .settings=${s}
        ></recipe-buttons>
        <button class="replay" @click=${() => this.tune({ ...mixerDefaults })}>
          Reset mixer and switches
        </button>
      </details>
      <small
        >Channel meters show dry peaks. Room sends are independent. Fade either path to −60 dB to turn it
        off.</small
      >
      ${mixerBuses.map(
        (strip, index) => html`
          <mix-strip
            role="group"
            aria-label=${strip.name + ' channel'}
            .strip=${strip}
            .settings=${s}
            .pins=${this.pins}
            .expanded=${index === 0}
            .reader=${this.reader}
          ></mix-strip>
        `,
      )}
    `
  }
}
customElements.define('sound-mixer', SoundMixer)
