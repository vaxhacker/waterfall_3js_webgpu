import { html } from 'lit'
import { dropObjects } from '../sim/settings'
import { ToolControls } from './tool-popover'

class ObjectControls extends ToolControls {
  protected override render() {
    return html`<tool-popover heading="Objects" close-label="Close object settings" .inline=${this.inline}>
      ${this.select('Drop object', 'ball', dropObjects)}
      ${
        this.settings.ball === 'Stick'
          ? html`
        <small>Click to toss the stick or drag to place it. ${
          this.settings.fire
            ? 'Heat the tip at the fire, pick it up, then toss it into the pool.'
            : 'The fire is off. The stick can still land in the river or pool.'
        }</small>
        ${this.sliders('gravity', 'steam', 'steamFade', 'fireDrying')}
      `
          : html`
        <small>Click to drop. Flick to throw. Existing objects keep their material and size.</small>
        ${this.sliders('radius', 'dropHeight', 'force', 'bounce', 'wake', 'buoyancy', 'gravity')}
      `
      }
    </tool-popover>`
  }
}
customElements.define('object-controls', ObjectControls)
