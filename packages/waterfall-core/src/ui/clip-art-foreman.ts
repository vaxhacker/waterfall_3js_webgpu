import { LitElement, type PropertyValues } from 'lit'
import { atRest, idling, type Posture, showing, speaking } from '@waterfallsim/studio/ui/foreman-acting'
import { type Hold, lowered, pointAt, swing } from '@waterfallsim/studio/ui/foreman-arm'
import { foreman, type Pose } from '@waterfallsim/studio/ui/foreman-art'
import { ShortMoves } from '@waterfallsim/studio/ui/short-moves'
import styles from './styles/clip-art-foreman.css'
import ink from './styles/ink.css'

/** How long his arm takes to something else, in seconds, and how long what he
 * points at has to stay where it is before he taps it. */
const swinging = 0.55, settled = 0.3
/** How long he rests between two small things, in turn. */
const rests = [4.2, 6.1, 5.3, 7.4]

/** A regional manager on a site visit, in the manner of nineties office clip
 * art. He stands in one place and points at something on his right. The tip of
 * his pointer is over the left end of his picture. Decorative: say in text what
 * he points at and what he says. */
export class ClipArtForeman extends LitElement {
  static override properties = { pose: {}, aim: { type: Number }, thing: {}, line: {}, posture: { state: true }, hold: { state: true } }
  static override styles = [ink, styles]
  declare pose: Pose
  /** How high above his feet he points, in pixels of his full size of 208. He
   * lowers the pointer when there is nothing to point at. */
  declare aim: number | undefined
  /** What he points at. He keeps to the same thing however it moves, and
   * swings his arm over to another. */
  declare thing: string
  /** What he is saying. His mouth moves when it changes. */
  declare line: string
  declare private posture: Posture
  declare private hold: Hold
  private from: Hold = lowered
  // When these began, on the clock of the page. They wait for its next frame.
  private swung: number | undefined
  private moved: number | undefined
  private act: { play: (t: number) => Posture | undefined, since?: number } | undefined
  private unshown = false
  private idled = 0
  private resting = false
  private readonly moves = new ShortMoves(this, (now) => this.move(now))

  constructor() {
    super()
    this.pose = 'grinning'
    this.thing = this.line = ''
    this.posture = atRest
    this.hold = lowered
  }
  private get target() {
    return this.aim === undefined ? lowered : pointAt(this.aim)
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    const { moves, hasUpdated } = this
    if (moves.still) {
      this.swung = this.act = undefined
      this.posture = atRest
      this.hold = this.target
      return
    }
    const lines = changed.has('line') && !!this.line, aimed = changed.has('aim')
    const other = changed.has('thing') || (aimed && (this.aim === undefined || changed.get('aim') === undefined))
    if (other && hasUpdated) {
      this.from = this.hold
      this.swung = -1
    }
    if (aimed || lines) {
      this.unshown = true
      this.moved = -1
    }
    if (lines) {
      const { pose, line } = this
      this.act = { play: (t) => speaking(pose, line, t) }
    } else if (changed.has('pose') || (aimed && this.act?.play === showing)) this.act = undefined
    // The same thing is followed at once, or he would point beside it.
    if (this.swung === undefined) this.hold = this.target
    if (other || aimed || lines || changed.has('pose')) {
      this.resting = false
      moves.start()
    }
  }
  /** One frame. He says his line, shows what he means once his arm and what he
   * points at are at rest, and then has a rest himself. */
  private move(now: number) {
    if (this.swung !== undefined) {
      if (this.swung < 0) this.swung = now
      const t = (now - this.swung) / swinging
      this.hold = swing(this.from, this.target, t)
      if (t >= 1) this.swung = undefined
    }
    if (this.moved !== undefined && this.moved < 0) this.moved = now
    const { act } = this
    if (act) act.since ??= now
    const posture = act?.play(now - (act.since ?? now))
    this.posture = posture ?? atRest
    if (posture) return 0
    this.act = undefined
    if (this.unshown) {
      if (this.swung !== undefined || now - (this.moved ?? 0) < settled) return 0
      this.unshown = false
      if (this.aim !== undefined) {
        this.act = { play: showing }
        return 0
      }
    }
    // He was woken after his rest, and does something small.
    if (this.resting) {
      this.resting = false
      const { pose } = this
      this.act = { play: (t) => idling(pose, t) }
      return 0
    }
    this.resting = true
    return rests[this.idled++ % rests.length] ?? 5
  }
  protected override render() {
    return foreman(this.pose, this.hold, this.posture)
  }
}
customElements.define('clip-art-foreman', ClipArtForeman)
