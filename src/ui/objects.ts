import { html, nothing } from 'lit'
import { dropObjects } from '../sim/settings'
import { ToolControls } from './tool-popover'

class ObjectControls extends ToolControls {
  protected override render() {
    return html`<tool-popover instrument="Drop" heading="Objects" close-label="Close object settings" .inline=${this.inline}>
      ${this.settings.ball === 'Stick' ? nothing : this.trace('objects')}
      ${this.select('Drop object', 'ball', dropObjects)}
      ${
        this.settings.ball === 'Stick'
          ? html`
        <small>Click to toss the stick or drag to place it. ${
          this.settings.fire
            ? 'Heat the tip at the fire, pick it up, then toss it into the pool.'
            : 'The fire is off. The stick can still land in the river or pool.'
        }</small>
        ${this.toolDials('steam', 'steamFade', 'fireDrying')}
        ${this.slider('gravity')}
      `
          : html`
        ${this.toolDials('radius', 'dropHeight', 'force')}
        ${this.sliders('bounce', 'wake', 'buoyancy', 'gravity')}
      `
      }
    </tool-popover>`
  }
}
customElements.define('object-controls', ObjectControls)
