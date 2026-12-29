import { html, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { match, route, waterwaySettings } from '@waterfallsim/studio/scene/waterway'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import styles from './styles/entrances.css'

type Entry = Settings['waterwayEntry']
const [title, choices] = waterwaySettings.choices.waterwayEntry

// Front elevations. Keep the waterline at the same height for comparison.
function elevation(entry: Entry) {
  const frame = () => {
    switch (entry) {
      case 'Match':
        return svg`<path d="M11 43V18H34M86 18H109V43M11 50H36M84 50H109" stroke-dasharray="4 4"/>
          <path d="M60 6Q61 24 78 25Q61 27 60 42Q58 27 42 25Q58 24 60 6Z" class="brass"/>
          <path d="M84 9V23M77 16H91M35 27V37M30 32H40"/>`
      case 'Rock ledge':
        return svg`<path class="stone" d="M4 59L9 40L24 32L35 44L55 46L78 42L90 28L105 35L116 58L110 68L87 62L70 72L42 65L13 70Z"/>
          <path d="M7 47L22 46L24 32M22 46L32 54L25 68M36 44L35 64M90 28L95 47L106 51L105 35M95 47L84 53L89 63M12 57L21 54L16 65M105 56L110 60"/>`
      case 'Concrete spillway':
        return svg`<path class="stone" d="M12 19H31V40H89V19H108V69H12Z"/>
          <path d="M12 26H31M89 26H108M20 26V69M100 26V69M31 40V69M89 40V69M20 42H31M89 42H100"/>
          ${[44, 51, 58, 65].map(y => svg`<rect x="24" y=${y} width="72" height="4" class="stone"/>`)}`
      case 'Steel floodgate':
        return svg`<path class="stone" d="M14 10H106V18H101V68H89V18H31V68H19V18H14Z"/>
          <path d="M19 18H101M24 19V66M96 19V66M50 9V5H70V9"/>
          <path class="stone" d="M31 20H89V39H31Z"/>
          ${[38,45,52,59,66,73,80].map(x => svg`<path d=${`M${x} 20v19`}/>`)}
          <path class="brass" d="M29 38H91V42H29Z"/>`
      case 'Round tunnel':
        return svg`<circle class="stone" cx="60" cy="40" r="34"/><circle class="opening" cx="60" cy="40" r="27"/>
          <path d="M37 41a23 23 0 0 1 46 0M26 40H33M87 40H94M60 6V13M36 16L41 21M84 16L79 21"/>
          <path class="brass" d="M54 18H66V20H54Z"/>`
      case 'Roman arch':
        return svg`<path class="stone" d="M24 69V42a36 36 0 0 1 72 0V69H86V42a26 26 0 0 0-52 0V69Z"/>
          ${[-72,-54,-36,-18,18,36,54,72].map(a => svg`<path transform=${`rotate(${a} 60 42)`} d="M60 6V16"/>`)}
          <path class="brass" d="M54 5H66L64 19H56Z"/>
          <path class="stone" d="M20 39H38V44H20ZM82 39H100V44H82Z"/>
          <path d="M24 53H34M86 53H96M24 62H34M86 62H96"/>`
      case 'Drain pipes':
        return svg`<rect class="stone" x="5" y="17" width="110" height="49"/>
          ${[24,60,96].map(x => svg`<circle cx=${x} cy="39" r="17"/><circle class="opening" cx=${x} cy="39" r="13"/>`)}`
      case 'Infinity edge':
        return svg`<path class="stone" d="M6 41H114V62H6Z"/>
          <path d="M6 47H114M6 55H114M13 47V62M21 47V62M29 47V62M91 47V62M99 47V62M107 47V62"/>
          <path class="brass" d="M6 41H114V44H6Z"/>
          <path d="M14 35H47M55 35H68M74 35H106M44 29H78"/>`
      case 'Open air':
        return svg`<circle cx="80" cy="23" r="10" class="brass"/>
          <path d="M4 44L26 23L47 44M35 32L45 21L64 40M75 44L101 28L116 44M7 50H32M88 50H112M16 39L25 31L29 35"/>`
    }
  }
  return svg`<svg viewBox="0 0 120 78" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round">
    ${frame()}
    ${(entry === 'Drain pipes' ? [24,60,96] : [60]).map(x => svg`<g transform=${`translate(${x} 44) scale(${entry === 'Drain pipes' ? 0.39 : 1} 1)`}>
      <path class="water" d="M-23 0Q-22 14-29 30H29Q22 14 23 0Z"/>
      <path class="foam" d="M-18 4L-19 15M-16 21L-18 27M-9 7L-11 25M1 3V16M2 20V27M10 9L12 23M17 4L18 13M19 17L22 28"/>
    </g>`)}
  </svg>`
}

/** A choice changes only the structure at the lip. Automatic stays automatic
 * across scene and supply changes, even when it matches a fixed choice. */
class Entrances extends SettingsPanel {
  static override properties = { live: { attribute: false } }
  static override styles = [...super.styles, styles]
  declare live?: Settings

  protected override render() {
    const s = this.live ?? this.settings
    const selected = this.settings.waterwayEntry
    const auto = s.riverEnabled ? match({ ...route(s), entry: 'Match' }).entry : 'Scene intake'
    return html`<section>
      <header>
        <div><small>${title}</small>
          <strong role="status">${selected === 'Match' ? `Auto · ${auto}` : selected}</strong>
        </div>
        ${this.pin('waterwayEntry', title)}
      </header>
      <div role="radiogroup" aria-label=${title}>
        ${guard([selected], () => choices.map(entry => html`<label>
          <input type="radio" name="entrance" data-setting="waterwayEntry" value=${entry}
            aria-label=${entry === 'Match' ? 'Auto' : entry} .checked=${selected === entry}
            @change=${() => this.tune({ waterwayEntry: entry })}>
          ${elevation(entry)}
          <span>${entry === 'Match' ? 'Auto' : entry}</span>
        </label>`))}
      </div>
    </section>`
  }
}
customElements.define('entrances-studio', Entrances)
