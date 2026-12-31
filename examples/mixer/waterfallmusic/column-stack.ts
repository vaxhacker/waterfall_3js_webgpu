import { css, html, LitElement } from 'lit'

/** Stacks what it holds, one thing under the other. Children with `slot="side"`
 * stand in a second column to the right, from the top again.
 *
 * Only the slot decides on the column, so a child that changes it is never
 * mounted again. It keeps its state, its scroll place and the focus.
 *
 * With `apart` the second column leaves this element. It fills the height of
 * the nearest positioned element around it, `--side-inset` from its edges and
 * `--side-width` wide, and scrolls by itself. The owner keeps that space free.
 *
 * @csspart side the second column
 * @slot the first column
 * @slot side the second column
 */
export class ColumnStack extends LitElement {
  static override properties = {
    split: { type: Boolean, reflect: true },
    apart: { type: Boolean, reflect: true },
  }
  static override styles = css`
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      align-items: start;
      gap: 6px;
      min-width: 0;
    }
    div {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      align-content: start;
      gap: 6px;
      min-width: 0;
    }
    :host(:not([split])) .side {
      display: none;
    }
    :host([split]:not([apart])) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    :host([split][apart]) .side {
      position: absolute;
      inset-block: var(--side-inset, 0);
      inset-inline-end: var(--side-inset, 0);
      width: var(--side-width, 50%);
      overflow: auto;
      overscroll-behavior: contain;
      scrollbar-width: thin;
      scrollbar-color: inherit;
    }
  `
  /** Something stands in the second column. */
  declare split: boolean
  /** The second column stands beside an element further out. */
  declare apart: boolean

  constructor() {
    super()
    this.split = this.apart = false
  }
  protected override render() {
    return html`<div><slot></slot></div><div class="side" part="side"><slot name="side"></slot></div>`
  }
}
if (!customElements.get('column-stack')) customElements.define('column-stack', ColumnStack)

declare global {
  interface HTMLElementTagNameMap {
    'column-stack': ColumnStack
  }
}
