import { deviceKeys, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { MotionPad } from '@waterfallsim/studio/ui/motion-pad'

/** Draw the live position but edit the authored settings. MotionPad owns
 * input, visibility and repaint timing for each strip's interactive meter. */
export abstract class InsertPad extends MotionPad {
  static override properties = {
    ...super.properties, track: {}, active: { type: Boolean }, sample: { attribute: false },
  }
  declare track: TrackId
  declare active: boolean
  declare sample: () => { values: Float32Array, state?: string } | undefined

  protected override get padMode() { return this.track }
  protected get keys() { return deviceKeys(this.track) }
  protected get shown() { return this.live ?? this.settings }
  protected override watch() { return this.active }
  protected get values() { return this.active ? this.sample()?.values : undefined }
}
