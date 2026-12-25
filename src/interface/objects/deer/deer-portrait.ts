import { html, LitElement, type PropertyValues } from 'lit'
import { antlerTip } from '../../../renderer/objects/deer/deer-antlers'
import type { DeerFinder } from '../../../renderer/objects/deer/deer-monitor'
import type { Animal } from '../../../renderer/objects/deer/deer-rig'
import { seedOf, type Deer } from '../../../renderer/objects/deer/deer-sites'
import type { VideoFeed } from '../../../renderer/windows/video-monitor'
import type { DeerKind } from '../../../simulation/objects/deer/deer'
import { roleNames, type DeerRole } from '../../../simulation/objects/deer/placed-deer'
import { antlerSides, exampleDeer, FaceCamera } from './deer-frame'
import './deer-glass'
import type { Pull } from '../../controls/drag-target'
import '../../controls/drag-target'
import { emit } from '../../controls/events'
import { hoofGrip } from './hoof'
import styles from './deer-portrait.css'

/** One deer up close, looking at you: an example of the animal, never the
 * scene. A print on the tip of either antler pulls them longer.
 * @fires tune with deerAntlers */
export class DeerPortrait extends LitElement {
  static override styles = styles
  static override properties = {
    watchVideo: { attribute: false }, kind: {}, role: {}, number: { type: Number }, age: { type: Number }, drawnAge: { type: Number },
  }
  declare watchVideo?: VideoFeed | undefined
  declare kind: DeerKind
  declare role: DeerRole
  /** Its place in the list of the scene, which gives it its own looks. */
  declare number: number
  /** The setting Antler age, and what automation makes of it right now. */
  declare age: number
  declare drawnAge: number
  private herd: readonly Deer[] = []
  private face = new FaceCamera({ kind: 'White-tailed deer', role: 'male' }, 0)
  /** Pixels from the first spikes to the full head, and the age when the pull began. */
  private rise = 1
  private from = 0

  constructor() {
    super()
    this.kind = 'White-tailed deer'
    this.role = 'male'
    this.number = 0
    this.age = this.drawnAge = 0
  }
  private get animal(): Animal { return { kind: this.kind, role: this.role } }

  /** The handles stay on the tips while the head turns. */
  private readonly follow = (find: DeerFinder) => {
    const { animal, clientWidth: w, clientHeight: h } = this, seed = seedOf(this.number)
    const at = (age: number, side: 1 | -1) => find(0, 'head', antlerTip(animal, age, seed, side))
    this.face.follow(find)
    this.rise = Math.max(40, h * (at(0, 1).y - at(1, 1).y))
    for (const grip of this.renderRoot.querySelectorAll<HTMLElement>('drag-target')) {
      const { x, y } = at(this.drawnAge, grip.dataset.side === '1' ? 1 : -1)
      grip.style.transform = `translate(${(x * w).toFixed(1)}px, ${(y * h).toFixed(1)}px)`
    }
    this.toggleAttribute('drawn', true)
  }
  private pull({ up }: Pull) {
    const deerAntlers = Number(Math.min(1, Math.max(0, this.from + up / this.rise)).toFixed(2))
    if (deerAntlers !== this.age) emit(this, 'tune', { deerAntlers })
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('kind') && !changed.has('role') && !changed.has('number')) return
    this.face = new FaceCamera(this.animal, seedOf(this.number))
    this.herd = [exampleDeer(this.animal, this.number)]
  }
  protected override render() {
    const name = roleNames[this.kind][this.role]
    return html`<deer-glass .watchVideo=${this.watchVideo} .herd=${this.herd} .camera=${this.face.aim} .follow=${this.follow}
        label=${`An example of the ${name.toLowerCase()}, up close`}></deer-glass>
      ${this.role === 'male' ? antlerSides.map((side) => html`<drag-target quiet data-side=${side} title="Pull for longer antlers"
        @pull-start=${() => { this.from = this.age }} @pull=${(e: CustomEvent<Pull>) => this.pull(e.detail)}
        @step=${(e: CustomEvent<Pull>) => { emit(this, 'tune', { deerAntlers: Number(Math.min(1, Math.max(0, this.age + .01 * e.detail.up)).toFixed(2)) }) }}>${hoofGrip()}</drag-target>`) : ''}`
  }
}
customElements.define('deer-portrait', DeerPortrait)
