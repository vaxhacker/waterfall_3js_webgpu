import { html, LitElement } from 'lit'
import styles from '../styles/status-line.css'

/** The bar along the bottom: what the pointer or focus is on, then facts
 * about the page. */
export class StatusLine extends LitElement {
  static override styles = styles
  static override properties = { hint: {}, panes: { attribute: false } }
  declare hint: string
  declare panes: readonly string[]

  constructor() {
    super()
    this.hint = ''
    this.panes = []
  }
  protected override render() {
    return html`<span class="hint" aria-hidden="true">${this.hint}</span>${this.panes.map((text) => html`<span>${text}</span>`)}`
  }
}
customElements.define('status-line', StatusLine)

/** The words a control gives for the status bar, if it has any. */
export function hintOf(event: Event) {
  for (const node of event.composedPath()) {
    if (node === event.currentTarget) return ''
    if (node instanceof HTMLElement || node instanceof SVGElement) {
      const hint = (node as HTMLElement).dataset.hint
      if (hint) return hint
    }
  }
  return ''
}
