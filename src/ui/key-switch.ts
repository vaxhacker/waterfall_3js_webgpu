import { html, LitElement, svg } from 'lit'
import { brassDefs, dot, glowDefs } from './brass-art'
import { emit } from './events'
import focus from './styles/focus.css'
import styles from './styles/key-switch.css'

/** A key in a lock with a lamp above it. `key-turn` asks for the other
 * position. The lamp has its own color because turning the key only asks for
 * power: `hue` says what came of it. */
export class KeySwitch extends LitElement {
  static override properties = { label: {}, on: { type: Boolean, reflect: true }, hue: {} }
  static override styles = [focus, styles]
  declare label: string
  declare on: boolean
  /** Lamp color. Empty while it is dark. */
  declare hue: string
  constructor() {
    super()
    this.label = ''
    this.on = false
    this.hue = ''
  }
  protected override render() {
    const { hue } = this
    return html`<button type="button" role="switch" aria-label=${this.label} aria-checked=${this.on}
      @click=${() => emit(this, 'key-turn', !this.on)}>
      <svg aria-hidden="true" viewBox="0 0 120 150"><defs>${brassDefs}${glowDefs(hue || '#4b4550')}</defs>
        ${hue ? svg`<circle class="glow" cx="60" cy="24" r="24" fill="url(#glow)"/>` : ''}
        ${dot(60, 24, 12, 'url(#rim)', '#171018')}${dot(60, 24, 9, 'url(#bead)')}
        ${dot(60, 96, 44, 'url(#rim)', '#171018')}${dot(60, 96, 38, 'url(#face)', '#000')}
        <path d="M60 64v-5M92 96h5" stroke="#e9c485" stroke-width="2" stroke-linecap="round"/>
        ${dot(60, 96, 25, '#211e28', '#0009')}
        <g class="key"><path fill-rule="evenodd" fill="url(#gold)" stroke="#2a180c"
          d="M60 62a18 16 0 0 1 8 30v6l-3 3v26l-5 5-5-5v-26l-3-3v-6a18 16 0 0 1 8-30Zm0 9a7 6 0 1 0 0 12 7 6 0 0 0 0-12Z"/></g></svg></button>`
  }
}
customElements.define('key-switch', KeySwitch)
