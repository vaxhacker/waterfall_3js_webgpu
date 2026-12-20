import { html, nothing } from 'lit'
import {
  anySolo,
  clearSwitches,
  mixKey,
  mixerBuses,
  mixerDefaults,
  mixerPresets,
  type MeterReader,
  type SpectrumReader,
  type Strip,
} from '../sim/mixer'
import type { FallsAudio } from '../sim/sound'
import { emit, SettingsPanel, type Field } from './fields'
import { soundSections, type SoundSection } from './audio'
import { pathFor } from './paths'
import { PinController } from './pins'
import { revealSetting } from './reveal'
import { bands } from '../sim/equalizer'
import './recipes'
import './stereo-meter'
import './channel-tone'
import './equalizer'
import './mix-strip'
import stripStyles from './styles/mixer-common.css'
import mixerSkin from './styles/mixer.css'

type Section = 'Output EQ' | 'Channel' | 'Balances' | SoundSection
const pages = ['Output EQ', ...soundSections, 'Balances'] as const
const pageHelp: Record<(typeof pages)[number], string> = {
  'Output EQ': 'Shape the full mix before playback and recording. Use Sound for input EQ.',
  Mixes: 'Load a mix while keeping the channel strips and master volume.',
  Water: 'Balance the waterfall, recording and tide, or turn short slices of water into notes.',
  Voices: 'Mix the choir, birds, crickets, fire, drone and bells. Find shared effects here too.',
  Chant: 'Choose a wordless melody and shape its vowel sounds and replies.',
  Synth: 'Choose a bass and keyboard pattern and adjust the tone and note length.',
  Carrier: 'Tune a pair of steady tones. A small pitch difference makes them pulse together.',
  Rhythm: 'Set the audio tempo, program three rhythm rings and mix in classic drums.',
  Reverb: 'Choose a room or use the scene’s reflections. Raise Reverb mix to hear them.',
  Balances: 'Load channel levels, pans and room sends, or reset the mixer switches.',
}

/** One console owns output changes. The instrument rack and EQ are mounted
 * on demand. The strip controls and their meters stay in place. */
export class SoundMixer extends SettingsPanel {
  static override properties = {
    reader: { attribute: false },
    audioState: {},
    paused: { type: Boolean },
    selection: { state: true },
    spectrum: { attribute: false },
    sampleRate: { type: Number },
    panel: { state: true },
    beatClock: { attribute: false },
  }
  static override styles = [...super.styles, stripStyles, mixerSkin]
  declare reader?: MeterReader
  declare audioState?: FallsAudio['state']
  declare paused?: boolean
  declare beatClock?: () => number
  declare spectrum?: SpectrumReader
  declare sampleRate?: number
  declare private selection: Strip | undefined
  declare private panel: Section | undefined

  constructor() {
    super()
    this.panel = 'Output EQ'
    new PinController(this)
  }

  private open(section: Section, strip?: Strip) {
    this.selection = strip
    this.panel = section
  }

  async reveal(field?: Field) {
    if (!field) return true
    const strip = mixerBuses.find(({ id }) => field.startsWith('audioMix' + id))
    const part = pathFor(field).split(' › ')[1]
    const section = strip ? 'Channel' : (pages.find((x) => x === part) ?? 'Output EQ')
    this.open(section, strip)
    await this.updateComplete
    if (strip) {
      this.renderRoot
        .querySelector('mix-strip[selected]')
        ?.scrollIntoView({ block: 'nearest', inline: 'center' })
      const tone = this.renderRoot.querySelector<import('./channel-tone').ChannelTone>('channel-tone')
      tone?.selectBand(field)
    } else if (section === 'Output EQ') {
      const band = bands.findIndex((b) => field.startsWith('audioEq' + b.id))
      const eq = this.renderRoot.querySelector<import('./equalizer').Equalizer>('eq-studio')
      if (eq && band >= 0) eq.selected = band
    }
    return revealSetting(this, field)
  }

