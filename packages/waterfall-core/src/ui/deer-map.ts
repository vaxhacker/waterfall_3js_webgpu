import { html } from 'lit'
import { OrthographicCamera } from 'three'
import type { Deer } from '@waterfallsim/studio/graphics/deer-sites'
import { aloft } from '@waterfallsim/studio/graphics/window-stage'
import { roleNames } from '@waterfallsim/studio/scene/placed-deer'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { BankMap } from '@waterfallsim/studio/ui/bank-map'
import { ChosenDeer } from '@waterfallsim/studio/ui/chosen-deer'
import '@waterfallsim/studio/ui/deer-glass'
import { herdingOf } from '@waterfallsim/studio/ui/herding'
import { hoofGrip, hoofPrint } from '@waterfallsim/studio/ui/hoof'
import type { Site } from '@waterfallsim/studio/ui/sites'
import styles from './styles/deer-map.css'

/** The deer are drawn larger than their ground, to see their poses. Such
 * long legs would not fit the stones, so here they stand on a level place. */
const grown = 1.7
const compass = ['toward you', 'toward you and right', 'right', 'toward the falls and right', 'toward the falls', 'toward the falls and left', 'left', 'toward you and left']
/** Which way a deer faces, in words. */
const facing = (heading: number) => compass[Math.round(heading / 45) % 8]!

/** The scene from above with its deer. */
export class DeerMap extends BankMap<Deer> {
  static override styles = [BankMap.styles, styles]
  protected override readonly names = { setting: 'deer', one: 'deer', all: 'Deer' } as const
  protected override readonly ring = new ChosenDeer(this)
  private readonly camera = new OrthographicCamera()
  private herd: readonly Deer[] = []

  /** Straight down, with the falls at the top. */
  private readonly above = (shape: number) => {
    const { camera, area: { x, z, across } } = this, half = across / 2
    Object.assign(camera, { left: -half, right: half, top: half / shape, bottom: -half / shape, near: 1, far: 30 })
    camera.position.set(x + half, aloft + 12, z + half / shape)
    camera.up.set(0, 0, -1)
    camera.lookAt(x + half, aloft, z + half / shape)
    return camera
  }
  protected override place(settings: Settings, land: Terrain) { return herdingOf(settings, land) }
  protected override placed() {
    const { pulled } = this
    this.herd = this.placing?.all.map((deer) => ({
      ...deer, size: deer.size * grown, ground: () => deer.y,
      ...(pulled?.slot === deer.slot ? { x: deer.x + pulled.across, z: deer.z + pulled.down, route: [] } : {}),
    })) ?? []
  }
  protected override words({ slot, animal: { kind, role }, stance }: Deer) {
    return { name: roleNames[kind][role], label: stance.toLowerCase(), facing: facing(this.placing?.heading(slot) ?? 0) }
  }
  protected override room() { return { body: 46, reach: 46 } }
  private readonly follow = () => { this.toggleAttribute('drawn', true) }
  protected override picture() {
    return html`<deer-glass quiet outlined level="2" rate="24" .watchVideo=${this.watchVideo} .herd=${this.herd} .camera=${this.above} .follow=${this.follow} label="The deer from above"></deer-glass>`
  }
  protected override mark(heading: number) { return hoofGrip(90 - heading) }
  protected override handle(heading: number) { return hoofGrip(90 - heading) }
  protected override spot({ heading }: Site) { return hoofPrint(90 - heading) }
}
customElements.define('deer-map', DeerMap)
