import { indexNextScene } from '@waterfallsim/studio/scene/scene-search'
import { shippedPicture } from '@waterfallsim/studio/scene/shipped-pictures'
import { idle, inSpareMoments } from '@waterfallsim/studio/ui/spare-moments'
import { loadStudios } from '@waterfallsim/studio/ui/studio-loader'

/** Warm the editors and search after the first completed scene. Idle
 * callbacks can run while terrain and textures still need the connection.
 * An earlier click starts the same shared import from InstrumentView. */
export function prepareBehindOpening() {
  idle(() => {
    // The window itself reports a failed download, and asks again.
    void loadStudios().catch(() => {})
    void shippedPicture(0)
    inSpareMoments(indexNextScene)
  })
}
