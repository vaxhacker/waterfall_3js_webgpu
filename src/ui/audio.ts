import { html, nothing } from 'lit'
import {
  divineNotes,
  divinePresets,
  environmentPresets,
  reverbPresets,
  rooms,
  sessionNotes,
  sessionPresets,
  studioPresets,
  type AudioDesign,
} from '../sim/audio-design'
import { naturePresets, songNames } from '../sim/wildlife'
import { fireTakes } from '../sim/fire-sound'
import { glueKeys } from '../sim/glue-design'
import { tapeKeys } from '../sim/tape-design'
import { mixerKeys } from '../sim/mixer'
import { delayTimes } from '../sim/reverb'
import type { Sidechain } from '../sim/sidechain'
import { areaBank } from './environmental'
import { SettingsPanel, emit } from './fields'
import styles from './styles/audio.css'
import './recipes'
import './rhythm'
import './grain-studio'
import './instruments'
import './parameter-bank'

const preserveMix = ['audioLevel', ...mixerKeys, ...glueKeys, ...tapeKeys] as const
const instruments = ['Chant', 'Synth', 'Carrier'] as const
export const soundSections = ['Mixes', 'Water', 'Voices', ...instruments, 'Rhythm', 'Reverb'] as const
export type SoundSection = (typeof soundSections)[number]
const groups = Array.from(new Set(rooms.map((room) => room.group)), (group) => ({
  label: group === 'Measured' ? group : `${group} · synth`,
  rooms: rooms.map((room, index) => ({ ...room, index })).filter((room) => room.group === group),
}))
const notes: Record<keyof typeof environmentPresets, string> = {
  'Dawn canopy': 'A pair of birds calls across the water in Wheldrake Wood.',
  'Spore print': 'High, scattered rain grains fall between hollow wooden taps.',
  'Stone radio': 'A warm choir and resonant water answer a seventeen-step wood pattern.',
  'Night relay': 'A slow broken beat carries flecks of metal through a reactor hall.',
  Sounding: 'Low voices move below the swell of water pitched down almost two octaves.',
  'Airless sea': 'Reversed water shimmers above a bright choir in a vaulted church.',
  'Ice memory': 'Bells ring through frozen, narrow slices of the water recording.',
  'Green return': 'Birdsong returns over a slow, open vowel and a receding tide.',
}
function bank<T extends string>(patches: Record<T, AudioDesign>, descriptions: Record<T, string>) {
  return (Object.keys(patches) as T[]).map((name) => ({
    name,
    patch: patches[name],
    description: descriptions[name],
  }))
}
const environments = bank(environmentPresets, notes)
const sessions = bank(sessionPresets, sessionNotes)
const divine = bank(divinePresets, divineNotes)

class SoundStudio extends SettingsPanel {
  static override properties = {
    enabled: { type: Boolean },
    paused: { type: Boolean },
    beatClock: { attribute: false },
    panel: {},
  }
  declare enabled?: boolean
  declare paused?: boolean
  declare beatClock?: () => number
  declare panel: SoundSection
  private previousArea = 100
  private chain?: Sidechain

  override connectedCallback() {
    super.connectedCallback()
    emit(this, 'get-chain', (chain: Sidechain) => {
      this.chain = chain
    })
  }

  // An LFO crossing zero should not close the controls or change the
  // value restored by the switch.
  private get area() {
    return this.chain?.base?.().audioArea ?? this.settings.audioArea
  }
  private toggleArea() {
    const value = this.area
    if (value) this.previousArea = value
    this.tune({ audioArea: value ? 0 : this.previousArea })
  }

  constructor() {
    super()
    this.panel = 'Mixes'
  }

  static override styles = [...super.styles, styles]

