import { html, LitElement, svg } from 'lit'
import styles from './bit-display.css'

/** A single sample. Hold the labels and clock with the bits so a frozen
 * display never shows an earlier value against a newly selected source. */
export interface BitFrame {
  word: number
  bar: number
  step: number
  running: boolean
  inputs: readonly string[]
  field: string
  value: number
  outputs: readonly (readonly [string, number])[]
}

const pad = (n: number) => String(n).padStart(2, '0')
const digit = (bit: number) => svg`<svg viewBox="0 0 16 28" aria-hidden="true">
  <path opacity=${bit ? 0.08 : 1} d="M2 1h12l-3 3H5ZM1 2l3 3v6l-3 3ZM1 15l3 2v6l-3 3ZM2 27l3-3h6l3 3Z"/>
  <path d="M15 2v12l-3-3V5ZM15 15v11l-3-3v-6Z"/>
  <path opacity=".08" d="M2 14l3-1.6h6l3 1.6-3 1.6H5Z"/>
</svg>`

/** A read-only, low-bit-first monitor. Freezing a sample is local to this
 * element and never asks the transport or instrument to pause. */
export class MusicBitDisplay extends LitElement {
  static override styles = styles
  static override properties = { frame: { attribute: false }, held: { state: true } }
  declare frame?: BitFrame
  declare private held: BitFrame | undefined

  protected override render() {
    const f = this.held ?? this.frame
    if (!f) return null
    const bits = Array.from({ length: 32 }, (_, i) => (f.word >>> i) & 1)
    const names = new Set(f.inputs)
    const hex = (f.word >>> 0).toString(16).padStart(8, '0').toUpperCase()
    return html`<section aria-label="32-bit shift register">
      <header>
        <span class="state" data-held=${!!this.held}>${this.held ? 'Frozen' : f.running ? 'Live' : 'Stopped'}</span>
        <span>Bar ${pad(f.bar)} · Step ${pad(f.step)}</span>
        <button type="button" title=${this.held ? 'Follow the sequencer again' : 'Freeze only the display. Playback continues.'}
          @click=${() => {
            this.held = this.held ? undefined : this.frame
          }}>
          ${this.held ? 'Unfreeze' : 'Freeze bits'}
        </button>
      </header>
      <div class="glass">
        <div class="heading"><span>Shift register</span><span>HEX ${hex}</span></div>
        <div class="matrix" role="img" aria-label=${bits.map((b, i) => 'S' + pad(i + 1) + ' ' + b).join(', ')}>
          ${bits.map((bit, i) => {
            const tap = 'S' + pad(i + 1)
            return html`<span class="cell" data-bit=${bit} ?data-source=${names.has(tap)}>
              ${tap}${digit(bit)}</span>`
          })}
        </div>
        <div class="inputs">
          <strong>${f.field}</strong>
          ${f.inputs.map((name, i) => html`<span>${name} <b>${(f.value >>> i) & 1}</b></span>`)}
        </div>
        <div class="outputs">
          ${f.outputs.map(([label, value]) => html`<span>${label} <b>${value}</b></span>`)}
        </div>
      </div>
      <footer>${
        this.held
          ? 'Display frozen · Playback unaffected'
          : f.inputs.some(name => name.startsWith('S'))
            ? 'Underlined taps feed ' + f.field
            : 'S01 is the newest bit · Dark cells are 1'
      }</footer>
    </section>`
  }
}
if (!customElements.get('music-bit-display')) customElements.define('music-bit-display', MusicBitDisplay)
