import { html } from 'lit'
import { randomHolds, randomKinds, readRandomChoices, type RandomChoices } from '../sim/random-mode'
import { AnchoredPanel } from './anchored-panel'
import { emit } from './events'
import { foundation } from './foundation'
import { icon } from './icons'
import panel from './styles/anchored-panel.css'
import styles from './styles/random-panel.css'
import segments from './styles/segments.css'
import select from './styles/select.css'
import actions from './styles/tour-actions.css'

const storageKey = 'waterfallsim.random.v1'

export function loadRandomChoices() {
  try {
    return readRandomChoices(localStorage.getItem(storageKey))
  } catch {
    return readRandomChoices(null)
  }
}
export function saveRandomChoices(choices: RandomChoices) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(choices))
  } catch {
    // The choice still holds until the page closes.
  }
}

/** Random mode, beside the Random button: what to show, how long to stay with
 * a scene, and Start or Stop. Fires `random-change` with the choices,
 * `random-start` and `random-stop`. */
export class RandomPanel extends AnchoredPanel {
  static override styles = [...foundation, panel, segments, select, actions, styles]
  static override properties = { choices: { attribute: false }, running: { type: Boolean } }
  declare choices: RandomChoices
  declare running: boolean

  protected get entry() {
    return this.renderRoot.querySelector<HTMLElement>('.play')
  }
  private change(patch: Partial<RandomChoices>) {
    emit(this, 'random-change', { ...this.choices, ...patch })
  }
  private run = () => {
    this.close()
    emit(this, this.running ? 'random-stop' : 'random-start', null)
  }

  protected override render() {
    const { kind, hold } = this.choices
    return html`<div class="panel" popover="manual" role="dialog" aria-label="Random mode">
      <strong>Random mode</strong>
      <div class="segments" role="group" aria-label="What to show">${randomKinds.map((name) => html`
        <button type="button" aria-pressed=${name === kind} @click=${() => this.change({ kind: name })}>${name}</button>`)}
      </div>
      <label class="row">Stay with a scene
        <span class="input"><select ?disabled=${kind === 'Tours'}
          @change=${(e: Event) => this.change({ hold: Number((e.currentTarget as HTMLSelectElement).value) })}>
          ${randomHolds.map((seconds) => html`<option value=${seconds} .selected=${seconds === hold}>${
            seconds < 60 ? `${seconds} s` : `${seconds / 60} min`}</option>`)}
        </select>${icon('down', 15)}</span>
      </label>
      <div class="actions"><button type="button" class="play" @click=${this.run}>
        ${this.running ? 'Stop' : html`${icon('play', 14)}Start`}</button></div>
    </div>`
  }
}
customElements.define('random-panel', RandomPanel)
