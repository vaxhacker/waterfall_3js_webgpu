import { css, html, LitElement } from 'lit'
import { foundation } from '../packages/waterfall-core/src/ui/foundation'
import { ToolbarConfig } from '../packages/waterfall-core/src/ui/toolbar-config'
import { toolbarStyles } from '../packages/waterfall-core/src/ui/toolbar-styles'
import { ToolbarWorkspace } from '../packages/waterfall-core/src/ui/toolbar-workspace'

// A second consumer with one bar, one custom command and no simulator shell.
export class ToolbarHost extends LitElement {
  static styles = [...foundation, ...toolbarStyles, css`
    :host { display: block; padding: 12px; }
    .utilities { display: flex; gap: 4px; }
  `]
  updates = 0
  launches = []
  connectedCallback() {
    this.workspace ??= new ToolbarWorkspace(this, {
      launch: id => this.launches.push(id),
      selectors: { utilities: ':is(.record,.bar-pin)' },
      chooseShortcut() {},
      resetLauncher() {},
    }, new ToolbarConfig(() => localStorage, this.id))
    super.connectedCallback()
  }
  render() {
    this.updates++
    const bars = this.workspace
    return html`<header class="top"><div class="utilities" ${bars.icons.utilities.bind}>
      <button ${bars.layout.bind} @click=${bars.layout.open}>Arrange</button>
      <button class="record" aria-label="Record">Record</button>
      ${bars.controls('utilities', () => new Set())}
    </div>${bars.panels()}</header>`
  }
}
