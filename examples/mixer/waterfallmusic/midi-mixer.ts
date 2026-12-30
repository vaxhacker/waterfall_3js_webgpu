import type { MidiOutput } from '@waterfallmusic/sdk/midi-output'
import { channelRouting } from '@waterfallmusic/sdk/midi-routing'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { channelNumbers, type MidiDial, midiDials, midiFields } from '@waterfallmusic/sdk/sequence'
import { indexedSelect, rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import { html, type PropertyValues } from 'lit'
import styles from './midi-mixer.css'

const digits = (n: number, width = 2) => String(n).padStart(width, '0')
const name = (n: number) => 'MIDI channel ' + n
const data = (n: number, key: MidiDial) =>
  key === 'pan' ? (n === 64 ? ' C ' : n < 64 ? 'L' + digits(64 - n) : 'R' + digits(n - 64)) : digits(n, 3)

/** Supplying a project also connects the MIDI destination menus. */
export class MidiChannelMixer extends SequencePanel {
  static override properties = {
    ...SequencePanel.properties,
    project: { attribute: false },
    output: { attribute: false },
  }
  declare output?: MidiOutput
  declare project?: MusicProject
  static override styles = [styles]
  private selected = 1
  private field: MidiDial = 'volume'
  private readonly rotary = new RotaryDrag()
  get channel() {
    return this.selected
  }
  get parameter() {
    return this.field
  }
  select(n: number, field: MidiDial = this.field) {
    this.sequence.channel(n)
    if (!midiFields.includes(field)) throw RangeError('Unknown MIDI dial')
    if (n !== this.selected)
      this.renderRoot
        ?.querySelectorAll('section')
        [n - 1]?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    this.field = field
    this.selected = n
    this.requestUpdate()
  }
  private knob(n: number, k: MidiDial) {
    const [label, cc, reset] = midiDials[k]
    const value = this.sequence.channel(n)[k]
    const set = (v: number) => {
      this.select(n, k)
      this.sequence.setChannel(n, { [k]: v })
    }
    return html`<label class="knob" title=${label + ' · ' + (cc === null ? 'Program change' : 'CC ' + cc) + ' · Double-click to reset'}>
 <i class="pot" style=${'--angle:' + (value - 64) * 2.1 + 'deg'}></i>
 <input type="range" min="0" max="127" step="1" aria-label=${name(n) + ' ' + label} aria-valuetext=${data(value, k).trim()} .value=${String(value)}
 @pointerdown=${(e: PointerEvent) => this.rotary.start(e, value)}
 @pointermove=${(e: PointerEvent) => this.rotary.move(e)}
 @lostpointercapture=${(e: PointerEvent) => this.rotary.end(e)}
 @wheel=${(e: WheelEvent) => this.rotary.wheel(e)}
 @dblclick=${() => set(reset)}
 @input=${(e: Event) => set((e.currentTarget as HTMLInputElement).valueAsNumber)}>
 <span>${data(value, k)}</span></label>`
  }
  private strip(n: number) {
    const part = this.sequence.channel(n)
    const label = name(n) + ' Volume'
    return html`<section ?data-selected=${n === this.selected} @focusin=${() => this.select(n)} @pointerdown=${() => this.select(n)}>
 <button class="number" aria-pressed=${n === this.selected} aria-label=${'Select ' + name(n)} @click=${() => this.select(n)}>${digits(n)}</button>
 ${this.project ? channelRouting(this.project, n) : null}
 ${this.knob(n, 'program')}${this.knob(n, 'pan')}${this.knob(n, 'expression')}
 <div class="travel">${rangeInput({
   label,
   tip: 'Drag or use arrow keys to edit ' + label,
   value: part.volume,
   min: 0,
   max: 127,
   step: 1,
   unit: '',
   change: value => {
     this.select(n, 'volume')
     this.sequence.setChannel(n, { volume: value })
   },
 })}</div>
 <strong>${data(part.volume, 'volume')}</strong>
 <div class="switches">${(['mute', 'solo'] as const).map(s => toggleButton({ text: s === 'mute' ? 'M' : 'S', label: name(n) + ' ' + s, pressed: part[s] }, () => this.sequence.setChannel(n, { [s]: !part[s] })))}</div>
 </section>`
  }
  private refreshOutput = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    this.project?.addEventListener('change', this.refreshOutput)
    this.output?.addEventListener('change', this.refreshOutput)
  }
  override disconnectedCallback() {
    this.rotary.end()
    this.output?.removeEventListener('change', this.refreshOutput)
    this.project?.removeEventListener('change', this.refreshOutput)
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    if (changed.has('project')) {
      changed.get('project')?.removeEventListener('change', this.refreshOutput)
      this.project?.addEventListener('change', this.refreshOutput)
    }
    if (changed.has('output')) {
      changed.get('output')?.removeEventListener('change', this.refreshOutput)
      this.output?.addEventListener('change', this.refreshOutput)
    }
  }
  private sends(out: MidiOutput) {
    const ports = out.ports()
    const { armed, connected } = out.describe()
    const selected = ports.findIndex(p => p.id === out.selected)
    return html`<details class="output">
      <summary>MIDI OUT <span>${out.error || (out.pending ? 'Connecting…' : connected ? (armed.length ? 'CH ' + armed.map(n => digits(n)).join(' · ') : 'Select channels') : 'Off')}</span></summary>
      <div class="ports">
        <button ?disabled=${out.pending} @click=${() => out.connect()}>${out.hasAccess ? 'Rescan outputs' : 'Connect MIDI output'}</button>
        ${out.hasAccess && !out.pending ? (ports.length ? indexedSelect({ label: 'MIDI output port' }, ['Choose output', ...ports.map(p => p.name)], selected + 1, i => out.select(ports[i - 1]?.id)) : html`<span role="status">No outputs connected</span>`) : null}
        ${out.hasAccess || out.pending ? html`<button @click=${() => out.disconnect()}>Disconnect output</button>` : null}
      </div>
      ${
        connected
          ? html`<p>Choose channels to send notes, program and CC 7, 10 and 11 during playback. Use a dedicated output. Stop clears its queued messages.</p>
      <div class="sends" role="group" aria-label="MIDI sends">${channelNumbers.map(n => toggleButton({ text: digits(n), label: 'Send MIDI channel ' + n, pressed: armed.includes(n) }, () => out.arm(n, !armed.includes(n))))}</div>`
          : null
      }
    </details>`
  }
  protected override render() {
    return html`<article>
 <header><b>WM<span>16</span></b><em> MIDI CONTROL STATION</em><small><i></i> INT &nbsp; ${this.sequence.tempo} BPM</small></header>
 <main><div class="bezel"><div class="lcd">
 <div class="scroll"><div class="strips" ?data-routing=${!!this.project}>
 <aside><b>PART</b>${this.project ? html`<span>MIDI From</span><span>MIDI To</span>` : null}<span>PGM</span><span>PAN</span><span>EXP</span><div>127<br>96<br>64<br>32<br>0</div><b>VOL</b><b>M / S</b></aside>
 ${channelNumbers.map(i => this.strip(i))}
 </div></div></div></div>
 </main>${this.output ? this.sends(this.output) : null}</article>`
  }
}
customElements.define('midi-channel-mixer', MidiChannelMixer)
