import { html, nothing } from 'lit'
import { drumDials, drumVelocityKeys } from '@waterfallsim/studio/scene/break-score'
import { LevelBank } from '@waterfallsim/studio/ui/level-bank'
import styles from './styles/break-velocity.css'

const keys = drumVelocityKeys
const flat = Object.fromEntries(keys.map(key => [key, drumDials.defaults[key]]))

class BreakVelocity extends LevelBank {
  static override styles = [...super.styles, styles]
  protected readonly lanes = keys
  protected readonly maximum = drumDials.controls.audioBreakVelocity1[2]
  protected nameAt(i: number) { return drumDials.controls[keys[i]!][0] }
  protected tipAt(i: number) { return drumDials.advice[keys[i]!] }

  protected override render() {
    const s = this.authored
    const key = keys[this.selected]
    if (!key) return nothing
    const label = drumDials.controls[key][0]
    const live = this.settings[key]
    return html`<section aria-label="Kit velocity">
      <div class="face">
        <div class="scale"><b>Velocity</b><span>0–125%</span></div>
        <div class="bank">${keys.map((k, i) => this.thumb(k, i))}</div>
        <div class="numbers">
          ${keys.map((k, i) => html`<label for=${k} ?data-selected=${this.selected === i}
            ?data-routed=${!!this.settings.routes[k]} data-tip=${`Select ${drumDials.controls[k][0]} for exact entry or modulation.`}>${s[k]}<span>%</span></label>`)}
        </div>
      </div>
      <div class="detail">
        <div class="amount">
          <span>Beat ${this.selected + 1}</span>
          ${this.exact(this.selected)}
        </div>
        ${this.routing(key, label)}
        <span class="guide" data-tip=${this.tip}>${live !== s[key]
          ? html`<output aria-live="off">Live ${live}%</output>` : 'Drag across beats to shape the kit'}</span>
        <div class="actions">
          <button type="button" aria-label="Undo velocity change" data-tip="Restore the last velocity stroke or reset."
            ?disabled=${!this.undoable} @click=${this.restore}>Undo</button>
          <button type="button" data-tip="Reset all eight kit velocities to 100%. Keep trims and mappings."
            ?disabled=${keys.every(k => s[k] === flat[k])} @click=${() => this.commit(flat)}>Reset velocity</button>
        </div>
      </div>
    </section>`
  }
}
customElements.define('break-velocity', BreakVelocity)
