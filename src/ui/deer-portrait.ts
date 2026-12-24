import { html, LitElement, type PropertyValues } from 'lit'
import { PerspectiveCamera } from 'three'
import { antlerTip } from '../gpu/deer-antlers'
import type { DeerFinder } from '../gpu/deer-monitor'
import { rigOf, type Animal } from '../gpu/deer-rig'
import { seedOf, type Deer } from '../gpu/deer-sites'
import type { VideoFeed } from '../gpu/video-monitor'
import { aloft } from '../gpu/window-stage'
import type { DeerKind } from '../sim/deer'
import { roleNames, type DeerRole } from '../sim/placed-deer'
import './deer-glass'
import type { Pull } from './drag-target'
import './drag-target'
import { emit } from './events'
import { hoofGrip } from './hoof'
import styles from './styles/deer-portrait.css'

const sides = [1, -1] as const
/** Radians that the nose of a standing deer hangs below level. */
const nod = .42
const fov = 15

/** What the picture has to hold, in meters above the hooves: from the chest
 * to the tips of a full head of antlers, and as wide as they are. */
function reach(animal: Animal, seed: number) {
  const { at: { head: [, y, z] }, skull } = rigOf(animal)
  const tips = animal.role === 'male' ? sides.map((side) => {
    const [tx, ty, tz] = antlerTip(animal, 1, seed, side)
    return { x: Math.abs(tx), y: (ty - y) * Math.cos(nod) - (tz - z) * Math.sin(nod) }
  }) : []
  return {
    low: y - 1.28 * skull, high: y + Math.max(.86 * skull, ...tips.map((tip) => 1.07 * tip.y)),
    wide: Math.max(1.7 * skull, ...tips.map((tip) => 2 * tip.x + .28)), z: z + .3 * skull,
  }
}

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
  private bounds = reach({ kind: 'White-tailed deer', role: 'male' }, 0)
  private readonly camera = new PerspectiveCamera(fov)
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

  private readonly frame = (shape: number) => {
    const { camera, bounds: { low, high, wide, z } } = this, middle = aloft + (low + high) / 2
    const tall = Math.max(high - low, wide / shape), back = tall / 2 / Math.tan(fov * Math.PI / 360)
    camera.aspect = shape
    camera.near = back / 4
    camera.far = back * 4
    camera.position.set(0, middle + .06 * back, z + back)
    camera.lookAt(0, middle, z)
    return camera
  }
  /** The handles stay on the tips while the head turns. */
  private readonly follow = (find: DeerFinder) => {
    const { animal, clientWidth: w, clientHeight: h } = this, seed = seedOf(this.number)
    const at = (age: number, side: 1 | -1) => find(0, 'head', antlerTip(animal, age, seed, side))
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
    const { animal, number: slot } = this, seed = seedOf(slot)
    this.bounds = reach(animal, seed)
    this.herd = [{
      slot, animal, stance: 'Standing', seed, size: 1, x: 0, y: 0, z: 0, heading: 0, ground: () => 0, route: [],
    }]
  }
  protected override render() {
    const name = roleNames[this.kind][this.role]
    return html`<deer-glass .watchVideo=${this.watchVideo} .herd=${this.herd} .camera=${this.frame} .follow=${this.follow}
        label=${`An example of the ${name.toLowerCase()}, up close`}></deer-glass>
      ${this.role === 'male' ? sides.map((side) => html`<drag-target quiet data-side=${side} title="Pull for longer antlers"
        @pull-start=${() => { this.from = this.age }} @pull=${(e: CustomEvent<Pull>) => this.pull(e.detail)}
        @step=${(e: CustomEvent<Pull>) => { emit(this, 'tune', { deerAntlers: Number(Math.min(1, Math.max(0, this.age + .01 * e.detail.up)).toFixed(2)) }) }}>${hoofGrip()}</drag-target>`) : ''}`
  }
}
customElements.define('deer-portrait', DeerPortrait)
