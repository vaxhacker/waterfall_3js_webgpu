import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { keyStyles } from '@waterfallsim/studio/ui/control-styles'
import { icon } from '@waterfallsim/studio/ui/icons'
import group from './styles/choice-group.css'
import styles from './styles/view-switch.css'

export const views = ['grid', 'list'] as const
export type View = (typeof views)[number]
const names = { grid: ['gallery', 'Names only'], list: ['list', 'List with descriptions'] } as const

/** The view last chosen in this browser. */
export function loadView(key: string): View {
  try {
    return localStorage.getItem(key) === 'list' ? 'list' : 'grid'
  } catch {
    return 'grid'
  }
}
export function saveView(key: string, view: View) {
  try {
    localStorage.setItem(key, view)
  } catch {
    // The choice still holds until the page closes.
  }
}

/** Two keys that swap a catalog between a grid of names and a list with
 * descriptions. The catalog owns the choice and hears `view-change`. */
export class ViewSwitch extends LitElement {
  static override properties = { view: {} }
  static override styles = [...keyStyles, group, styles]
  declare view: View
  constructor() {
    super()
    this.view = 'grid'
  }
  protected override render() {
    return html`<div role="group" aria-label="View">${views.map((view) => {
      const [mark, name] = names[view]
      return html`<button type="button" aria-label=${name} title=${name} aria-pressed=${this.view === view}
        @click=${() => { if (this.view !== view) emit(this, 'view-change', view) }}>${icon(mark, 15)}</button>`
    })}</div>`
  }
}
customElements.define('view-switch', ViewSwitch)