  protected override render() {
    const s = this.settings
    const room = rooms[Math.round(s.audioRoom)]!
    const [left, right] = delayTimes(s)
    return html`
      ${
        this.panel === 'Mixes'
          ? html`<section data-panel="Mixes">
        ${this.slider('audioResponse')}
        <strong>Sessions</strong>
        <small
          >The Dub at Low Water tour plays the five sessions from Quay at dusk to Last ferry home at
          108 BPM. All mixes keep your channel strips and master volume.</small
        >
        <recipe-buttons
          grid
          subject="Sessions"
          .recipes=${sessions}
          .settings=${s}
          .preserve=${preserveMix}
        ></recipe-buttons>
        <strong>Divine Moment of Truth</strong>
        <small>Four original mixes built around the DMT carrier tone. Shape the pair in Carrier.</small>
        <recipe-buttons
          grid
          subject="Carrier mixes"
          .recipes=${divine}
          .settings=${s}
          .preserve=${preserveMix}
        ></recipe-buttons>
        <strong>Studio</strong>
        <recipe-buttons
          grid
          subject="Sound presets"
          hint="Load this mix while keeping your channel strips and master volume."
          .recipes=${studioPresets}
          .settings=${s}
          .preserve=${preserveMix}
        ></recipe-buttons>
        <strong>Environments</strong>
        <small>The Environments tour pairs all eight with scenes.</small>
        <recipe-buttons
          grid
          subject="Environments"
          .recipes=${environments}
          .settings=${s}
          .preserve=${preserveMix}
        ></recipe-buttons>
      </section>`
          : nothing
      }
      ${instruments.map((kind) =>
        this.panel === kind
          ? html`<section data-panel=${kind}>
            <instrument-studio .instrument=${kind} .settings=${s} .pins=${this.pins}></instrument-studio>
          </section>`
          : nothing,
      )}
      ${
        this.panel === 'Voices'
          ? html`<section data-panel="Voices">
        <strong>Environments</strong>
        ${this.sliders('audioChoir', 'audioVowel', 'audioCalls', 'audioCallGap', 'audioPulse', 'audioOrbit')}
        <strong>Wildlife</strong>
        <recipe-buttons
          grid subject="Wildlife"
          hint="Change the bird and cricket voices while keeping the rest of the mix."
          .recipes=${naturePresets}
          .settings=${s}
        ></recipe-buttons>
        ${this.sliders('audioBirdsong', 'audioCrickets', 'audioNatureDistance', 'audioNatureSeed')}
        <settings-details heading="Birdcalls">
          <small>${songNames[Math.round(s.audioSongType) - 1]} · choose a phrase or change its tuning, pace and perches.</small>
          ${this.sliders('audioSongType', 'audioSongPitch', 'audioSongGap', 'audioSongPace', 'audioSongReply', 'audioSongPan', 'audioSongWidth')}
        </settings-details>
        <settings-details heading="Cricket chorus">
          ${this.sliders('audioCricketCount', 'audioCricketHz', 'audioCricketRate', 'audioCricketPulses', 'audioCricketSpan', 'audioCricketSwing', 'audioCricketWidth')}
        </settings-details>
        <strong>Macaw flybys</strong>
        ${
          s.birds
            ? html`<small>Each call pans with a bird as it crosses the gorge.</small>`
            : html`<button aria-description="Add three visible birds and turn on their calls."
              @click=${() => this.tune({ birds: 3, audioMacaw: 44, audioMacawChance: 65 })}>
                Add three calling macaws
              </button>`
        }
        ${this.sliders('audioMacaw', 'audioMacawChance')}
        <strong>Fire</strong>
        <recipe-buttons
          grid
          subject="Fire sounds"
          hint="Set the flame and crackle levels independently of the visible fire."
          .recipes=${fireTakes}
          .settings=${s}
        ></recipe-buttons>
        ${this.sliders('audioFlame', 'audioTimber', 'audioEmbers', 'audioFireRate', 'audioFireWidth')}
        <strong>Harmony</strong>
        ${this.sliders('audioPad', 'audioDrift', 'audioRoot', 'audioDetune', 'audioBells', 'audioBellWidth', 'audioHammer')}
        <strong>Effects</strong>
        ${this.sliders('audioNoise', 'audioDrive', 'audioCutoff', 'audioEcho')}
      </section>`
          : nothing
      }
      ${
        this.panel === 'Reverb'
          ? html`<section data-panel="Reverb">
        <button
          class="toggle with-switch"
          aria-pressed=${this.area > 0}
          aria-description="Use the scene geometry for the room return. Toggle off to hear only the selected impulse."
          @click=${this.toggleArea}
        >
          Use scene reflections <span class="switch"></span>
        </button>
        <settings-details heading="Area acoustics" .open=${this.area > 0}>
          ${
            this.area && this.panel === 'Reverb'
              ? html`<environmental-meter room .enabled=${this.enabled}></environmental-meter>`
              : nothing
          }
          ${!s.audioReverb ? html`<small>Reverb mix is dry. Raise it below to hear the room.</small>` : nothing}
          <parameter-bank .bank=${areaBank} .settings=${s} .pins=${this.pins}></parameter-bank>
        </settings-details>
        <strong>Convolution reverb</strong>
        <small>${
          this.area
            ? 'Lower Area blend to hear this impulse. A reverb preset switches back to convolution.'
            : 'Change just the reverb, or choose a space and adjust the reflections.'
        }</small>
        <recipe-buttons
          grid
          subject="Reverb presets"
          .recipes=${reverbPresets}
          .settings=${s}
        ></recipe-buttons>
        <select
          aria-label="Reverb space"
          @change=${(e: Event) => this.tune({ audioRoom: Number((e.target as HTMLSelectElement).value) })}
        >
          ${groups.map(
            (group) =>
              html`<optgroup label=${group.label}>
                ${group.rooms.map(
                  ({ name, index }) => html`
                    <option value=${index} ?selected=${Math.round(s.audioRoom) === index}>
                      ${index} · ${name}
                    </option>
                  `,
                )}
              </optgroup>`,
          )}
        </select>
        <small>${room.file ? 'Measured' : 'Synthesized'} · ${room.description}</small>
        ${this.sliders('audioRoom', 'audioReverb', 'audioSize')}
        <strong>Pre-delay</strong>
        <small
          >Left ${Math.round(left * 1000)} ms · Right ${Math.round(right * 1000)} ms <br />Each beat step adds
          a 32nd note at ${Math.round(s.audioTempo)} BPM.</small
        >
        ${this.sliders('audioPredelay', 'audioDelayBeats', 'audioStereoOffset')}
        <strong>Reflections</strong>
        <small
          >Tail extension reaches 60 seconds. Long tails spread across four delay lines. Lower the cutoff to
          darken each return.</small
        >
        ${this.sliders('audioEarly', 'audioDiffusion', 'audioTail', 'audioWidth')}
        <strong>Tone &amp; motion</strong>
        ${this.sliders('audioLowCut', 'audioDamping', 'audioWander', 'audioWanderRate')}
      </section>`
          : nothing
      }
      ${
        this.panel === 'Water'
          ? html`<section data-panel="Water">
        <strong>Water &amp; tide</strong>
        ${this.sliders('audioField', 'audioRoar', 'audioSpray', 'audioDrops', 'audioSwell', 'audioCycle')}
        <strong>Granular synth</strong>
        <grain-studio .settings=${s} .pins=${this.pins} .enabled=${this.enabled && !this.paused}></grain-studio>
      </section>`
          : nothing
      }
      ${
        this.panel === 'Rhythm'
          ? html`<section data-panel="Rhythm">
        <rhythm-studio
          .settings=${s}
          .pins=${this.pins}
          .clock=${this.panel === 'Rhythm' && this.enabled && (s.audioEuclid || s.audioBeat) ? this.beatClock : undefined}
        ></rhythm-studio>
      </section>`
          : nothing
      }
    `
  }
}
customElements.define('sound-studio', SoundStudio)
