import { html, LitElement } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from '../styles/focus.css'
import styles from '../styles/options-panel.css'
import '@waterfallsim/studio/ui/reference/option-set'
import '@waterfallsim/studio/ui/reference/tool-key'

/** Size of the reading text, as a multiple of the normal one. */
export const sizes = { normal: { label: 'Normal', scale: 1 }, large: { label: 'Large', scale: 1.15 }, largest: { label: 'Largest', scale: 1.32 } } as const
export interface Preferences {
  size: keyof typeof sizes
  /** Water in the diagrams may move by itself. */
  moving: boolean
}

/** A small panel of choices about the encyclopedia itself. */
export class OptionsPanel extends LitElement {
  static override styles = [focus, styles]
  static override properties = { preferences: { attribute: false } }
  declare preferences: Preferences
  override focus() {
    this.renderRoot.querySelector<HTMLElement>('section')?.focus()
  }
  private set(change: Partial<Preferences>) {
    emit(this, 'prefer', { ...this.preferences, ...change })
  }
  protected override render() {
    const { size, moving } = this.preferences
    return html`<section role="dialog" aria-label="Options" tabindex="-1">
      <b aria-hidden="true">Options</b>
      <div>
        <option-set label="Reading text" .value=${size} .options=${Object.entries(sizes).map(([id, { label }]) => ({ id, label, hint: 'Sets the size of the article text' }))}
          @choose=${(e: CustomEvent<Preferences['size']>) => this.set({ size: e.detail })}></option-set>
        <option-set label="Diagrams" .value=${moving ? 'moving' : 'still'}
          .options=${[{ id: 'moving', label: 'Water moves', hint: 'Lets water run in the diagrams' }, { id: 'still', label: 'Pictures stay still', hint: 'Holds the diagrams still until you change something' }]}
          @choose=${(e: CustomEvent<string>) => this.set({ moving: e.detail === 'moving' })}></option-set>
        <tool-key label="OK" hint="Closes the options" @click=${() => emit(this, 'done', null)}></tool-key>
      </div>
    </section>`
  }
}
customElements.define('options-panel', OptionsPanel)
