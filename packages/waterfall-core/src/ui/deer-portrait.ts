import { html, LitElement, type PropertyValues } from 'lit'
import type { DeerFinder } from '@waterfallsim/studio/graphics/deer-monitor'
import type { Animal } from '@waterfallsim/studio/graphics/deer-rig'
import { seedOf, type Deer } from '@waterfallsim/studio/graphics/deer-sites'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { DeerKind } from '@waterfallsim/studio/scene/deer'
import { roleNames, type DeerRole } from '@waterfallsim/studio/scene/placed-deer'
import { exampleDeer, FaceCamera } from '@waterfallsim/studio/ui/deer-frame'
import '@waterfallsim/studio/ui/deer-glass'
import styles from './styles/deer-portrait.css'

/** One deer up close, looking at you: an example of the animal, never the
 * scene. */
export class DeerPortrait extends LitElement {
  static override styles = styles
  static override properties = {
    watchVideo: { attribute: false }, kind: {}, role: {}, number: { type: Number },
  }
  declare watchVideo?: VideoFeed | undefined
  declare kind: DeerKind
  declare role: DeerRole
  /** Its place in the list of the scene, which gives it its own looks. */
  declare number: number
  private herd: readonly Deer[] = []
  private face = new FaceCamera({ kind: 'White-tailed deer', role: 'male' }, 0)
  constructor() {
    super()
    this.kind = 'White-tailed deer'
    this.role = 'male'
    this.number = 0
  }
  private get animal(): Animal { return { kind: this.kind, role: this.role } }

  private readonly follow = (find: DeerFinder) => this.face.follow(find)

  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('kind') && !changed.has('role') && !changed.has('number')) return
    this.face = new FaceCamera(this.animal, seedOf(this.number))
    this.herd = [exampleDeer(this.animal, this.number)]
  }
  protected override render() {
    const name = roleNames[this.kind][this.role]
    return html`<deer-glass rate="30" .watchVideo=${this.watchVideo} .herd=${this.herd} .camera=${this.face.aim} .follow=${this.follow}
        label=${`An example of the ${name.toLowerCase()}, up close`}></deer-glass>`
  }
}
customElements.define('deer-portrait', DeerPortrait)
