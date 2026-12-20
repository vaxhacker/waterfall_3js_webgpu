import { html, LitElement, nothing } from 'lit'
import { shotFields, shots, shotTargets, type ShotKey, type ShotMove } from '../sim/shot'
import { foundation } from './foundation'
import { rangeField } from './range-field'
import { emit } from './fields'
import './preset-picker'
import controls from './styles/morph.css'
import styles from './styles/shot-controls.css'

const hints: Record<keyof typeof shots, string> = {
  'Slow push': 'Ease closer to the existing subject over the hold.',
  'Pull back': 'Lift and widen the view to reveal more of the landscape.',
  'Pool skim': 'Lower the eye toward the water in front of the impact.',
  'Into the spray': 'Move toward the landing band, just above the foam.',
  'Curtain pass': 'Travel beside the falling water at mid height.',
  'Over the lip': 'Climb toward the river and look over the crest.',
  'Wide orbit': 'Swing around the subject without changing the aim.',
}
const recipes = (Object.keys(shots) as (keyof typeof shots)[]).map((name) => ({
  name,
  patch: shots[name],
  description: hints[name],
}))
const keys = Object.keys(shotFields) as ShotKey[]
export class ShotControls extends LitElement {
  static override properties = { move: { attribute: false }, hold: { type: Number } }
  declare move: ShotMove | undefined
  declare hold: number
  static override styles = [...foundation, controls, styles]

  private edit(change: Partial<ShotMove>) {
    if (this.move) emit(this, 'edit-shot', { ...this.move, ...change })
  }
  private field(shot: ShotMove, key: ShotKey) {
    if (shot.target === 'View' && (key === 'strength' || key === 'across')) return nothing
    const [label, min, max, unit, tip] = shotFields[key]
    return rangeField({
      name: 'Move · ' + label,
      label,
      unit,
      tip,
      step: 1,
      value: shot[key],
      min: key === 'finish' ? Math.max(min, shot.start + 1) : min,
      max: key === 'start' ? Math.min(max, shot.finish - 1) : max,
      change: (value) => this.edit({ [key]: value }),
    })
  }
  protected override render() {
    const shot = this.move
    return html`<details>
      <summary>Camera move${shot ? ' · ' + shot.target : ''}</summary>
      <preset-picker subject="Camera moves" .recipes=${recipes} .settings=${shot}
        @tune=${(e: CustomEvent<ShotMove>) => {
          e.stopPropagation()
          emit(this, 'edit-shot', e.detail)
        }}></preset-picker>
      ${
        shot
          ? html`
        <small>${this.hold ? 'Moves during the hold. You can still steer.' : 'Give this shot a hold to see the move.'}</small>
        <label data-tip="Follow a point on the water or keep the scene’s aim.">Aim at
          <select aria-label="Move target" @change=${(e: Event) => {
            const target = (e.currentTarget as HTMLSelectElement).value as ShotMove['target']
            this.edit({ target, strength: shot.target === 'View' ? 100 : shot.strength })
          }}>
            ${shotTargets.map((name) => html`<option .selected=${shot.target === name}>${name}</option>`)}
          </select>
        </label>
        ${keys.map((k) => this.field(shot, k))}
        <button aria-description="Keep the camera path set by the scene itself." @click=${() => emit(this, 'edit-shot', null)}>Remove camera move</button>
      `
          : nothing
      }
    </details>`
  }
}
customElements.define('shot-controls', ShotControls)
