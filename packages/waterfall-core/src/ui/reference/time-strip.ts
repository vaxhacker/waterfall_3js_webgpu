import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, svg, type PropertyValues } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from '../styles/focus.css'
import scroll from '../styles/period-scroll.css'
import styles from '../styles/time-strip.css'
import { rollKey, rollTo } from '@waterfallsim/studio/ui/reference/roll-list'
import { lengthForMarks, spread } from '@waterfallsim/studio/ui/reference/time-lanes'

export interface Moment {
  id: string
  /** Where it belongs along the strip, 0 to 1. */
  at: number
  /** The date as people write it. */
  when: string
  title: string
}
export interface DateMark {
  at: number
  label: string
}
const card = 156
const row = 45
const rows = 5
const pad = 18

/** Dated cards over a ruler. A thin line drops from each to its date. */
export class TimeStrip extends LitElement {
  static override styles = [focus, scroll, styles]
  static override properties = { label: {}, moments: { attribute: false }, marks: { attribute: false }, chosen: {}, width: { state: true } }
  declare label: string
  /** In order of time. */
  declare moments: readonly Moment[]
  declare marks: readonly DateMark[]
  declare chosen: string
  declare private width: number
  private readonly resize = new ResizeObserver(([entry]) => (this.width = Math.floor(entry!.contentRect.width)))

  constructor() {
    super()
    this.label = this.chosen = ''
    this.moments = []
    this.marks = []
    this.width = 700
  }
  override connectedCallback() {
    super.connectedCallback()
    this.resize.observe(this)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.resize.disconnect()
  }
  protected override updated(changed: PropertyValues) {
    if (changed.has('chosen') || changed.has('moments') || changed.has('width')) rollTo(this.renderRoot.querySelector('.strip')!, this.renderRoot.querySelector('[aria-selected="true"]'))
  }
  protected override render() {
    const { moments, marks, chosen } = this
    const { places, lanes, placeOf, length } = spread(moments, Math.max(this.width - card - 2 * pad, lengthForMarks(marks)), { card: card + 6, rows })
    const deep = rows * row
    const total = Math.ceil(length + card + 2 * pad)
    const at = moments.findIndex(({ id }) => id === chosen)
    return html`<div
      class="strip" tabindex="0" role="listbox" aria-orientation="horizontal" aria-label=${this.label} aria-activedescendant=${at < 0 ? '' : `moment-${at}`}
      data-tip="Click a date, or use the arrow keys, to choose it. Enter opens its article"
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => rollKey(this, e, moments.map(({ id }) => id), chosen))}
    ><div class="roll" role="presentation" style=${`width:${total}px;height:${deep + 40}px`}>
      <svg viewBox=${`0 0 ${total} ${deep + 40}`} aria-hidden="true">
        ${moments.map(({ id }, i) => svg`<path class=${id === chosen ? 'chosen' : ''} d=${`M${pad + places[i]! + 0.5} ${(rows - lanes[i]!) * row - 8}V${deep + 8}`} />`)}
        <rect class="ruler" x="0" y=${deep + 8} width=${total} height="32" />
        ${marks.map(({ at: when, label }) => svg`<path class="tick" d=${`M${pad + placeOf(when) + 0.5} ${deep + 9}v7`} /><text x=${pad + placeOf(when)} y=${deep + 29}>${label}</text>`)}
        ${moments.map(({ id }, i) => svg`<path class=${id === chosen ? 'spot chosen' : 'spot'} d=${`M${pad + places[i]! - 3.5} ${deep + 4}h7l-3.5 6z`} />`)}
      </svg>
      ${moments.map(({ id, when: date, title }, i) => html`<div
        id=${`moment-${i}`} role="option" aria-selected=${id === chosen} data-tip=${title}
        style=${`left:${pad + places[i]!}px;top:${(rows - 1 - lanes[i]!) * row + 4}px;width:${card}px`}
        @click=${() => id !== chosen && emit(this, 'choose', id)} @dblclick=${() => emit(this, 'open', id)}
      ><b>${date}</b> <span>${title}</span></div>`)}
    </div></div>`
  }
}
customElements.define('time-strip', TimeStrip)
