import toolpopoverStyles from './styles/tool-popover.css'
import { html } from 'lit'
import { balls } from '../sim/settings'
import { SettingsPanel, emit } from './fields'
import { action } from './shared'

class ObjectControls extends SettingsPanel {
  static override styles = [...super.styles, toolpopoverStyles]
  protected override render() {
    return html`<section class="glass">
      <header>
        <h2>Objects</h2>
        ${action('close', 'Close object settings', () => emit(this, 'dismiss', null))}
      </header>
      ${this.select('Drop object', 'ball', balls)}
      <small>Click the pool to drop. Flick to throw. Existing objects keep their material and size.</small>
      ${this.sliders('radius', 'dropHeight', 'force', 'bounce', 'wake', 'buoyancy', 'gravity')}
    </section>`
  }
}
customElements.define('object-controls', ObjectControls)
