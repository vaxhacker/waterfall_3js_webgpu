import { channelRouting } from '@waterfallmusic/sdk/midi-routing'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { html, type PropertyValues } from 'lit'
import type { MidiOutput } from '@waterfallmusic/sdk/midi-output'
import { indexedSelect, rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import { channelNumbers, midiDials, midiFields, type MidiDial } from '@waterfallmusic/sdk/sequence'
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
  private drag?: { id: number; y: number; initial: number }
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
  private put(value: number) {
    this.sequence.setChannel(this.selected, { [this.field]: Math.max(0, Math.min(127, Math.round(value))) })
  }
  private turn(delta: number) {
    this.put(this.sequence.channel(this.selected)[this.field] + delta)
  }
  private strip(n: number) {
    const part = this.sequence.channel(n)
    const k = this.field
    const label = name(n) + ' ' + midiDials[k][0]
    return html`<section ?data-selected=${n === this.selected} @focusin=${() => this.select(n)} @pointerdown=${() => this.select(n)}>
 <button class="number" aria-pressed=${n === this.selected} aria-label=${'Select ' + name(n)} @click=${() => this.select(n)}>${digits(n)}</button>
 ${this.project ? channelRouting(this.project, n) : null}
 <button aria-label=${name(n) + ' Program'} title="Program" @click=${() => this.select(n, 'program')}>${digits(part.program, 3)}</button>
 <button aria-label=${name(n) + ' Pan'} title="Pan" @click=${() => this.select(n, 'pan')}><i class="pot" style=${'--angle:' + (part.pan - 64) * 2 + 'deg'}></i></button>
 <button aria-label=${name(n) + ' Expression'} title="Expression" @click=${() => this.select(n, 'expression')}><i class="level" style=${'--val:' + (part.expression * 100) / 127 + '%'}></i></button>
 <div class="travel">${rangeInput({
   label,
   tip: 'Drag or use arrow keys to edit ' + label,
   value: part[k],
   min: 0,
   max: 127,
   step: 1,
   unit: '',
   change: value => {
     this.select(n)
     this.put(value)
   },
 })}</div>
 <strong>${data(part[k], k)}</strong>
 <div class="switches">${(['mute', 'solo'] as const).map(s => toggleButton({ text: s === 'mute' ? 'M' : 'S', label: name(n) + ' ' + s, pressed: part[s] }, () => this.sequence.setChannel(n, { [s]: !part[s] })))}</div>
 </section>`
  }
  private wheel(e: PointerEvent) {
    const el = e.currentTarget as HTMLElement
    if (e.type === 'pointerdown') {
      if (!e.isPrimary || e.button !== 0) return
      el.setPointerCapture(e.pointerId)
      this.drag = { id: e.pointerId, y: e.clientY, initial: this.sequence.channel(this.selected)[this.field] }
    } else if (this.drag?.id === e.pointerId)
      this.put(this.drag.initial + (this.drag.y - e.clientY) / (e.shiftKey ? 6 : 1.5))
  }
  private keys(e: KeyboardEvent) {
    const d: Record<string, number> = {
      ArrowUp: 1,
      ArrowDown: -1,
      ArrowRight: 1,
      ArrowLeft: -1,
      PageUp: 10,
      PageDown: -10,
      Home: -127,
      End: 127,
    }
    if (!Object.hasOwn(d, e.key)) return
    e.preventDefault()
    e.stopPropagation()
    this.turn(d[e.key]!)
  }
  private refreshOutput = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    this.project?.addEventListener('change', this.refreshOutput)
    this.output?.addEventListener('change', this.refreshOutput)
  }
  override disconnectedCallback() {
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
    const n = this.selected
    const [title, cc, reset] = midiDials[this.field]
    const value = this.sequence.channel(n)[this.field]
    return html`<article>
 <header><b>WM<span>16</span></b><em> MIDI CONTROL STATION</em><small><i></i> INT &nbsp; ${this.sequence.tempo} BPM</small></header>
 <main><div class="left"><div class="bezel"><div class="lcd">
 <div class="title"><b>MIXER</b><span>CH ${digits(n)}</span><span>${cc === null ? 'PC' : 'CC ' + digits(cc)} &nbsp;${title}</span><strong>${data(value, this.field)}</strong></div>
 <div class="scroll"><div class="strips" ?data-routing=${!!this.project}>
 <aside><b>PART</b>${this.project ? html`<span>MIDI To</span>` : null}<span>PGM</span><span>PAN</span><span>EXP</span><div>127<br>96<br>64<br>32<br>0</div><b>DATA</b><b>M / S</b></aside>
 ${channelNumbers.map(i => this.strip(i))}
 </div></div></div></div>
 <div class="keys">${midiFields.map((key, i) => html`<div><small>F${i + 1}</small>${toggleButton({ text: midiDials[key][0], pressed: this.field === key }, () => this.select(n, key))}</div>`)}
 <div><small>F5</small><button aria-label="Previous MIDI channel" @click=${() => this.select(n === 1 ? 16 : n - 1)}>◀ PART</button></div>
 <div><small>F6</small><button aria-label="Next MIDI channel" @click=${() => this.select(n === 16 ? 1 : n + 1)}>PART ▶</button></div></div></div>
 <div class="right"><div class="housing">
 <small>DATA ENTRY</small>
 <div role="slider" aria-label="Data wheel" tabindex="0" aria-valuemin="0" aria-valuemax="127" aria-valuenow=${value}
 aria-valuetext=${name(n) + ' ' + title + ' ' + data(value, this.field)}
 title="Drag up or down. Hold Shift for fine steps. Double-click for default." class="wheel" style=${'--angle:' + (value * 2.5 - 160) + 'deg'}
 @pointerdown=${this.wheel} @pointermove=${this.wheel} @lostpointercapture=${() => {
   delete this.drag
 }}
 @keydown=${this.keys} @dblclick=${() => this.put(reset)}
 @wheel=${(e: WheelEvent) => {
   e.preventDefault()
   this.turn(-Math.sign(e.deltaY))
 }}></div>
 <div class="adjust"><button aria-label="Decrement" @click=${() => this.turn(-1)}>−</button><button aria-label="Increment" @click=${() => this.turn(1)}>+</button></div>
 </div>
 <div class="pads">${channelNumbers.map(i => html`<button aria-label=${'Part ' + i} aria-pressed=${n === i} @click=${() => this.select(i)}>${digits(i)}</button>`)}</div></div>
 </main>${this.output ? this.sends(this.output) : null}</article>`
  }
}
customElements.define('midi-channel-mixer', MidiChannelMixer)
