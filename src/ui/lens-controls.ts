import { html } from 'lit'
import { extensionLoss, macroKit, reproduction, workingDistance } from '../sim/close-focus'
import { angleOfView, focalLength, irisKit, lensExposure, primeKit } from '../sim/lens'
import { emit, SettingsPanel } from './fields'
import './settings-details'
import './preset-picker'
import stack from './styles/control-stack.css'

const lenses = [
  {
    name: 'Auto',
    patch: { lensMm: 0 },
    description: 'Use the vertical field of view and sensor height to determine the focal length.',
  },
  ...primeKit,
]
export class LensControls extends SettingsPanel {
  static override styles = [...super.styles, stack]
  protected override render() {
    const s = this.settings
    const mm = focalLength(s)
    const m = reproduction(s, mm)
    return html` <output aria-live="off"
        >${mm.toFixed(1)} mm · ${angleOfView(s).toFixed(1)}° vertical ·
        ƒ/${s.fStop.toFixed(2).replace(/0$/, '')}</output
      >
      <preset-picker .recipes=${lenses} .settings=${s} subject="focal length"></preset-picker>
      ${this.slider('lensMm')}
      ${s.lensMm === 0 ? this.slider('fov') : html`<small>Choose Auto to set the field of view directly.</small>`}
      ${this.sliders('sensor', 'fStop', 'aperture')}
      ${m ? html`<small>Adjust Fine focus in the macro lens.</small>` : this.slider('focus')}
      <button type="button" class="toggle" aria-description="Choose a surface in the scene to set the focal distance and stop focus travel."
        @click=${()=>emit(this,'pick-lens','focus')}>Pick focus in scene</button>
      <settings-details heading="Macro lens" ?open=${m > 0}>
        <button type="button" class="toggle" aria-description="Frame the picked surface at one eighth life size with a 100 mm lens."
          @click=${()=>emit(this,'pick-lens','macro')}>Pick macro subject · 1∶8</button>
        <small>These ratios move toward the current camera target.</small>
        <preset-picker .recipes=${macroKit} .settings=${s} subject="macro lens"></preset-picker>
        ${this.slider('macroRatio')}
        ${
          m > 0
            ? html`<output aria-live="off">
          ${(1000 * workingDistance(s, mm)).toFixed(1)} mm working distance ·
          ${(mm * m).toFixed(1)} mm extension · ƒ/${(s.fStop * (1 + m)).toFixed(1)} effective ·
          ${(s.sensor / m).toFixed(1)} mm frame height at focus · ${extensionLoss(s, mm).toFixed(2)} EV loss
        </output>`
            : ''
        }
        ${this.sliders('macroRail', 'macroFocus', 'macroStack', 'macroSweep', 'macroVignette', 'macroComp')}
        ${m ? this.slider('pullRate') : ''}
      </settings-details>
      <settings-details heading="Aperture & exposure">
        <preset-picker .recipes=${irisKit} .settings=${s} subject="aperture"></preset-picker>
        <small
          >Entrance pupil ${(mm / s.fStop).toFixed(1)} mm · 1/${Math.round(s.exposureTime)} s ·
          ${lensExposure(s).toFixed(2)} EV before ISO. Set ISO and exposure in Darkroom.</small
        >
        ${this.sliders('exposureLink', 'exposureTime', 'neutralDensity')}
      </settings-details>
      <settings-details heading="Bokeh & iris">
        ${this.sliders('bokeh', 'blades', 'roundIris', 'irisAngle', 'stretchLens')}
      </settings-details>
      <settings-details heading="Focus pull">
        ${this.slider('tiltFocus')}
        ${m ? html`<small>Use Focus travel in the macro lens for millimetre adjustments.</small>` : this.sliders('focusPull', 'pullRate')}
      </settings-details>`
  }
}
customElements.define('lens-controls', LensControls)