  private balances() {
    const s = this.settings
    return html`
      <small>Change the balance without replacing the instruments, effects, mutes or solos.</small>
      <recipe-buttons grid subject="Channel balances" .recipes=${mixerPresets} .settings=${s}></recipe-buttons>
      <div class="reset">
        <button aria-description="Unmute all channels. Solo selections stay active."
          ?disabled=${!mixerBuses.some(({ id }) => s[mixKey(id, 'Mute')] >= 0.5)}
          @click=${() => this.tune(clearSwitches('Mute'))}>Clear mutes</button>
        <button aria-description="Reset all channel levels, pans, room sends, EQ, mutes and solos. Keep master volume."
          @click=${() => this.tune({ ...mixerDefaults })}>Reset mixer and switches</button>
      </div>`
  }
  private editor() {
    const panel = this.panel
    const s = this.settings
    const selected = this.selection
    if (panel === 'Channel' && selected)
      return html`
      <channel-tone .settings=${s} .strip=${selected} .pins=${this.pins}
        .spectrum=${this.spectrum} .sampleRate=${this.sampleRate}></channel-tone>
      <channel-detail role="group" aria-label=${selected.name + ' details'}
        .strip=${selected} .settings=${s} .pins=${this.pins}></channel-detail>`
    if (panel === 'Output EQ')
      return html`<eq-studio bus="audio" floating .settings=${s} .pins=${this.pins}
        .spectrum=${this.spectrum} .sampleRate=${this.sampleRate}></eq-studio>`
    if (panel === 'Balances') return this.balances()
    if (panel)
      return html`<sound-studio .panel=${panel} .settings=${s} .pins=${this.pins}
      .enabled=${this.audioState === 'running'} .beatClock=${this.beatClock}></sound-studio>`
    return nothing
  }
  protected override render() {
    const s = this.settings
    const state = this.audioState ?? 'off'
    const action =
      state === 'off'
        ? 'Enable audio'
        : state === 'starting'
          ? 'Cancel audio'
          : state === 'running'
            ? 'Mute audio'
            : 'Resume audio'
    const help =
      state === 'off'
        ? 'Start playback. This disconnects an active microphone.'
        : state === 'starting'
          ? 'Cancel startup before the scene begins playing sound.'
          : state === 'running'
            ? 'Stop playback and keep your mixer settings.'
            : 'Restart sound after a pause or interruption.'
    const selected = this.selection
    const status = this.paused
      ? 'Playback paused. Press Space to resume the scene and its sound.'
      : state !== 'running' && state !== 'off'
        ? 'Audio ' + state + '.'
        : s.audioLevel === 0
          ? 'Master volume is at zero.'
          : ''
    return html`
      <div class="output">
        <button aria-description=${help} @click=${() => emit(this, 'toggle-audio', null)}>${action}</button>
        ${this.slider('audioLevel', 'Master')}
        <stereo-meter bus="Master" label="Master" .reader=${this.reader}></stereo-meter>
      </div>
      ${status ? html`<small role="status">${status}</small>` : nothing}
      <div class="console" @select-strip=${(e: CustomEvent<Strip>) => {
        if (selected === e.detail) this.open('Output EQ')
        else this.open('Channel', e.detail)
      }}>
        ${mixerBuses.map(
          (strip, i) => html`<mix-strip role="group" aria-label=${strip.name + ' channel'}
          style=${'--channel:' + Math.floor(i / 3)}
          .strip=${strip} .selected=${strip === selected} .reader=${this.reader} .settings=${s}></mix-strip>`,
        )}
      </div>
      <nav aria-label="Mixer sections">
        ${pages.map(
          (k) => html`<button data-section=${k} aria-description=${pageHelp[k]} aria-pressed=${this.panel === k}
          @click=${() => {
            if (this.panel === k) this.panel = undefined
            else this.open(k)
          }}>${k}</button>`,
        )}
        ${anySolo(s) ? html`<button class="solo" aria-description="Hear all unmuted channels together." @click=${() => this.tune(clearSwitches('Solo'))}>Clear solos</button>` : nothing}
      </nav>
      ${this.panel ? html`<section data-panel=${selected?.name ?? this.panel}>${this.editor()}</section>` : nothing}
    `
  }
}
customElements.define('sound-mixer', SoundMixer)
