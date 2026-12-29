import { html, LitElement, nothing } from 'lit'
import { matchMarks, matchRecipes } from '@waterfallsim/studio/scene/match-cut'
import {
  transitionFields,
  transitionDefaults,
  modeFields,
  type TransitionShape,
  type TransitionKey,
} from '@waterfallsim/studio/scene/transition'
import { emit } from '@waterfallsim/studio/ui/events'
import { rangeField } from '@waterfallsim/sdk/controls'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import controls from './styles/morph.css'
import styles from './styles/match.css'
import '@waterfallsim/studio/ui/preset-picker'

type Point = [number, number, number]
const base = Object.fromEntries(modeFields.Match.map((k) => [k, transitionDefaults[k]]))
export class MatchControls extends LitElement {
  static override properties = {
    settings: { attribute: false },
    flipped: { type: Boolean },
    pair: { type: Boolean },
    message: { state: true },
  }
  declare settings: TransitionShape
  declare flipped: boolean
  declare pair: boolean
  declare message: string
  static override styles = [...foundation, controls, styles]

  private change(patch: Partial<TransitionShape>) {
    this.message = ''
    emit(this, 'shape-change', patch)
  }
  private pick(a: boolean) {
    let mark: Point | undefined
    emit(this, 'read-mark', (point: Point | undefined) => { mark = point })
    const read = (p: Point | undefined) => {
      if (!p) {
        this.message = 'Pin a point on a surface with Probe first.'
        return
      }
      const [x, y, z] = p.map((n) => Math.round(n * 100) / 100) as Point
      if (![x, y, z].every((v) => Number.isFinite(v) && Math.abs(v) <= 160)) {
        this.message = 'That point is too far away. Pin a nearer surface.'
        return
      }
      this.change(
        a
          ? { matchFrom: 4, matchAX: x, matchAY: y, matchAZ: z }
          : { matchTo: 4, matchBX: x, matchBY: y, matchBZ: z },
      )
      this.message = 'Using the last pinned point.'
    }
    read(mark)
  }
  private slider(key: TransitionKey, label = transitionFields[key].label) {
    const { min, max, step, unit, hint } = transitionFields[key]
    return rangeField({
      label,
      min,
      max,
      step,
      unit,
      tip: hint,
      value: this.settings[key],
      change: (n) => this.change({ [key]: n }),
    })
  }
  private point(a: boolean) {
    const side = a !== this.flipped ? 'A' : 'B'
    const key = a ? 'matchFrom' : 'matchTo'
    const v = this.settings[key]
    const label = this.pair ? 'Scene ' + side : transitionFields[key].label
    const hint = transitionFields[key].hint
    return html`<div class="mark">
      <label data-tip=${hint}>${label}
      <select aria-label=${label + ' landmark'} aria-description=${hint}
        @change=${(e: Event) => this.change({ [key]: (e.currentTarget as HTMLSelectElement).selectedIndex })}>
        ${matchMarks.map((name, i) => html`<option .selected=${v === i}>${name}</option>`)}
      </select></label>
      <button type="button" aria-label=${'Use probe · ' + label}
        aria-description="Use the last point you pinned on a surface with Probe. This saves its position in metres."
        @click=${() => this.pick(a)}>Use probe</button>
    </div>
    ${v < 3 ? this.slider(a ? 'matchFromLane' : 'matchToLane', label + ' · Lane') : nothing}
    ${v === 4 ? (['X', 'Y', 'Z'] as const).map((axis) => this.slider(a ? `matchA${axis}` : `matchB${axis}`, label + ' · ' + axis)) : nothing}`
  }
  protected override render() {
    return html`<preset-picker instant subject="Match cuts" .recipes=${matchRecipes} .settings=${this.settings} .base=${base}
      @tune=${(e: CustomEvent<Partial<TransitionShape>>) => {
        e.stopPropagation()
        this.change(e.detail)
      }}></preset-picker>
      ${this.point(!this.flipped)}
      ${this.point(this.flipped)}
      <p role="status">${this.message || 'Out of view or behind terrain, the cut softens to a dissolve.'}</p>
      ${this.slider('matchX')}${this.slider('matchY')}
      ${this.slider('matchBlend')}${this.slider('matchStrength')}
      ${this.slider('matchZoom')}${this.slider('matchLimit')}${this.slider('matchPause')}`
  }
}
customElements.define('match-controls', MatchControls)
