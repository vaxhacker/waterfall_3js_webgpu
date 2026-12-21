import { html, svg } from 'lit'
import { syrups } from './liquid-programs'
import { syrupBank } from './syrup'
import { recipeSwatches } from './liquid-swatches'
import { PourPanel } from './pour-panel'
import styles from './styles/walker-house.css'

const leaf = html`<svg viewBox="0 0 72 76" fill="none" aria-hidden="true">
  <path d="M36 4L42 19 51 14 47 34 58 24 60 30 70 29 66 41 70 44 50 56 53 63 38 60 37 73 34 73 34 60 17 63 21 56 2 44 6 41 2 29 12 30 14 24 25 34 21 14 30 19Z" fill="#a63e20" stroke="#733019"/>
  <path d="M36 61V14M11 36L36 56 62 36M26 23L36 44 46 23M14 53L31 52M41 52L58 53M27 46L22 36M45 46L50 36" stroke="#f8c780" stroke-width="1.4"/>
</svg>`

// Individually cut silhouettes keep the tree line legible even in a small window.
const trees = [[14,74,36], [27,74,54], [41,73,47], [61,74,25], [78,75,35], [94,76,42],
  [197,76,32], [209,76,52], [224,76,45], [245,75,64], [262,75,44], [277,75,30]] as const
const woodcut = html`<svg class="woodcut" viewBox="0 0 292 92" aria-hidden="true" fill="none" stroke="currentColor">
  <circle cx="95" cy="32" r="20" fill="#e2924b" stroke="none"/>
  <g stroke="#954119" opacity=".8">
    ${Array.from({length: 9}, (_, i) => svg`<path d="M96 7v-5" transform=${`rotate(${i*19 - 76} 95 32)`}/>`)}
    <path d="M39 19H84M68 23h37m-49 4h28m-33-12h16M179 13h46m-53 5h33m-23 5h55"/>
  </g>
  <path d="M2 52L37 37 45 39 78 29 105 44 132 33 165 44 191 33 212 37 236 26 289 55V76H2Z" fill="#edcc91"/>
  ${[0, 3, 6, 10].map(i => svg`<path transform=${`translate(0 ${i})`} stroke-width=".8"
    d="M36 50L76 34 105 46 127 39M179 48L191 40 210 44 236 30 275 55"/>`)}
  <path fill="#76906e" d="M8 56Q81 37 137 60T285 52V71H8Z"/>
  <path d="M6 63Q84 45 114 62M187 65Q242 58 277 65M37 60L63 59M56 54L87 55" stroke="#fff1c8"/>
  <path fill="#fff1ce" d="M4 71Q55 59 128 67T284 69L268 78H20Z"/>
  <g fill="#faf1d4" stroke-width="1.5">
    <path d="M106 71V49L126 35H169L185 49V71Z"/>
    <path d="M154 35V22H161V35M153 22H162"/>
    <path d="M99 52L124 31H171L191 52H145L124 35Z" fill="#f5cb7d"/>
    <path d="M107 53V70H145V51M113 70V53H128V70M120 53V69"/>
  </g>
  <path d="M149 54H183V69H149Z" fill="currentColor"/>
  <path stroke="#f8c477" stroke-width="4" d="M155 58v6m6-6v6m10-6v6m6-6v6"/>
  <path d="M119 45h9m-8 2h7m-20 8h6m-6 4h6m-6 4h6m-6 4h6m14-12h17m-17 4h17m-17 4h17m-17 4h17M135 54V69M146 49h39m-41-2h38m-41-2h38m-41-2h38m-41-2h38m-41-2h38m-41-2h38M156 20C147 17 159 10 140 11Q123 13 117 6M161 19C173 6 140 9 138 4"/>
  ${trees.map(([x,y,h]) => svg`<path transform=${`translate(${x} ${y})scale(${h/60})`} fill="currentColor"
    d="M0-60L-8-37-4-39-12-23-6-25-16-8-3-10-2 0H2L3-10 16-8 6-25 12-23 4-39 8-37Z"/>`)}
  <path d="M8 75H284M28 78H127M44 82H115M160 78H258M185 82H239M61 86H160M147 73C113 79 180 80 167 87M132 73Q108 78 128 79"/>
</svg>`

const samples = recipeSwatches(syrups)

export class WalkerHouse extends PourPanel {
  static override styles = [...super.styles, styles]
  protected override render() {
    const [landing, optics, shared] = syrupBank.groups
    return html`<article class="device walker" aria-label="Walker House">
      <header>
        <h2>${leaf}Walker House</h2>
        ${woodcut}
        <preset-picker instant compact .swatches=${samples} subject="Syrup" .recipes=${syrups} .settings=${this.settings}></preset-picker>
      </header>
      <div class="main">
        ${this.scope(true)}
        <div class="drawing">
          ${this.bank('Temperature & draw', syrupBank.fields)}
          ${this.bank(landing.title, landing.fields)}
          ${this.bank(optics.title, optics.fields)}
        </div>
      </div>
      ${this.bank(shared.title, shared.fields, false)}
    </article>`
  }
}
customElements.define('walker-house', WalkerHouse)
