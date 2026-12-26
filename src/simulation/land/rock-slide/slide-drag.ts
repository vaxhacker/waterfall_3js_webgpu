import { hasLakeCliff } from '../lake-cliff/lake-cliff'
import { carryFeedback } from '../../modulation/modulation'
import { slideKeys, slideShape } from './rock-slide'
import { copySettings, type Settings } from '../../settings/settings'

/** Seconds between two rocks while a hand drags their shape. */
const pause = .3

/** Building the rock takes longer than a frame. While a hand drags its shape,
 * the scene keeps the rock that stands and takes a newer one a few times a
 * second, the last one always. Everything else in the scene follows at once. */
export class SlideDrag {
  private edited: Settings | undefined
  private stands: Settings | undefined
  private key = ''
  private built = -Infinity
  private copy: { of: Settings; key: string; view: Settings } | undefined
  /** Call this when a hand has changed the scene. Any other new scene, from a
   * preset, a tour or a morph, gets its own rock at once. */
  edit(s: Settings) {
    this.edited = s
  }
  /** The scene with the rock that stands now. */
  view(s: Settings): Settings {
    if (s !== this.edited || !this.key || !this.stands) return s
    // A lake cliff is cut for its slide, so the rock changes together with the land.
    if (hasLakeCliff(s)) return s
    const { stands, key } = this, asked = slideShape(s)
    if (!asked || asked === key) return s
    if (this.copy?.of !== s || this.copy.key !== key) {
      const view = carryFeedback(s, copySettings(s))
      for (const part of slideKeys) view[part] = stands[part]
      view.lip = stands.lip
      this.copy = { of: s, key, view }
    }
    // Another land needs another rock, whatever the hand does.
    return slideShape(this.copy.view) === key ? this.copy.view : s
  }
  /** The scene to draw in this frame, which may bring a newer rock. */
  next(s: Settings, seconds: number): Settings {
    const view = this.view(s)
    if (view !== s && seconds - this.built < pause) return view
    const key = slideShape(s)
    if (key !== this.key) this.built = seconds
    this.key = key
    this.stands = key ? s : undefined
    this.copy = undefined
    return s
  }
}
