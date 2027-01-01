import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, svg } from 'lit'
import { syrups } from '@waterfallsim/studio/ui/liquid-programs'
import { syrupBank } from '@waterfallsim/studio/ui/syrup'
import { recipeSwatches } from '@waterfallsim/studio/ui/liquid-swatches'
import { PourPanel } from '@waterfallsim/studio/ui/pour-panel'
import styles from './styles/walker-house.css'

const leaf = html`<svg viewBox="0 0 72 76" fill="none" aria-hidden="true">
  <path d="M36 4L42 19 51 14 47 34 58 24 60 30 70 29 66 41 70 44 50 56 53 63 38 60 37 73 34 73 34 60 17 63 21 56 2 44 6 41 2 29 12 30 14 24 25 34 21 14 30 19Z" fill="#a63e20" stroke="#733019"/>
  <path d="M36 61V14M11 36L36 56 62 36M26 23L36 44 46 23M14 53L31 52M41 52L58 53M27 46L22 36M45 46L50 36" stroke="#f8c780" stroke-width="1.4"/>
</svg>`

// Individually cut silhouettes keep the tree line legible even in a small window.
const trees = [[15,74,40],[29,75,61],[43,74,45],[56,74,33],[68,51,34],[82,43,27],[92,40,19],
  [155,51,23],[180,62,43],[196,69,34],[263,74,56],[276,76,40]] as const
const woodcut = html`<svg class="woodcut" viewBox="0 0 292 92" aria-hidden="true" fill="none" stroke="currentColor" stroke-linejoin="round">
  <circle cx="121" cy="29" r="21" fill="#e88c40" stroke="none"/>
  <g stroke="#954119" opacity=".8">
    ${Array.from({length: 15}, (_, i) => svg`<path d="M121 6V${i%2 ? 3 : 0}" transform=${`rotate(${i*12 - 84} 121 29)`}/>`)}
    <path d="M42 10h22m14 3h19M38 21h65m-13-4h22M141 21h55m-17-7h22m-48 2h13m28 9h32m10-6h26"/>
  </g>
  <path d="M8 51L44 36 63 39 90 25 134 32 163 24 203 43 262 33 285 52V75H8Z" fill="#edcc91"/>
  <g fill="#76906e">
    <path d="M26 59L70 38H102L110 29H143L148 34H169L175 46L216 59H275V74H28Z"/>
    <path d="M35 63L67 49H88V44H102L86 75H37Z"/>
    <path d="M152 53L171 51V46L197 52V69H155Z"/>
  </g>
  <path stroke="#fff1c8" d="M71 46h14m-2-4h15M55 55h28m-13 4h9m72-20h14m-12 6h11m-7 10h12M48 68h28"/>
  <path fill="currentColor" d="M70 70L78 57 84 56 87 49 96 47 98 37 107 30H145L144 43 152 44 156 58 163 53 172 59 183 57 198 74Z"/>
  <path d="M17 73Q53 68 84 73H169L217 67 277 74 218 81 120 87 40 80Z" stroke="none" fill="#94b69a"/>
  <path d="M67 73Q77 64 88 68Q98 63 100 49L102 35Q103 28 111 28H136Q142 28 142 36L144 53Q145 61 152 64Q157 60 163 67Q176 66 180 73Z" fill="#fff3ce"/>
  <path stroke="#236354" stroke-width="1.5" d="M113 28Q106 28 106 36T101 60M111 39L110 55 105 64M118 28Q115 29 115 38L114 49M122 41L122 60M126 43V56M130 31Q132 43 132 52L135 66M137 37Q137 57 142 60M108 68Q99 62 92 71M151 70Q144 62 136 70"/>
  <path stroke="#fff1c8" d="M96 50L91 52 90 59 85 60M84 64l8-2M149 50l1 8m11 2l5 4m-57-32h9m16 2h4M91 74h47m10 2h19"/>
  <g transform="translate(99 8)scale(.88)">
  <g fill="#faf1d4" stroke-width="1.5">
    <path d="M106 71V49L126 35H169L185 49V71Z"/>
    <path d="M154 35V22H161V35M153 22H162"/>
    <path d="M99 52L124 31H171L191 52H145L124 35Z" fill="#f5cb7d"/>
    <path d="M107 53V70H145V51M113 70V53H128V70M120 53V69"/>
  </g>
  <path d="M149 54H183V69H149Z" fill="currentColor"/>
  <path stroke="#f8c477" stroke-width="4" d="M155 58v6m6-6v6m10-6v6m6-6v6"/>
  <path d="M119 45h9m-8 2h7m-20 8h6m-6 4h6m-6 4h6m-6 4h6m14-12h17m-17 4h17m-17 4h17m-17 4h17M135 54V69M146 49h39m-41-2h38m-41-2h38m-41-2h38m-41-2h38m-41-2h38m-41-2h38M156 20C147 17 159 10 140 11Q123 13 117 6M161 19C173 6 140 9 138 4"/>
  </g>
  ${trees.map(([x,y,h]) => svg`<path transform=${`translate(${x} ${y})scale(${h/60})`} fill="currentColor"
    d="M0-60L-8-37-4-39-12-23-6-25-16-8-3-10-2 0H2L3-10 16-8 6-25 12-23 4-39 8-37Z"/>`)}
  <path d="M8 75H73M170 74H284M25 78H90M44 82H87M127 79H258M187 82H239M61 86H113M92 75C128 80 37 80 134 83M157 74Q179 77 142 77M137 86h48m-70-6h-13m18 9h38"/>
</svg>`

const samples = recipeSwatches(syrups)

export class WalkerHouse extends PourPanel {
  static override styles = [...super.styles, styles]
  protected override render() {
    const [landing, optics, shared] = syrupBank.groups
    return html`<article class="device walker" aria-label=${appTitles.walker}>
      <header>
        <h2>${leaf}${appTitles.walker}</h2>
        ${woodcut}
        <preset-picker instant compact .swatches=${samples} subject="Syrup" .bank=${appBanks.walker} .settings=${this.settings}></preset-picker>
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
