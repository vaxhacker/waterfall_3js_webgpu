import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, type TemplateResult } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { arrowStep, oneWay, PressDrag, snap, wheelStep } from '@waterfallsim/studio/ui/press-drag'
import styles from './styles/key-rack.css'

export interface RackKey {
  id: string
  /** Printed on the key. */
  label: string
  /** Spoken name, when the print is short for it. */
  name?: string
  icon?: TemplateResult
  /** Lit from inside, whether or not it is the chosen one. */
  on?: boolean
  /** The state in words, for a key that reports something. */
  text?: string
  hint?: string
  /** A key with a range is also a control: drag it, step it or turn the
   * wheel over it. */
  range?: { value: number, min: number, max: number, step: number }
  /** The setting behind the key, for a jump from search. */
  setting?: string
  /** Leads to another window. */
  away?: boolean
}

/** A row of keys that share one frame. One key can be chosen. Keys with a
 * range change their value when dragged, so a press and a drag are separate.
 *
 * Colors come from --rack-face, --rack-ink, --rack-lit and --rack-well. A
 * console of another material styles the parts `rack`, `key` and `lit`.
 * @fires pick with the id of a pressed key
 * @fires adjust with the id and new value of a dragged key */
export class KeyRack extends LitElement {
  static override styles = styles
  static override properties = { keys: { attribute: false }, chosen: {}, label: {} }
  declare keys: readonly RackKey[]
  declare chosen: string
  declare label: string
  private readonly gesture = new PressDrag()

  constructor() {
    super()
    this.keys = []
    this.chosen = this.label = ''
  }
  private pick({ id }: RackKey) { emit(this, 'pick', id) }
  private set({ id, range }: RackKey, value: number) {
    if (!range) return
    const next = snap(value, range.min, range.max, range.step)
    if (next !== range.value) emit(this, 'adjust', { id, value: next })
  }
  private start(event: PointerEvent, key: RackKey) {
    const { range } = key, travel = oneWay()
    if (!range) return
    this.gesture.start(event, {
      press: () => this.pick(key),
      move: (across, down) => this.set(this.keys.find(k => k.id === key.id) ?? key, range.value + travel(across, down) / 200 * (range.max - range.min)),
    })
  }
  private step(event: KeyboardEvent, key: RackKey) {
    const step = key.range && arrowStep(event)
    if (!step || !key.range) return
    event.preventDefault()
    event.stopPropagation()
    this.set(key, key.range.value + (step[0] + step[1]) * key.range.step)
  }
  private turn(event: WheelEvent, key: RackKey) {
    const step = key.range && wheelStep(event)
    if (!step || !key.range) return
    event.preventDefault()
    this.set(key, key.range.value + step * key.range.step)
  }
  protected override render() {
    return html`<div part="rack" role="group" aria-label=${this.label}>${this.keys.map(key => {
      const lit = key.id === this.chosen || !!key.on
      return html`<button type="button" part=${lit ? 'key lit' : 'key'} data-key=${key.id} data-setting=${key.setting ?? nothing} class=${key.range ? 'moves' : ''}
        aria-label=${(key.name ?? key.label) + (key.text ? ' · ' + key.text : '')} aria-pressed=${key.away ? nothing : lit} ?data-lit=${lit}
        aria-description=${key.hint ?? nothing} data-tip=${key.hint ?? nothing}
        @click=${(e: MouseEvent) => { if (!key.range || !e.detail) this.pick(key) }}
        @pointerdown=${(e: PointerEvent) => this.start(e, key)} @pointermove=${this.gesture.move} @pointerup=${this.gesture.end}
        @pointercancel=${this.gesture.cancel} @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.step(e, key))} @wheel=${(e: WheelEvent) => this.turn(e, key)}
      >${key.icon ?? nothing}<span>${key.label}</span></button>`
    })}</div>`
  }
}
customElements.define('key-rack', KeyRack)
