import { html, LitElement, type PropertyValues } from 'lit'
import { wholeRack, type Rack } from '../gpu/deer-antler-limbs'
import { antlerTip } from '../gpu/deer-antlers'
import type { DeerFinder } from '../gpu/deer-monitor'
import type { Animal, Point3 } from '../gpu/deer-rig'
import { seedOf, type Deer } from '../gpu/deer-sites'
import type { VideoFeed } from '../gpu/video-monitor'
import type { DeerKind } from '../sim/deer'
import { roleNames, type DeerRole } from '../sim/placed-deer'
import { antlerSides, exampleDeer, FaceCamera, headFrame } from './deer-frame'
import './deer-glass'
import type { Pull } from './drag-target'
import './drag-target'
import { emit } from './events'
import { hoofGrip } from './hoof'
import styles from './styles/deer-portrait.css'

/** One deer up close, looking at you: an example of the animal, never the
 * scene. A print on the tip of either antler pulls them longer.
 * @fires tune with deerAntlers */
export class DeerPortrait extends LitElement {
  static override styles = styles
  static override properties = {
    watchVideo: { attribute: false }, kind: {}, role: {}, number: { type: Number }, age: { type: Number }, rack: { attribute: false, hasChanged: (now: Rack, old?: Rack) => !old || Object.entries(now).some(([key, x]) => old[key as keyof Rack] !== x) },
  }
  declare watchVideo?: VideoFeed | undefined
  declare kind: DeerKind
  declare role: DeerRole
  /** Its place in the list of the scene, which gives it its own looks. */
  declare number: number
  /** The setting Antler age, and the antlers that automation makes of all settings right now. */
  declare age: number
  declare rack: Rack
  private herd: readonly Deer[] = []
  private face = new FaceCamera({ kind: 'White-tailed deer', role: 'male' }, 0)
  /** The tips of both antlers, and of the first spikes and the full head on the left. */
  private tips: Readonly<Record<string, Point3>> = {}
  /** Pixels from the first spikes to the full head, and the age when the pull began. */
  private rise = 1
  private from = 0

  constructor() {
    super()
    this.kind = 'White-tailed deer'
    this.role = 'male'
    this.number = 0
    this.age = 0
    this.rack = wholeRack
  }
  private get animal(): Animal { return { kind: this.kind, role: this.role } }

  /** The handles stay on the tips while the head turns. */
  private readonly follow = (find: DeerFinder) => {
    const { clientWidth: w, clientHeight: h } = this, at = (tip: string) => find(0, 'head', this.tips[tip]!)
    this.face.follow(find)
    if (this.role === 'male') this.rise = Math.max(40, h * (at('first').y - at('full').y))
    for (const grip of this.renderRoot.querySelectorAll<HTMLElement>('drag-target')) {
      const { x, y } = at(grip.dataset.side!)
      grip.style.transform = `translate(${(x * w).toFixed(1)}px, ${(y * h).toFixed(1)}px)`
    }
    this.toggleAttribute('drawn', true)
  }
  private pull({ up }: Pull) {
    const deerAntlers = Number(Math.min(1, Math.max(0, this.from + up / this.rise)).toFixed(2))
    if (deerAntlers !== this.age) emit(this, 'tune', { deerAntlers })
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    const other = changed.has('kind') || changed.has('role') || changed.has('number'), { animal, rack } = this, seed = seedOf(this.number)
    if (!other && !changed.has('rack')) return
    const tip = (age: number, side: 1 | -1) => antlerTip(animal, { ...rack, age }, seed, side)
    if (this.role === 'male') this.tips = { 1: tip(rack.age, 1), [-1]: tip(rack.age, -1), first: tip(0, 1), full: tip(1, 1) }
    const frame = headFrame(animal, seed, rack)
    if (!other) {
      this.face.frame = frame
      return
    }
    this.face = new FaceCamera(animal, seed, frame)
    this.herd = [exampleDeer(animal, this.number)]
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
