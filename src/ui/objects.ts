import { html } from 'lit'
import { balls } from '../sim/settings'
import { ToolControls } from './tool-popover'

class ObjectControls extends ToolControls {
  protected override render() {
    return html`<tool-popover heading="Objects" close-label="Close object settings" .inline=${this.inline}>
      ${this.select('Drop object', 'ball', balls)}
      <small>Click the pool to drop. Flick to throw. Existing objects keep their material and size.</small>
      ${this.sliders('radius', 'dropHeight', 'force', 'bounce', 'wake', 'buoyancy', 'gravity')}
    </tool-popover>`
  }
}
customElements.define('object-controls', ObjectControls)
