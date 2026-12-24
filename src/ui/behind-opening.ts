import { indexNextScene } from '../sim/scene-search'
import { shippedPicture } from '../sim/shipped-pictures'
import { idle, inSpareMoments } from './spare-moments'
import { loadStudios } from './studio-loader'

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
