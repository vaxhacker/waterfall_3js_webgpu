import { html, nothing } from 'lit'
import type { MossShot } from '../gpu/moss-monitor'
import { arrowStep, PressDrag, snap } from './press-drag'
import { SceneGlass } from './scene-glass'
import styles from './styles/moss-glass.css'

const share = (value: number) => snap(value, -1, 1, .01)

/** The stone of the scene close by, live, with the moss and lichen it has now.
 * A drag or the arrow keys turn the view a little. That belongs to this
 * picture alone and changes nothing in the scene. */
export class MossGlass extends SceneGlass {
  static override styles = [super.styles, styles]
  static override properties = { across: { state: true }, up: { state: true }, there: { state: true } }
  declare private across: number
  declare private up: number
  /** Whether the scene has any stone to look at. */
  declare private there: boolean
  private shot: MossShot | undefined
  private readonly pull = new PressDrag()

  constructor() {
    super()
    this.across = this.up = 0
    this.there = true
    this.label = 'Moss and lichen close by, live'
  }
  protected override look(): MossShot {
    const host = this
    this.shot = {
      get moss() { return { across: host.across ?? 0, up: host.up ?? 0 } },
      size: () => host.size,
      shown: (there) => { host.there = there },
      failed: () => { host.failed = true },
    }
    return this.shot
  }
  private turn(across: number, up: number) {
    this.across = share(across)
    this.up = share(up)
    this.shot?.refresh?.()
  }
  private readonly grab = (event: PointerEvent) => {
    const { across, up, clientWidth } = this
    // The stone follows the hand, so the eye goes the other way.
    this.pull.start(event, {
      move: (right, down) => this.turn(across - 1.6 * right / clientWidth, up + 1.6 * down / clientWidth),
      undo: () => this.turn(across, up),
    })
  }
  private readonly keys = (event: KeyboardEvent) => {
    if (this.pull.escape(event)) return
    const step = arrowStep(event), home = event.key === 'Home'
    if (!step && !home) return
    event.preventDefault()
    if (step) this.turn(this.across + step[0] * .1, this.up + step[1] * .1)
    else this.turn(0, 0)
  }
  private place() {
    const { across, up } = this, words = [
      across && `${Math.round(Math.abs(across) * 100)}% ${across > 0 ? 'right' : 'left'}`,
      up && `${Math.round(Math.abs(up) * 100)}% ${up > 0 ? 'higher' : 'lower'}`,
    ].filter(Boolean)
    return words.join(', ') || 'Straight ahead'
  }
  protected override render() {
    const { pull } = this
    return html`${super.render()}
      ${this.there ? nothing : html`<p>No stone near the water here</p>`}
      <div class="hand" role="slider" tabindex="0" aria-label="Turn the view" aria-valuemin="-100" aria-valuemax="100"
        aria-valuenow=${Math.round(this.across * 100)} aria-valuetext=${this.place()} aria-description="The arrow keys turn and tilt it. The scene stays as it is."
        @keydown=${this.keys} @pointerdown=${this.grab} @pointermove=${pull.move} @pointerup=${pull.end} @pointercancel=${pull.cancel}></div>`
  }
}
customElements.define('moss-glass', MossGlass)
