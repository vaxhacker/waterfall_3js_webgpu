import { indexNextScene } from '@waterfallsim/studio/scene/scene-search'
import { shippedPicture } from '@waterfallsim/studio/scene/shipped-pictures'
import { idle, inSpareMoments } from '@waterfallsim/studio/ui/spare-moments'
import { loadStudios } from '@waterfallsim/studio/ui/studio-loader'

/** Get ready what a first click will need, in spare moments. The loading
 * screen has plenty of them while the graphics driver compiles. */
export function prepareBehindOpening() {
  idle(() => {
    // The window itself reports a failed download, and asks again.
    void loadStudios().catch(() => {})
    void shippedPicture(0)
    inSpareMoments(indexNextScene)
  })
}
