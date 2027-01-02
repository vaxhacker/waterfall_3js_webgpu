import { css, html, LitElement } from 'lit'

/** A read-only bank of lamps, least significant bit at the left. */
export class MusicRegisterStrip extends LitElement {
  static override properties = {
    value: { type: Number },
    bits: { type: Number },
    label: {},
    prefix: {},
  }
  declare value: number
  declare bits: number
  declare label: string
  declare prefix: string

  constructor() {
    super()
    this.value = 0
    this.bits = 32
    this.label = 'Register'
    this.prefix = 'S'
  }

  static override styles = css`
    :host {
      display: grid;
      grid-template-columns: repeat(var(--bits), minmax(0, 1fr));
      gap: 2px;
      height: var(--lamp-height, 11px);
      margin: 10px 5px 8px;
    }
    i {
      background: var(--lamp-off, #071955);
      border-radius: 1px;
      box-shadow: inset 0 1px 1px #0004;
    }
    i:nth-child(8n):not(:last-child) { margin-right: 2px }
    i.on {
      background: var(--lamp-on, #9befff);
      box-shadow: 0 0 5px var(--lamp-glow, #39ccff);
    }
  `

  protected override render() {
    const count = Math.max(1, Math.min(32, Math.floor(this.bits) || 1))
    const lamps = Array.from({ length: count }, (_, i) => (this.value >>> i) & 1)
    this.style.setProperty('--bits', String(count))
    this.setAttribute('role', 'img')
    this.setAttribute('aria-label', this.label + ' ' + lamps.join(''))
    return lamps.map((bit, i) => html`<i class=${bit ? 'on' : ''} title=${this.prefix + (i + 1)}></i>`)
  }
}
if (!customElements.get('music-register-strip'))
  customElements.define('music-register-strip', MusicRegisterStrip)
