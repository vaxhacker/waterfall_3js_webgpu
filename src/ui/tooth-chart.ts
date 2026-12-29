import { html, LitElement, svg } from 'lit'
import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import { oneWay, PressDrag, snap } from '@waterfallsim/studio/ui/press-drag'
import styles from './styles/tooth-chart.css'
import { lowerFangs, rowHalf, toothShapes } from '@waterfallsim/studio/ui/tooth-shapes'

const wide = 2 * rowHalf, top = -1, high = 2.7
/** Pixels of a drag for one more tooth. */
const perTooth = 13

/** The gum over the roots. Its edge rises a little over every tooth. */
function gum(middles: readonly number[]) {
  const half = middles.length ? 1.643 / middles.length : 0, end = rowHalf + .1
  const arches = middles.toReversed().map((x) => `L${(x + half).toFixed(3)} -.14Q${x.toFixed(3)} -.36 ${(x - half).toFixed(3)} -.14`)
  return `M${-end} -.52H${end}V-.18${arches.join('')}L${-end} -.18Z`
}

/** The teeth of the face on a dentist's chart. A drag to the side changes how
 * many there are and a drag down makes them longer. The lower fangs are pulled
 * up at the foot of the chart.
 *
 * It takes the pointer only. Give each setting its own slider for the keyboard.
 * @fires tune the settings that change */
export class ToothChart extends LitElement {
  static override styles = styles
  static override properties = { settings: { attribute: false }, resting: { type: Boolean, reflect: true } }
  declare settings: Settings
  /** Nothing can be pulled. */
  declare resting: boolean
  private readonly pull = new PressDrag()

  constructor() {
    super()
    this.resting = false
  }
  /** Lets go of a drag and puts nothing back. For a scene that is no longer the same. */
  drop() { this.pull.drop() }
  private set(key: 'maskFangs' | 'maskBite' | 'maskTusks', value: number) {
    const [, min, max, step] = controls[key], next = snap(value, min, max, step)
    if (next !== this.settings[key]) emit(this, 'tune', { [key]: next })
  }
  private readonly grab = (event: PointerEvent) => {
    if (this.resting) return
    const box = this.getBoundingClientRect(), { maskFangs, maskBite, maskTusks, maskJaw } = this.settings
    const below = maskJaw > 0 && event.clientY - box.y > .7 * box.height, scale = high / box.height, way = oneWay()
    // The first movement decides between more teeth and longer ones.
    let side: boolean | undefined
    this.pull.start(event, {
      move: (across, down) => {
        if (below) return this.set('maskTusks', maskTusks - down * scale / 1.1)
        const travel = way(across, down)
        if (across || down) side ??= Math.abs(across) >= Math.abs(down)
        if (side) this.set('maskFangs', maskFangs + travel / perTooth)
        else this.set('maskBite', maskBite - travel * scale / .8)
      },
      undo: () => {
        this.set('maskFangs', maskFangs)
        this.set('maskBite', maskBite)
        this.set('maskTusks', maskTusks)
      },
    })
  }
  protected override render() {
    const { pull, settings: s } = this, teeth = toothShapes(s), foot = top + high, lower = lowerFangs(s)
    return html`<div aria-hidden="true" data-tip="Drag to the side for more teeth and down for longer ones."
      @pointerdown=${this.grab} @pointermove=${pull.move} @pointerup=${pull.end} @pointercancel=${pull.cancel}>
      <svg viewBox=${`${-rowHalf - .06} ${top} ${wide + .12} ${high}`} preserveAspectRatio="none">
        ${teeth.map(({ path }) => svg`<path class="tooth" d=${path}/>`)}
        <path class="gum" d=${gum(teeth.map(({ middle }) => middle))}/>
        ${lower ? svg`<path class="tooth" transform=${`translate(0 ${foot})`} d=${lower}/><path class="tooth" transform=${`translate(0 ${foot}) scale(-1 1)`} d=${lower}/>` : ''}
      </svg>
      ${teeth.map(({ middle }, i) => html`<span style=${`left:${((middle + rowHalf + .06) / (wide + .12) * 100).toFixed(2)}%`}>${i + 1}</span>`)}
    </div>`
  }
}
customElements.define('tooth-chart', ToothChart)
