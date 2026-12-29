import { html, nothing } from 'lit'
import type { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import type { Source } from '@waterfallsim/studio/scene/input-source'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { consumers } from '@waterfallsim/studio/ui/input-routing'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import tools from './styles/input-tools.css'
import selectStyle from './styles/device-select.css'
import styles from './styles/input-source.css'

const choices = {
  Mic: ['Mic or loopback', 'Connect mic', 'Test the selected microphone without moving the scene. Connecting it mutes generated playback.'],
  Tab: ['Tab audio', 'Share tab audio', 'Start playback in another tab. Choose that tab and turn on Share tab audio. Only audio is kept.'],
  Mix: ['Mixer output', 'Connect Mix', 'Follows generated audio before Master Glue. Requires playback in Mixer.'],
} as const

export class SourceSelection {
  mode: Exclude<Source, 'Water'> = 'Mic'
  device = ''
}

/** Browsing a source is local editor state. The native tab and mic
 * pickers are reached only from an explicit connect or test gesture. */
export class InputSourcePicker extends SettingsPanel {
  static override properties = {
    chain: { attribute: false }, base: { attribute: false }, selection: { attribute: false },
    playing: { type: Boolean }, version: { type: Number },
  }
  static override styles = [...super.styles, tools, selectStyle, styles]
  declare chain: Sidechain
  declare base: Settings
  declare selection: SourceSelection
  declare playing: boolean
  declare version: number

  focusSource() {
    this.renderRoot.querySelector<HTMLSelectElement>('#source')?.focus()
  }
  private devices() {
    const c = this.chain
    return html`<div class="select">
      <label>Mic or loopback input
        <select id="device" ?disabled=${!!c.pending} aria-label="Mic or loopback input"
          @change=${(e: Event) => {
            this.selection.device = (e.currentTarget as HTMLSelectElement).value
            this.requestUpdate()
          }}>
          <option value="" .selected=${!this.selection.device}>System default</option>
          ${c.inputs.map(({ id, label }) => html`<option value=${id} .selected=${id === this.selection.device}>${label}</option>`)}
        </select>
      </label>
      <button @click=${() => c.listInputs()} aria-description="Refresh device names without requesting microphone permission.">List inputs</button>
    </div>
    ${c.deviceMessage ? html`<small role="status">${c.deviceMessage}</small>` : nothing}`
  }
  protected override render() {
    const c = this.chain
    const mode = this.selection.mode
    const [, action, text] = choices[mode]
    const affected = consumers(this.base).names.length
    const silent = mode === 'Mix' && !this.playing
    const blocked = !!c.pending || !!c.test || silent
    const existing = c.mode === mode && (mode === 'Mix' || (mode === 'Mic' && this.selection.device === c.device))
    const label = existing ? 'Connected' : c.mode ? 'Replace · ' + action : action
    const micConflict = mode === 'Mic' && this.playing
    return html`<div class="select">
      <label>Choose source
        <select id="source" aria-label="Choose source" ?disabled=${!!c.test || !!c.pending}
          aria-description="Select a source. Choose Test mic, Connect mic or Share tab audio to request access."
          @change=${(e: Event) => {
            this.selection.mode = (e.currentTarget as HTMLSelectElement).value as keyof typeof choices
            if (c.error) c.cancel()
            this.requestUpdate()
          }}>
          ${(Object.keys(choices) as (keyof typeof choices)[]).map(id => html`<option value=${id} .selected=${mode === id}>${choices[id][0]}</option>`)}
        </select>
      </label>
      <button class="primary" ?disabled=${blocked || existing} @click=${() => c.connect(mode, this.selection.device)}
        aria-description=${text}>${label}</button>
    </div>
    ${mode === 'Mic' ? this.devices() : nothing}
    ${mode === 'Mic' && !existing ? html`<div class="line">
      <button ?disabled=${blocked || micConflict} @click=${() => c.testMic(this.selection.device)}
        aria-description="Watch the meters without replacing the current input.">Test mic</button>
      <small>${micConflict ? 'Mute playback before testing a microphone.' : text}</small>
    </div>` : existing ? nothing : html`<small>${text}</small>`}
    ${mode === 'Tab' ? html`<div class="players">
      <a href="https://open.spotify.com/" target="_blank" rel="noopener noreferrer">Spotify Web Player ↗</a>
      <a href="https://www.youtube.com/" target="_blank" rel="noopener noreferrer">YouTube ↗</a>
      <small>Some browsers and protected tracks may be silent. For desktop apps, choose a loopback device under Mic or loopback if available.</small>
    </div>` : nothing}
    ${affected && !existing ? html`<small>Connecting will activate ${affected} saved ${affected === 1 ? 'connection' : 'connections'}.</small>` : nothing}`
  }
}
customElements.define('input-source', InputSourcePicker)
