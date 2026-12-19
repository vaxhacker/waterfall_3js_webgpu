import { html } from 'lit'
import { angleOfView, focalLength, irisKit, lensExposure, primeKit } from '../sim/lens'
import { SettingsPanel } from './fields'
import './settings-details'
import './recipes'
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
    return html` <output aria-live="off"
        >${mm.toFixed(1)} mm · ${angleOfView(s).toFixed(1)}° vertical ·
        ƒ/${s.fStop.toFixed(2).replace(/0$/, '')}</output
      >
      <recipe-buttons .recipes=${lenses} .settings=${s} subject="focal length"></recipe-buttons>
      ${this.slider('lensMm')}
      ${s.lensMm === 0 ? this.slider('fov') : html`<small>Choose Auto for angle of view. Focus stays at ${s.focus.toFixed(1)} m.</small>`}
      ${this.sliders('sensor', 'focus', 'fStop', 'aperture')}
      <settings-details heading="Aperture & exposure">
        <recipe-buttons .recipes=${irisKit} .settings=${s} subject="aperture"></recipe-buttons>
        <small
          >Entrance pupil ${(mm / s.fStop).toFixed(1)} mm · 1/${Math.round(s.exposureTime)} s ·
          ${lensExposure(s).toFixed(2)} EV before ISO.</small
        >
        ${this.sliders('exposureLink', 'exposureTime', 'neutralDensity', 'exposure', 'iso')}
      </settings-details>
      <settings-details heading="Bokeh & iris">
        ${this.sliders('bokeh', 'blades', 'roundIris', 'irisAngle', 'stretchLens')}
      </settings-details>
      <settings-details heading="Focus pull">
        ${this.sliders('tiltFocus', 'focusPull', 'pullRate')}
      </settings-details>`
  }
}
customElements.define('lens-controls', LensControls)
