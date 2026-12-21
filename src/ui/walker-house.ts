import { html } from 'lit'
import { syrups } from './liquid-programs'
import { syrupBank } from './syrup'
import { recipeSwatches } from './liquid-swatches'
import { PourPanel } from './pour-panel'
import styles from './styles/walker-house.css'

const sugarHouse = html`<svg aria-hidden="true" viewBox="0 0 88 62" fill="none" stroke="currentColor" stroke-width="1.5">
  <path d="M2 49h84M8 53h72M17 57h54M24 49V31h40v18M20 31l13-14h27l10 14H20L34 17l13 14M46 31v18M52 17V9h6v8"/>
  <path d="M30 49V36h11v13M35.5 36v13M54 37h5v5h-5zM55 7Q50 4 55 1M14 47V26M6 43l8-17 8 17Zm-1 4h16M74 47V18M67 35l7-17 8 17Zm0 1-4 8h21l-4-8"/>
  <circle cx="34" cy="25" r="2"/><path d="M25 19A20 20 0 0 1 49 8M17 18A25 25 0 0 1 44 3"/>
</svg>`

const samples = recipeSwatches(syrups)

export class WalkerHouse extends PourPanel {
  static override styles = [...super.styles, styles]
  protected override render() {
    const [landing, optics, shared] = syrupBank.groups
    return html`<article class="device walker" aria-label="Walker House">
      <header>
        <h2>${sugarHouse}Walker House</h2>
        <preset-picker instant compact .swatches=${samples} subject="Syrup" .recipes=${syrups} .settings=${this.settings}></preset-picker>
      </header>
      <div class="main">
        ${this.scope(true)}
        <div class="drawing">
          ${this.bank('Temperature & draw', syrupBank.fields)}
          ${this.bank(landing.title, landing.fields)}
        </div>
      </div>
      ${this.bank(optics.title, optics.fields)}
      ${this.bank(shared.title, shared.fields)}
    </article>`
  }
}
customElements.define('walker-house', WalkerHouse)
