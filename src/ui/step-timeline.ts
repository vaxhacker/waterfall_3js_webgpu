import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { html, LitElement, nothing, svg, type PropertyDeclarations, type PropertyValues } from 'lit'
import type { EditHistory } from '@waterfallsim/studio/scene/edit-history'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { clockTime, sceneName, stepWords } from '@waterfallsim/studio/ui/step-words'
import styles from './styles/step-timeline.css'
import { timeline, type Timeline, type TimelineDot, type TimelineSource } from '@waterfallsim/studio/ui/timeline-layout'

const top = 9
/** Lanes move closer together as versions are added, down to a size that can
 * still be hit. */
const laneGap = (lanes: number) => Math.max(8, Math.min(16, 84 / Math.max(1, lanes - 1)))

/** The session from left to right, with a lane for each version. Drag along
 * it to select a step. The sheet below does the same with the keys.
 *
 * @fires select-row the id of the step under the pointer
 * @fires choose-row a step's id, clicked twice
 */
export class StepTimeline extends LitElement {
  static override properties: PropertyDeclarations = {
    history: { attribute: false }, selected: {}, revision: { attribute: false }, view: { state: true },
  }
  static override styles = [...foundation, styles]
  declare history: EditHistory | TimelineSource
  declare selected: string
  /** The history is one object. This tells when it has something new. */
  declare revision: number
  /** The part to draw of a long session, a screen past each edge. */
  declare private view: readonly [number, number]
  private plan: Timeline = { dots: [], lanes: 1 }

  constructor() {
    super()
    observeSize(this, () => this.look())
    this.selected = ''
    this.view = [0, 1]
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('history') || changed.has('revision')) this.plan = timeline(this.history)
    // Which part of a long session is in view is only known once it has a width.
    if (!this.hasUpdated && this.plan.dots.length > 400) this.view = [0, 0]
  }
  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('selected') || changed.has('revision')) this.showSelected()
  }
  private get scroller() {
    return this.renderRoot.querySelector('div')
  }
  private showSelected() {
    const { scroller, plan: { dots, lanes } } = this
    const dot = dots.find(({ id }) => String(id) === this.selected)
    const wide = this.renderRoot.querySelector('.lanes')?.clientWidth
    if (!scroller || !dot || !wide) return
    const x = dot.x * wide, y = top + dot.lane * laneGap(lanes)
    if (x < scroller.scrollLeft || x > scroller.scrollLeft + scroller.clientWidth - 28) scroller.scrollLeft = x - scroller.clientWidth / 2
    if (y < scroller.scrollTop || y > scroller.scrollTop + scroller.clientHeight - 30) scroller.scrollTop = y - scroller.clientHeight / 2
    this.look()
  }
  private readonly look = () => {
    const { scroller, view } = this
    if (!scroller?.scrollWidth) return
    const { scrollLeft, clientWidth, scrollWidth } = scroller
    const page = clientWidth / scrollWidth, at = scrollLeft / scrollWidth
    const covered = view[0] <= Math.max(0, at - page / 4) && view[1] >= Math.min(1, at + page * 1.25)
    if (!covered || view[1] - view[0] > page * 4) this.view = [Math.max(0, at - page), Math.min(1, at + 2 * page)]
  }
  private nearest(event: MouseEvent) {
    const box = this.renderRoot.querySelector('.lanes')?.getBoundingClientRect()
    if (!box?.width) return
    const x = event.clientX - box.left, y = event.clientY - box.top, gap = laneGap(this.plan.lanes)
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
    const across = (x: number) => `${(x * 100).toFixed(3)}%`, gap = laneGap(lanes), down = (lane: number) => top + lane * gap
    const [left, right] = this.view
    const inView = ({ x }: TimelineDot) => x >= left && x <= right
    const now = dots.find(({ id }) => id === at)
    // Long sessions scroll. Every step keeps enough room to be hit.
    const stretch = Math.max(1, dots.length / 130)
    const spaced = (list: readonly TimelineDot[], room: number) => {
      let last = -1
      return list.filter(({ x }) => {
        if (last >= 0 && x - last < room / stretch) return false
        last = x
        return true
      })
    }
    const times = spaced(dots, 0.13)
    // Leave room for the first full timestamp at the minimum window width.
    const few = new Set(spaced(times, 0.4))
    const name = (id: number) => {
      if ('caption' in history) return history.caption(id)
      const step = history.step(id)
      if (!step) return `${sceneName(history.root)}, session began`
      const { name, effect } = stepWords(step)
      return `${name}, ${effect}`
    }
    const width = `width: ${(stretch * 100).toFixed(1)}%`
    const size = gap < 12 ? 0.8 : 1
    return html`<div @scroll=${{ handleEvent: this.look, passive: true }}><svg class="times" aria-hidden="true" height="16" style=${width}>
      ${times.filter(inView).map((dot) => svg`<text ?data-extra=${!few.has(dot)} x=${across(dot.x)} y="10"
        text-anchor=${dot.x < 0.03 ? 'start' : dot.x > 0.95 ? 'end' : 'middle'}>${clockTime(dot.at)}</text>`)}</svg><svg class="lanes" ?data-tall=${gap === 8} role="img" aria-label=${`Timeline of ${dots.length - 1} steps`} height=${down(lanes - 1) + 9}
        style=${width} @pointerdown=${this.pick} @pointermove=${this.pick} @dblclick=${this.choose}>
      ${dots.map(({ id, x, lane, from }) => from && x >= left && from.x <= right ? svg`<g data-state=${state(id)}>
        ${from.lane === lane ? nothing : svg`<line x1=${across(from.x)} x2=${across(from.x)} y1=${down(from.lane)} y2=${down(lane)}></line>`}
        <line x1=${across(from.x)} x2=${across(x)} y1=${down(lane)} y2=${down(lane)}></line></g>` : nothing)}
      ${now ? svg`<line class="now" x1=${across(now.x)} x2=${across(now.x)} y1="0" y2="100%"></line>` : nothing}
      ${dots.filter(inView).map(({ id, x, lane, at: time, opens }) => svg`<circle cx=${across(x)} cy=${down(lane)} r=${(opens ? 5.5 : 4) * size}
        data-state=${state(id)} ?data-opens=${opens} ?data-now=${id === at} ?data-selected=${String(id) === this.selected}><title>${name(id)}, ${clockTime(time)}</title></circle>`)}
    </svg></div>`
  }
}
customElements.define('step-timeline', StepTimeline)
