import { html, nothing } from 'lit'
import type { Sidechain } from '../sim/sidechain'
import type { Source } from '../sim/input-source'
import type { Settings } from '../sim/settings'
import { consumers, signalName, targetLabel } from './input-routing'
import { emit, SettingsPanel } from './fields'
import tools from './styles/input-tools.css'
import styles from './styles/input-source.css'

const choices = {
  File: ['Audio file', 'Choose file', 'Loops silently on this device.'],
  Tab: ['Tab audio', 'Share tab audio', 'Choose a playing browser tab and enable Share tab audio. Video stops immediately. The original tab keeps playing.'],
  Mic: ['Mic or loopback', 'Connect mic', 'Capture stays local. Connecting a microphone or loopback mutes generated playback.'],
  Mix: ['Mixer output', 'Connect Mix', 'Follows generated audio before Master Glue. Requires playback in Mixer.'],
  Water: ['Water', 'Connect Water', 'Uses simulation energy. Works with playback off, without audio processing.'],
} as const

export class SourceSelection {
  mode: Source = 'File'
  device = ''
  testFile = false
}

/** Browsing a source is local editor state. The native file, tab and mic
 * pickers are reached only from an explicit connect or test gesture. */
export class InputSourcePicker extends SettingsPanel {
  static override properties = {
    chain: { attribute: false }, base: { attribute: false }, selection: { attribute: false },
    playing: { type: Boolean }, version: { type: Number },
  }
  static override styles = [...super.styles, tools, styles]
  declare chain: Sidechain
  declare base: Settings
  declare selection: SourceSelection
  declare playing: boolean
  declare version: number

  focusSource() {
    this.renderRoot.querySelector<HTMLSelectElement>('#source')?.focus()
  }
  private choose(testOnly: boolean) {
    const { mode, device } = this.selection
    if (mode === 'File') {
      this.selection.testFile = testOnly
      this.renderRoot.querySelector<HTMLInputElement>('input[type=file]')?.click()
    } else void this.chain.connect(mode, undefined, device, testOnly)
  }
  private devices() {
    const c = this.chain
    return html`<div class="select">
      <label>Mic or loopback input
        <select id="device" aria-label="Mic or loopback input"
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
    const { targets, glue } = consumers(this.base)
    const impact = [...targets.map(key => targetLabel(this.base, key) + ' · ' + signalName(this.base.chainLanes[key] ?? 0, mode)),
      ...glue.map(g => g.name + ' · ' + signalName(g.lane, mode))]
    const silent = mode === 'Mix' && !this.playing
    const blocked = !!c.pending || !!c.test || silent
    const replacing = c.mode && (mode !== c.mode || mode === 'Tab' || mode === 'File' || mode === 'Mic')
    const existing = c.mode === mode && (mode === 'Mix' || mode === 'Water')
    const micConflict = mode === 'Mic' && this.playing
    return html`<div class="select">
      <label>Choose source
        <select id="source" aria-label="Choose source" ?disabled=${!!c.test || !!c.pending}
          aria-description="Select a source. Use Connect or Test input to request access."
          @change=${(e: Event) => {
            this.selection.mode = (e.currentTarget as HTMLSelectElement).value as Source
            if (c.error) c.cancel()
            this.requestUpdate()
          }}>
          ${(Object.keys(choices) as Source[]).map(id => html`<option value=${id} .selected=${mode === id}>${choices[id][0]}</option>`)}
        </select>
      </label>
      <input type="file" accept="audio/*" hidden
        @change=${(e: Event) => {
          const element = e.currentTarget as HTMLInputElement
          const file = element.files?.[0]
          if (file) void c.connect('File', file, '', this.selection.testFile)
          element.value = ''
        }}>
      <button class="primary" ?disabled=${blocked || existing} @click=${() => this.choose(false)}
        aria-description=${text}>${replacing ? 'Replace · ' : ''}${action}</button>
    </div>
    ${mode === 'Mic' ? this.devices() : nothing}
    <small>${text}
      ${mode === 'Water' ? html`Saved pickup · ${this.base.senseFalls ? 'Continuous ' + this.base.senseFalls + '%' : 'Impacts only'}.
        <button class="link" @click=${() => emit(this, 'input-water', null)}>Edit water pickup ↗</button>` : nothing}
      ${silent || micConflict ? html`${micConflict ? 'Mute playback before an isolated mic test.' : ''}
        <button class="link" @click=${() => emit(this, 'open-mixer', null)}>Open Mixer ↗</button>` : nothing}
    </small>
    ${impact.length && !existing ? html`<small>Connecting can immediately drive ${impact.join(', ')}.</small>` : nothing}
    ${!existing && mode !== 'Water' && (!c.mode || replacing) ? html`<div class="line">
      <button id="candidate" ?disabled=${blocked || micConflict} @click=${() => this.choose(true)}
        aria-description="Check this selection silently. No changes to the current connection or saved controls.">
        ${c.mode ? 'Test before replacing' : 'Test input'}
      </button>
      ${!c.mode ? html`<button class="link" id="example" aria-description="Show a silent example without opening a file or requesting permission." ?disabled=${blocked}
        @click=${() => c.connect('Example')}>Try example signal</button>` : nothing}
    </div>` : nothing}`
  }
}
customElements.define('input-source', InputSourcePicker)
