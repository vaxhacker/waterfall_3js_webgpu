import { LitElement, css, html } from 'lit'
import { choiceMenu } from '@waterfallmusic/sdk/choice'
import '@waterfallmusic/sdk/dropdown'
import type { WaveBits, WaveDither } from '@waterfallmusic/sdk/wave'

export const waveDepths: readonly WaveBits[] = [16, 24, 32]
export interface WaveFormat {
  bits: WaveBits
  dither?: WaveDither
}

/** Controlled WAV fields for any stereo source. No project, job or storage access.
 * @fires format-change Only the setting the user changed.
 */
export class MusicWaveFormat extends LitElement {
  static override properties = {
    bits: { type: Number },
    dither: { type: String },
  }
  declare bits: WaveBits
  declare dither: WaveDither
  static override styles = css`
    :host { display:grid; gap:6px 10px; grid-template-columns:repeat(auto-fit,minmax(min(100%,132px),1fr)) }
    label { display:grid; min-width:0; gap:3px; font-weight:bold }
    music-dropdown, select { box-sizing:border-box; min-height:36px; min-width:0; width:100%; padding:4px 8px;
      color:var(--field-ink,#1c2229); background:var(--field-face,white); border:1px solid #656872;
      border-radius:4px; font:13px Arial,sans-serif; cursor:pointer; --drop-focus:var(--field-focus,#24574e) }
    music-dropdown:focus { outline:2px solid var(--field-focus,#24574e) }
    music-dropdown[disabled] { opacity:.7; cursor:default }
    small { grid-column:1/-1; font-size:12px; line-height:1.35 }
    @media(pointer:coarse) { music-dropdown, select { min-height:44px } }
  `
  private choose(detail: Partial<WaveFormat>) {
    this.dispatchEvent(new CustomEvent('format-change', { detail, bubbles: true, composed: true }))
  }
  protected override render() {
    const bits = this.bits ?? 16
    const float = bits === 32
    const off = float || this.dither === 'off'
    return html`<label>Bit depth${choiceMenu(
      html,
      { label: 'Bit depth', choices: ['16 bit', '24 bit', '32 bit float'] },
      waveDepths.indexOf(bits),
      index => this.choose({ bits: waveDepths[index]! }),
    )}</label>
    <label>Dither${choiceMenu(
      html,
      { label: 'Dither', choices: ['Auto', 'Off'], disabled: float },
      off ? 1 : 0,
      index => this.choose({ dither: index ? 'off' : 'auto' }),
    )}</label>
    <small>${
      float
        ? '32-bit float keeps the mix undithered.'
        : off
          ? 'No dither. Use this if you already added it.'
          : 'Triangular dither for the final WAV. Keeps quiet fades smooth.'
    }</small>`
  }
}
customElements.define('music-wave-format', MusicWaveFormat)
