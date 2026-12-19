import { css, html } from 'lit'
import { opticsRecipes, opticsDefaults } from '../sim/optics'
import { SettingsPanel } from './fields'
class OpticalControls extends SettingsPanel {
  static override styles = [
    ...super.styles,
    css`
      :host {
        display: grid;
        gap: 13px;
      }
      div {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }
      button {
        flex: auto;
        border: 1px solid #ffffff33;
        padding: 7px;
        font-size: 12px;
      }
      button:hover {
        border-color: var(--aqua);
        color: var(--aqua);
      }
    `,
  ]
  protected override render() {
    return html`<div>
        ${Object.entries(opticsRecipes).map(([name, recipe]) => html`<button title=${`Reset light and time effects to ${name}`} @click=${() => this.tune({ ...opticsDefaults, ...recipe })}>${name}</button>`)}
      </div>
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
