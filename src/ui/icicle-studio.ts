import { html } from 'lit'
import type { Settings } from '../sim/settings'
import { SettingsPanel } from './fields'
import './ice-balance'
import './ice-curtain'
import { iceChanged } from './ice-forms'
import styles from './styles/icicle-studio.css'

/** Every control of the Ice waterfall folder around a picture of the ice. */
export class IcicleStudio extends SettingsPanel {
  static override styles = [...super.styles, styles]
  static override properties = {
    live: { attribute: false, hasChanged: iceChanged },
    running: { type: Boolean },
    preview: { type: Boolean },
    readTime: { attribute: false },
  }
  declare live?: Settings
  declare running?: boolean
  declare preview?: boolean
  declare readTime?: () => number

  constructor() {
    super()
    this.compactSliders = true
  }

  protected override render() {
    const s = this.settings, now = this.live ?? s
    return html`<article aria-label="Icicle" ?inert=${this.preview}>
      <header>
        <h1><svg viewBox="0 0 34 30" width="34" height="30" aria-hidden="true">
          <path d="M1 1H33V6H1Z" fill="#dff4fd"/>
          <path d="M3 6H10L7 22ZM12 6H22L17 30ZM24 6H31L28 17Z" fill="#74c3e6"/>
        </svg>Icicle</h1>
        <ice-balance .asked=${s} .now=${now} .running=${this.running && !this.preview} .readTime=${this.readTime}></ice-balance>
      </header>
      <ice-curtain .settings=${s} .live=${now} ?running=${this.running && !this.preview} ?preview=${this.preview}></ice-curtain>
      <div class="controls">
        <section aria-label="Icicles"><h2>Icicles</h2>
          ${this.sliders('freeze', 'icicles', 'iceRidge', 'iceDrip')}</section>
        <section aria-label="Look"><h2>Look</h2>
          ${this.sliders('translucency', 'iceScatter', 'iceVeins', 'iceFissure')}</section>
        <section aria-label="Cold air"><h2>Cold air</h2>
          ${this.sliders('airTemp', 'iceHours', 'iceGrowth')}</section>
        <section aria-label="Pool and frost"><h2>Pool and frost</h2>
          ${this.sliders('iceGlaze', 'iceGrain', 'frost')}</section>
      </div>
    </article>`
  }
}
customElements.define('icicle-studio', IcicleStudio)
