import { html } from 'lit'
import type { DesignTransit } from '../sim/designer-flow'
import { curtainRecipes } from '../sim/whitewater'
import { emit, SettingsPanel } from './fields'
import styles from './styles/whitewater-studio.css'
import { curtainBank } from './whitewater'
import './curtain-section'
import './parameter-bank'
import './preset-picker'

/** The falling sheet, its impact and the spray it throws back. The picture
 * and the sliders under it edit the same settings. */
export class WhitewaterStudio extends SettingsPanel {
  static override properties = {
    live: { attribute: false },
    running: { type: Boolean },
    readTime: { attribute: false },
    readTransit: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare live?: SettingsPanel['settings']
  declare running?: boolean
  declare readTime?: () => number
  declare readTransit?: () => DesignTransit | undefined

  protected override render() {
    return html`
      <preset-picker instant compact subject="Whitewater" .recipes=${curtainRecipes} .settings=${this.settings}
        hint="Sets the falling sheet, the impact and its spray. Pool foam stays as it is."></preset-picker>
      <curtain-section .settings=${this.settings} .live=${this.live} .running=${this.running}
        .readTime=${this.readTime} .readTransit=${this.readTransit}></curtain-section>
      <parameter-bank .bank=${curtainBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>
      <footer>
        <button type="button" data-tip="Flow, lip, ribbons, nozzle and spray cone"
          @click=${() => emit(this, 'open-instrument', 'designer')}>Waterfall Designer ↗</button>
        <button type="button" data-tip="Splashes you make by hand"
          @click=${() => emit(this, 'open-instrument', 'splash')}>Splash ↗</button>
      </footer>`
  }
}
customElements.define('whitewater-studio', WhitewaterStudio)
