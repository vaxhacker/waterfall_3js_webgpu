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
import { resetTape, tapeLane, tapeNames, tapeReturns, type TapeId } from '../sim/tape-design'
import { emit, SettingsPanel, type Field } from './fields'
import { soundSections, type SoundSection } from './audio'
import { pathFor } from './paths'
import { PinController } from './pins'
import { revealSetting } from './reveal'
import './recipes'
import './stereo-meter'
import './channel-tone'
import './master-compressor'
import './tape'
import './equalizer'
import './mix-strip'
import stripStyles from './styles/mixer-common.css'
import mixerSkin from './styles/mixer.css'

type Section = 'Output EQ' | 'Bus glue' | 'Tape' | 'Channel' | 'Balances' | SoundSection
const pages = ['Output EQ', 'Bus glue', 'Tape', ...soundSections, 'Balances'] as const
const pageHelp: Record<(typeof pages)[number], string> = {
  'Output EQ': 'Shape the full mix before playback and recording. Use Sound for input EQ.',
  'Bus glue':
    'Compress the stereo mix together. Follow its own level, an audio input or events in the scene.',
  Tape: 'Warm up the entire mix with tape or send individual channels to two separate returns.',
  Mixes: 'Load a mix while keeping the channel strips and master volume.',
  Water: 'Balance the waterfall, recording and tide. Open Granular synth to play slices of live or recorded water.',
  Voices: 'Mix the choir, birds, crickets, fire, drone and bells. Find shared effects here too.',
  Chant: 'Choose a wordless melody and shape its vowel sounds and replies.',
  Synth: 'Choose a bass and keyboard pattern and adjust the tone and note length.',
  Carrier: 'Tune a pair of steady tones. A small pitch difference makes them pulse together.',
  Rhythm: 'Set Audio tempo for the instruments. Program three rhythm rings and two bars of drums.',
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
    tapeId: { state: true },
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
  declare private tapeId: TapeId

  constructor() {
    super()
    this.panel = 'Output EQ'
    this.tapeId = 'Tape'
    this.addEventListener('select-tape', (e) => this.editTape((e as CustomEvent<TapeId>).detail))
    new PinController(this)
  }

  private open(section: Section, strip?: Strip) {
    this.selection = strip
    this.panel = section
  }

  private editTape(id: TapeId) {
    this.tapeId = id
    if (this.panel === 'Tape') return
    this.open('Tape')
    if (this.closest('studio-window'))
      void this.updateComplete.then(() => {
        this.renderRoot.querySelector('nav')?.scrollIntoView({ block: 'start' })
      })
  }

  async reveal(field?: Field) {
    if (!field) return true
    const strip = mixerBuses.find(({ id }) => field.startsWith('audioMix' + id))
    const part = pathFor(field).split(' › ')[1]
    const lane = tapeLane(field)
    if (lane) this.tapeId = lane
    const section = strip ? 'Channel' : lane ? 'Tape' : (pages.find((x) => x === part) ?? 'Output EQ')
    this.open(section, strip)
    await this.updateComplete
    if (strip) {
      this.renderRoot
        .querySelector('mix-strip[selected]')
        ?.scrollIntoView({ block: 'nearest', inline: 'center' })
      const tone = this.renderRoot.querySelector<import('./channel-tone').ChannelTone>('channel-tone')
      tone?.selectBand(field)
    } else if (lane && lane !== 'Tape') {
      const tape = this.renderRoot.querySelector<import('./tape').TapeStudio>('tape-studio')
      await tape?.updateComplete
      tape?.shadowRoot?.querySelector<import('./channel-tone').ChannelTone>('channel-tone')?.selectBand(field)
    } else if (section === 'Output EQ') {
      const eq = this.renderRoot.querySelector<import('./equalizer').Equalizer>('eq-studio')
      eq?.selectBand(field)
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
          ?disabled=${
            !mixerBuses.some(({ id }) => s[mixKey(id, 'Mute')] >= 0.5) &&
            s.audioTapeAMute < 0.5 &&
            s.audioTapeBMute < 0.5
          }
          @click=${() => this.tune({ ...clearSwitches('Mute'), audioTapeAMute: 0, audioTapeBMute: 0 })}>Clear mutes</button>
        <button aria-description="Reset channel levels, pans, all sends, tape returns, EQ, mutes and solos. Keep master tape and volume."
          @click=${() => this.tune({ ...mixerDefaults, ...resetTape('TapeA'), ...resetTape('TapeB') })}>Reset mixer and switches</button>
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
    if (panel === 'Tape')
      return html`<tape-studio .settings=${s} .sampleRate=${this.sampleRate} .spectrum=${this.spectrum} .pins=${this.pins} .lane=${this.tapeId}
        .running=${this.audioState === 'running' && !this.paused}></tape-studio>`
    if (panel === 'Bus glue')
      return html`<master-compressor .settings=${s} .pins=${this.pins} .compactSliders=${this.compactSliders}></master-compressor>`
    if (panel === 'Output EQ')
      return html`<eq-studio bus="audio" floating .settings=${s} .pins=${this.pins}
        .running=${this.audioState === 'running' && !this.paused} .sampleRate=${this.sampleRate}></eq-studio>`
    if (panel === 'Balances') return this.balances()
    if (panel)
      return html`<sound-studio .panel=${panel} .settings=${s} .pins=${this.pins}
      .enabled=${this.audioState === 'running'} .paused=${this.paused} .beatClock=${this.beatClock}></sound-studio>`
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
        ${tapeReturns.map(
          (id) => html`<tape-return-strip role="group" aria-label=${tapeNames[id] + ' channel'}
          style=${'--tape:var(--tape-' + id.slice(-1).toLowerCase() + ')'} .lane=${id}
          .selected=${this.panel === 'Tape' && this.tapeId === id} .reader=${this.reader}
          .settings=${s}></tape-return-strip>`,
        )}
      </div>
      <nav aria-label="Mixer sections">
        ${pages.map(
          (
            k,
          ) => html`<button data-section=${k} aria-description=${pageHelp[k]} aria-pressed=${this.panel === k}
          @click=${() => {
            if (this.panel === k) this.panel = undefined
            else if (k === 'Tape') this.editTape('Tape')
            else this.open(k)
          }}>${k}</button>`,
        )}
        ${anySolo(s) || s.audioTapeASolo >= 0.5 || s.audioTapeBSolo >= 0.5 ? html`<button class="solo" aria-description="Hear all unmuted channels together." @click=${() => this.tune({ ...clearSwitches('Solo'), audioTapeASolo: 0, audioTapeBSolo: 0 })}>Clear solos</button>` : nothing}
      </nav>
      ${this.panel ? html`<section data-panel=${selected?.name ?? this.panel}>${this.editor()}</section>` : nothing}
    `
  }
}
customElements.define('sound-mixer', SoundMixer)
