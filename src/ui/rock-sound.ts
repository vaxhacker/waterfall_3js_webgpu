import { html, LitElement } from 'lit'
import { rockSounds, type RockSound as Sound } from '../sim/placed-rocks'
import { emit } from './events'
import styles from './styles/rock-sound.css'

/** What plays when water strikes the picked rock.
 * @fires sound-pick with its name */
export class RockSound extends LitElement {
  static override styles = styles
  static override properties = { sound: {}, disabled: { type: Boolean } }
  declare sound: Sound
  declare disabled: boolean
  constructor() {
    super()
    this.sound = 'Off'
    this.disabled = false
  }
  protected override render() {
    return html`<span id="name">Hit sound</span><div role="group" aria-labelledby="name">${rockSounds.map(name => html`<button type="button"
      data-sound=${name} aria-pressed=${!this.disabled && this.sound === name} aria-label=${name} title=${name} ?disabled=${this.disabled} @click=${() => emit(this, 'sound-pick', name)}>${name.replace('Steel pan', 'Pan')}</button>`)}</div>`
  }
}
customElements.define('rock-sound', RockSound)
