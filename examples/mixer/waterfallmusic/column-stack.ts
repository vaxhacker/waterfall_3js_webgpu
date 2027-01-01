import { css, html, LitElement } from 'lit'

/** One column in signal order. The rack owns the scroll position.
 * @slot the devices on the track
 */
export class ColumnStack extends LitElement {
  static override styles = css`
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      align-content: start;
      gap: 6px;
      min-width: 0;
    }
  `
  protected override render() {
    return html`<slot></slot>`
  }
}
if (!customElements.get('column-stack')) customElements.define('column-stack', ColumnStack)

declare global {
  interface HTMLElementTagNameMap {
    'column-stack': ColumnStack
  }
}
