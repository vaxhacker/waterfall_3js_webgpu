import { html, nothing } from 'lit'
import { airLoad, filmPhase, flightPresets, saturation, waterFilm } from '@waterfallsim/studio/scene/decompression'
import { airTime, fallTime } from '@waterfallsim/studio/scene/nappe'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import '@waterfallsim/studio/ui/preset-picker'
import layout from './styles/control-stack.css'

/** Live wet-film state for one reference flight. The scope text is always
 * present so the result stays in view as a value crosses the phase boundary. */
export class FlightPressure extends SettingsPanel {
  static override styles = [...super.styles, layout]

  protected override render() {
    const s = this.settings
    const wet = waterFilm(s) > 0
    const coolable = s.gasPressure < saturation(50)
    const skin = filmPhase(s, fallTime(s))
    const drag = airLoad(s) * 100
    const percent = (n: number) => (100 * n).toFixed(1) + '%'
    const result = !wet
      ? 'Water cooling needs unfrozen Water in the mix.'
      : !coolable
        ? 'Drop below 12,350 Pa to model surface cooling.'
        : !s.escapeRate
          ? 'Vapour escape is off. Air pressure still changes drag.'
          : skin.vapour === 0
            ? 'Cooling starts below ' + saturation(s.jetTemp).toFixed(0) + ' Pa at this temperature.'
            : `${skin.temperature.toFixed(1)} °C · ${percent(skin.ice)} ice · ${percent(skin.vapour)} vapour`
    return html`
      <preset-picker subject="Flight pressure" instant .recipes=${flightPresets}
        .settings=${s} hint="Change only the falling film and air pressure. Gravity, sky and pool stay as set."></preset-picker>
      ${this.slider('gasPressure')}
      <small>${drag < 0.1 ? '<0.1' : drag.toFixed(1)}% air drag · ${airTime(s).toFixed(2)} s from lip to pool<br>
        ${result}</small>
      ${wet && coolable ? this.sliders('jetTemp', 'skinDepth', 'escapeRate') : nothing}
      ${this.sliders('boilAway', 'boilLevel', 'boilBank')}
    `
  }
}
customElements.define('flight-pressure', FlightPressure)
