import { html } from 'lit'
import { rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import { channelNumbers, midiDials, midiFields, type MidiDial } from '@waterfallmusic/sdk/sequence'
import styles from './midi-mixer.css'

const digits = (n: number, width = 2) => String(n).padStart(width, '0')
const name = (n: number) => 'MIDI channel ' + n
const data = (n: number, key: MidiDial) =>
  key === 'pan' ? (n === 64 ? ' C ' : n < 64 ? 'L' + digits(64 - n) : 'R' + digits(n - 64)) : digits(n, 3)

/** Standalone 16-part surface. There is deliberately no reference to an audio bus. */
export class MidiChannelMixer extends SequencePanel {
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
  protected override render() {
    const n = this.selected
    const [title, cc, reset] = midiDials[this.field]
    const value = this.sequence.channel(n)[this.field]
    return html`<article>
 <header><b>WM<span>16</span></b><em> MIDI CONTROL STATION</em><small><i></i> INT &nbsp; ${this.sequence.tempo} BPM</small></header>
 <main><div class="left"><div class="bezel"><div class="lcd">
 <div class="title"><b>MIXER</b><span>CH ${digits(n)}</span><span>${cc === null ? 'PC' : 'CC ' + digits(cc)} &nbsp;${title}</span><strong>${data(value, this.field)}</strong></div>
 <div class="scroll"><div class="strips">
 <aside><b>PART</b><span>PGM</span><span>PAN</span><span>EXP</span><div>127<br>96<br>64<br>32<br>0</div><b>DATA</b><b>M / S</b></aside>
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
 </main></article>`
  }
}
customElements.define('midi-channel-mixer', MidiChannelMixer)
