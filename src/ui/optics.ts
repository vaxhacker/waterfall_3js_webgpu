import { html } from 'lit'
import { opticsRecipes, opticsDefaults } from '../sim/optics'
import './recipes'
import { SettingsPanel } from './fields'
import controlStack from './styles/control-stack.css'

class OpticalControls extends SettingsPanel {
  static override styles = [...super.styles, controlStack]

  protected override render() {
    return html`<recipe-buttons
        .recipes=${opticsRecipes}
        .base=${opticsDefaults}
        .settings=${this.settings}
        subject="light and time effects"
      ></recipe-buttons>
      <strong>Wave caustics</strong
      >${this.sliders('rayFocus', 'rayDepth', 'raySpread', 'rayPrism', 'rayContrast')}
      <strong>Long exposure</strong
      >${this.sliders('shutter', 'trailMix', 'trailThreshold', 'trailGain', 'trailTint', 'trailColor')}
      <strong>Time lens</strong
      ><small
        >Shift-click to position the lens. Only the waterfall spray changes speed. Objects keep their
        physics.</small
      >
      ${this.sliders('bubbleRadius', 'bubbleX', 'bubbleY', 'bubbleSpeed', 'bubbleEdge', 'bubbleScale', 'bubbleRim')}`
  }
}
customElements.define('optical-controls', OpticalControls)
