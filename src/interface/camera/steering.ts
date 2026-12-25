/**
 * Whether the camera moves by itself. A pause holds it once it has come to its
 * shot, and a tour holds it at once. A move that someone chooses in the
 * meantime plays, until the scene runs again or another one opens.
 */
import type { Lab } from '../../lab'
import { cameraMoves } from '../../simulation/camera/camera'
import type { Settings } from '../../simulation/settings/settings'
import type { SceneOwners } from '../scenes/scene-owners'

export class Steering {
  /** `touring` says whether a tour is on. */
  constructor(
    private readonly lab: Lab,
    private readonly owners: SceneOwners,
    private readonly touring: () => boolean,
  ) {}

  /** Asked before every picture. */
  readonly holds = () => {
    const { lab, owners } = this
    const { camera, sim } = lab
    const scene = owners.current
    if (!sim.paused) {
      if (!this.touring()) scene.steered = false
      return false
    }
    if (scene.steered || this.touring()) return !scene.steered
    const { settle, diveEnabled } = lab.live
    return camera.arrival > settle && (!diveEnabled || camera.dive.progress === 1)
  }

  /** Someone edits the scene. Turning a move off sets nothing in motion. */
  edited(before: Settings, after: Settings) {
    const chosen = cameraMoves.some(
      (key) => after[key] !== before[key] && after[key] && after[key] !== 'Manual',
    )
    if (chosen) this.start()
  }

  /** The camera goes, also in a pause. */
  start() {
    this.owners.current.steered = true
  }

  /** It stands again with the next pause. A tour decides for itself. */
  rest() {
    if (!this.touring()) this.owners.current.steered = false
  }
}
