import { html, LitElement, nothing, svg, type PropertyDeclarations, type PropertyValues } from 'lit'
import type { EditHistory } from '../sim/edit-history'
import { emit } from './events'
import { foundation } from './foundation'
import { clockTime } from './step-list'
import { sceneName, stepWords } from './step-words'
import styles from './styles/step-timeline.css'
import { timeline, type Timeline, type TimelineDot } from './timeline-layout'

const top = 27, gap = 16

/** The session from left to right, with a lane for each version. Drag along
 * it to select a step. The list beside it does the same with the keys.
 *
 * @fires select-row the id of the step under the pointer
 * @fires choose-row a step's id, clicked twice
 */
export class StepTimeline extends LitElement {
  static override properties: PropertyDeclarations = {
    history: { attribute: false }, selected: {}, revision: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare history: EditHistory
  declare selected: string
  /** The history is one object. This tells when it has something new. */
  declare revision: number
  private plan: Timeline = { dots: [], lanes: 1 }

  constructor() {
    super()
    this.selected = ''
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('history') || changed.has('revision')) this.plan = timeline(this.history)
  }
  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('selected') || changed.has('revision'))
      this.renderRoot.querySelector('[data-selected]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  private nearest(event: MouseEvent) {
    const box = this.renderRoot.querySelector('svg')?.getBoundingClientRect()
    if (!box?.width) return
    const x = event.clientX - box.left, y = event.clientY - box.top
    let best: number | undefined, near = Infinity
    for (const dot of this.plan.dots) {
      const away = Math.hypot(dot.x * box.width - x, top + dot.lane * gap - y)
      if (away < near) [best, near] = [dot.id, away]
    }
    return best === undefined ? undefined : String(best)
  }
  private readonly pick = (event: PointerEvent) => {
    if (event.type === 'pointerdown') {
      if (event.button) return
      ;(event.currentTarget as Element).setPointerCapture(event.pointerId)
    } else if (!event.buttons) return
    const id = this.nearest(event)
    if (id !== undefined && id !== this.selected) emit(this, 'select-row', id)
  }
  private readonly choose = (event: MouseEvent) => {
    const id = this.nearest(event)
    if (id !== undefined) emit(this, 'choose-row', id)
  }
  protected override render() {
    const { history, plan: { dots, lanes } } = this
    const { at, tip } = history.line
    const done = new Set(history.trail(at)), ahead = new Set(history.trail(tip))
    const state = (id: number) => (done.has(id) ? 'done' : ahead.has(id) ? 'undone' : nothing)
    const across = (x: number) => `${(x * 100).toFixed(3)}%`, down = (lane: number) => top + lane * gap
    const now = dots.find(({ id }) => id === at)
    // Long sessions scroll. Every step keeps enough room to be hit.
    const stretch = Math.max(1, dots.length / 80)
    const spaced = (list: readonly TimelineDot[], room: number) => {
      let last = -1
      return list.filter(({ x }) => {
        if (last >= 0 && x - last < room / stretch) return false
        last = x
        return true
      })
    }
    const times = spaced(dots, 0.13)
    // A phone has room for fewer. The style leaves out the rest.
    const few = new Set(spaced(times, 0.32))
    const name = (id: number) => {
      const step = history.step(id)
      if (!step) return `${sceneName(history.root)}, session began`
      const { name, effect } = stepWords(step)
      return `${name}, ${effect}`
    }
    return html`<div><svg role="img" aria-label=${`Timeline of ${dots.length - 1} steps`} height=${down(lanes - 1) + 13}
        style=${`width: ${(stretch * 100).toFixed(1)}%`} @pointerdown=${this.pick} @pointermove=${this.pick} @dblclick=${this.choose}>
      ${times.map((dot) => svg`<text ?data-extra=${!few.has(dot)} x=${across(dot.x)} y="10"
        text-anchor=${dot.x < 0.03 ? 'start' : dot.x > 0.95 ? 'end' : 'middle'}>${clockTime(dot.at)}</text>`)}
      ${dots.map(({ id, x, lane, from }) => from ? svg`<g data-state=${state(id)}>
        ${from.lane === lane ? nothing : svg`<line x1=${across(from.x)} x2=${across(from.x)} y1=${down(from.lane)} y2=${down(lane)}></line>`}
        <line x1=${across(from.x)} x2=${across(x)} y1=${down(lane)} y2=${down(lane)}></line></g>` : nothing)}
      ${now ? svg`<line class="now" x1=${across(now.x)} x2=${across(now.x)} y1="14" y2="100%"></line>` : nothing}
      ${dots.map(({ id, x, lane, at: time, opens }) => svg`<circle cx=${across(x)} cy=${down(lane)} r=${opens ? 5.5 : 4}
        data-state=${state(id)} ?data-opens=${opens} ?data-now=${id === at} ?data-selected=${String(id) === this.selected}><title>${name(id)}, ${clockTime(time)}</title></circle>`)}
    </svg></div>`
  }
}
customElements.define('step-timeline', StepTimeline)
