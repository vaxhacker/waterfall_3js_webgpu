import { css, html } from 'lit'
import { balls } from '../sim/settings'
import { SettingsPanel, emit } from './fields'
import { action } from './shared'

class ObjectControls extends SettingsPanel {
  static override styles = [
    ...super.styles,
    css`
      :host {
        position: absolute;
        bottom: calc(100% + 12px);
        left: 50%;
        transform: translateX(-50%);
        width: min(324px, 94vw);
      }
      section {
        padding: 14px;
        max-height: 65dvh;
        overflow: auto;
        display: grid;
        gap: 12px;
      }
      header {
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
    `,
  ]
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
