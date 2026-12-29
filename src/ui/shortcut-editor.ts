import { html, LitElement, type PropertyDeclarations } from 'lit'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { emit } from '@waterfallsim/studio/ui/events'
import controls from './styles/binding-controls.css'
import styles from './styles/shortcut-editor.css'

/** Renders the commands of a shortcut scope. The owner parses keys, rejects
 * conflicts and persists the accepted layout. Only the active button learns. */
export class ShortcutEditor<Action extends string = string> extends LitElement {
  static override styles = [controls, styles]
  static override properties: PropertyDeclarations = {
    scope: {}, commands: { attribute: false }, layout: { attribute: false },
    chord: { attribute: false }, assign: { attribute: false },
    learning: { state: true }, conflict: { state: true },
  }
  declare scope: string
  declare commands: Readonly<Record<Action, readonly [string, string]>>
  declare layout: Readonly<Record<Action, string>>
  declare chord: (event: KeyboardEvent) => string
  declare assign: (action: Action, key: string) => string
  declare private learning: Action | undefined
  declare private conflict: string

  private bind(action: Action, key: string) {
    this.conflict = this.assign(action, key)
    if (!this.conflict) this.learning = undefined
  }
  private capture(event: KeyboardEvent, action: Action) {
    if (this.learning !== action || event.key === 'Tab') return
    event.preventDefault()
    event.stopPropagation()
    const key = this.chord(event)
    if (key && !event.repeat) this.bind(action, key)
  }
  protected override render() {
    const actions = Object.keys(this.commands) as Action[]
    return html`<details>
      <summary>${this.scope} shortcuts</summary>
      <slot></slot>
      <small role="status">${this.conflict}</small>
      ${actions.map(action => {
        const [name] = this.commands[action]
        return html`<div>
          <span>${name}</span>
          <button aria-label=${'Rebind ' + name} aria-pressed=${this.learning === action}
            @blur=${() => { this.learning = undefined; this.conflict = '' }}
            @click=${() => {
              emit(this, 'learn-shortcut', action)
              this.learning = this.learning === action ? undefined : action
            }}
            @keydown=${focusedKey((e: KeyboardEvent) => this.capture(e, action))}
          >${this.learning === action ? 'Press a key…' : this.layout[action] || 'Unbound'}</button>
          <button aria-label=${'Unbind ' + name} @click=${() => this.bind(action, '')}>Clear</button>
        </div>`
      })}
      <button @click=${() => emit(this, 'reset-shortcuts', null)}>Restore ${this.scope} defaults</button>
    </details>`
  }
}
customElements.define('shortcut-editor', ShortcutEditor)
