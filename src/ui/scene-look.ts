import type { PropertyDeclarations } from 'lit'
import type { CameraRig } from '../sim/camera'
import { PressDrag } from './press-drag'
import { SceneGlass } from './scene-glass'

/** A live piece of the scene that a drag turns, as it does on the scene
 * itself. On a touch screen a drag up or down still scrolls the window. */
export class SceneLook extends SceneGlass {
  static override properties: PropertyDeclarations = { rig: { attribute: false } }
  declare rig?: CameraRig | undefined
  private readonly pull = new PressDrag()

  private readonly grab = (event: PointerEvent) => {
    const { rig } = this
    if (!rig) return
    let x = 0, y = 0
    this.pull.start(event, {
      begin: () => { rig.auto = false },
      move: (across, down) => {
        rig.orbitBy(across - x, down - y)
        x = across
        y = down
        this.refresh()
      },
    })
  }
  override connectedCallback() {
    super.connectedCallback()
    this.style.touchAction = 'pan-y'
    this.style.cursor = 'grab'
    this.addEventListener('pointerdown', this.grab)
    this.addEventListener('pointermove', this.pull.move)
    this.addEventListener('pointerup', this.pull.end)
    this.addEventListener('pointercancel', this.pull.cancel)
  }
}
customElements.define('scene-look', SceneLook)
