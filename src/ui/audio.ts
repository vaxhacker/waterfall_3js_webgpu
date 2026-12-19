import { css, html, nothing } from 'lit'
import { audioDefaults, audioPresets, rooms, type AudioDesign } from '../sim/audio-design'
import { SettingsPanel, emit } from './fields'
import { icon } from './icons'

const keys = Object.keys(audioDefaults) as (keyof AudioDesign)[]

class SoundStudio extends SettingsPanel {
  static override properties = { enabled: { type: Boolean } }
  declare enabled?: boolean

  static override styles = [
    ...super.styles,
    css`
      :host,
      section {
        display: grid;
        gap: 12px;
        min-width: 0;
      }
      section {
        padding-top: 13px;
        border-top: 1px solid #ffffff22;
      }
      .bank {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 5px;
      }
      button {
        font-size: 12px;
        min-height: 33px;
        padding: 6px;
        border: 1px solid #ffffff29;
      }
      button:hover,
      [aria-pressed='true'] {
        border-color: var(--aqua);
      }
      select {
        width: 100%;
        min-width: 0;
        padding: 8px;
        font-size: 13px;
        background: #ffffff0d;
        border: 1px solid #ffffff29;
        border-radius: 9px;
      }
      option {
        background: hsl(var(--tint) 11%);
      }
    `,
  ]

  protected override render() {
    const s = this.settings
    const active = (p: AudioDesign) => keys.every((k) => k === 'audioLevel' || s[k] === p[k])
    return html`
      ${
        this.enabled === undefined
          ? nothing
          : html`
              <button
                class="toggle"
                aria-pressed=${this.enabled}
                @click=${() => emit(this, 'toggle-audio', null)}
              >
                ${icon(this.enabled ? 'sound' : 'mute', 18)} ${this.enabled ? 'Mute audio' : 'Enable audio'}
              </button>
            `
      }
      <div class="bank" role="group" aria-label="Sound presets">
        ${Object.entries(audioPresets).map(
          ([name, patch]) => html`
            <button
              aria-pressed=${active(patch)}
              @click=${() => this.tune({ ...patch, audioLevel: s.audioLevel })}
            >
              ${name}
            </button>
          `,
        )}
      </div>
      ${this.sliders('audioLevel', 'audioResponse')}
      <section>
        <strong>Convolution reverb</strong>
        <select
          aria-label="Reverb space"
          @change=${(e: Event) => this.tune({ audioRoom: (e.target as HTMLSelectElement).selectedIndex })}
        >
          ${rooms.map(
            ({ name }, i) => html`
              <option ?selected=${Math.round(s.audioRoom) === i}>${i} · ${name}</option>
            `,
          )}
        </select>
        ${this.sliders('audioRoom', 'audioReverb', 'audioPredelay', 'audioDamping')}
      </section>
      <section>
        <strong>Water &amp; tide</strong>
        ${this.sliders('audioField', 'audioRoar', 'audioSpray', 'audioDrops', 'audioSwell', 'audioCycle')}
      </section>
      <section>
        <strong>Granular synth</strong>
        <small
          >Slice the water recording into overlapping grains. Map an LFO to sample position to scan through
          the loop.</small
        >
        ${this.sliders('audioGrains', 'audioGrainSize', 'audioDensity', 'audioPitch', 'audioPlayhead', 'audioSpread')}
      </section>
      <section>
        <strong>Harmony</strong>
        ${this.sliders('audioPad', 'audioDrift', 'audioRoot', 'audioDetune', 'audioBells')}
      </section>
      <section>
        <strong>Rhythm &amp; texture</strong>
        ${this.sliders('audioBeat', 'audioTempo', 'audioSwing', 'audioBreaks', 'audioNoise')}
      </section>
      <section>
        <strong>Effects</strong>
        ${this.sliders('audioDrive', 'audioCutoff', 'audioEcho')}
      </section>
    `
  }
}
customElements.define('sound-studio', SoundStudio)
