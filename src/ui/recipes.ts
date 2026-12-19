import { foundation } from './foundation'
import { css, html, LitElement } from 'lit'
import type { Settings } from '../sim/settings'
import { emit } from './fields'

/** A small, keyboard-accessible recipe bank shared by inspector sections. */
export class RecipeButtons extends LitElement {
  static override properties = { recipes: { attribute: false }, base: { attribute: false }, subject: {} }
  declare recipes: Readonly<Record<string, Partial<Settings>>>
  declare base: Partial<Settings>
  declare subject: string
  static override styles = [
    ...foundation,
    css`
      :host {
        display: flex;
        flex-wrap: wrap;
        gap: 5px;
      }
      button {
        flex: auto;
        border: 1px solid #ffffff33;
        padding: 7px;
        font-size: 12px;
      }
      button:hover {
        border-color: var(--aqua);
        color: var(--aqua);
      }
    `,
  ]
  protected override render() {
    return Object.entries(this.recipes).map(
      ([name, values]) =>
        html` <button
          data-tip=${`Set ${this.subject} to ${name}.`}
          @click=${() => emit(this, 'tune', { ...this.base, ...values })}
        >
          ${name}
        </button>`,
    )
  }
}
customElements.define('recipe-buttons', RecipeButtons)
