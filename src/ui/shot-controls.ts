import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, LitElement, nothing } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { shotFields, shots, shotTargets, type ShotKey, type ShotMove } from '@waterfallsim/studio/scene/shot'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { rangeField } from '@waterfallsim/sdk/controls'
import { emit } from '@waterfallsim/studio/ui/events'
import '@waterfallsim/studio/ui/preset-picker'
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
  static override properties = { pathSeconds: { type: Number }, move: { attribute: false }, hold: { type: Number }, cue: { type: Number } }
  declare pathSeconds?: number
  declare cue: number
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
    const seconds = this.pathSeconds
    if (seconds) {
      const length = Math.round(seconds * 100)
      const rest = Math.round(this.hold * 100) - length
      const timing = rest === 0 ? 'Full path' : rest > 0 ? 'Hold last frame for ' + (rest / 100).toFixed(2) + ' s'
        : 'Exit at ' + this.hold.toFixed(2) + ' s'
      return html`<div class="path" title="Local recording overrides the scene camera here. The next scene starts at its first frame.">
        <strong>${appTitles.pathfinder}</strong> · ${(length / 100).toFixed(2)} s
        <div>${timing}</div>
      </div><slot></slot>`
    }
    const shot = this.move
    return html`<details ?data-move=${!!shot}>
      <summary>Camera move<span>${shot ? shot.target : 'Off'}</span></summary>
      ${keyed(this.cue, html`<preset-picker compact instant subject="Camera moves" .recipes=${recipes} .settings=${shot}
        @tune=${(e: CustomEvent<ShotMove>) => {
          e.stopPropagation()
          emit(this, 'edit-shot', e.detail)
        }}></preset-picker>`)}
      ${
        shot
          ? html`
        ${this.hold ? nothing : html`<small>Give this shot a hold to see the move.</small>`}
        <div class="aim">
        <label data-tip="Follow a point on the water or keep the scene’s aim.">Aim at
          <select aria-label="Move target" @change=${(e: Event) => {
            const target = (e.currentTarget as HTMLSelectElement).value as ShotMove['target']
            this.edit({ target, strength: shot.target === 'View' ? 100 : shot.strength })
          }}>
            ${shotTargets.map((name) => html`<option .selected=${shot.target === name}>${name}</option>`)}
          </select>
        </label>
        <button aria-label="Remove camera move" data-tip="Keep the camera path set by the scene itself." @click=${() => emit(this, 'edit-shot', null)}>Remove</button>
        </div>
        ${keys.map((k) => this.field(shot, k))}
      `
          : nothing
      }
    </details><slot></slot>`
  }
}
customElements.define('shot-controls', ShotControls)
