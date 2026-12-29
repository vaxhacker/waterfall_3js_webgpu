import { hasLakeCliff } from '@waterfallsim/studio/scene/lake-cliff'
import { carryFeedback } from '@waterfallsim/studio/scene/modulation'
import { slideKeys, slideShape } from '@waterfallsim/studio/scene/rock-slide'
import { copySettings, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'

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
  private releasedShape = ''
  private copy: { of: Settings; key: string; view: Settings } | undefined
  /** Call this when a hand has changed the scene. Any other new scene, from a
   * preset, a tour or a morph, gets its own rock at once. */
  edit(s: Settings) {
    this.edited = s
  }
  /** Give the released shape one turn outside the drag timer. A later
   * edit of the same rock can still arrive before the next frame. */
  release(s: Settings, key: Parameter) {
    if (s !== this.edited || !this.stands || this.stands[key] === s[key]) return
    if (key === 'lip' || slideKeys.some(part => part === key)) this.releasedShape = slideShape(s)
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
    const key = slideShape(s)
    const released = key === this.releasedShape
    this.releasedShape = ''
    if (view !== s && !released && seconds - this.built < pause) return view
    if (key !== this.key) this.built = seconds
    this.key = key
    this.stands = key ? s : undefined
    this.copy = undefined
    return s
  }
}
