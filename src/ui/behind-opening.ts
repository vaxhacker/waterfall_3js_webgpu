import { indexNextScene } from '../sim/scene-search'
import { loadStudios } from './studio-loader'

// Safari has no idle callback. A short timer leaves room for a frame.
const idle = (work: (left: () => number) => void) =>
  'requestIdleCallback' in window
    ? requestIdleCallback((deadline) => work(() => deadline.timeRemaining()), { timeout: 2000 })
    : setTimeout(() => {
        const end = performance.now() + 5
        work(() => end - performance.now())
      }, 50)

/** Get ready what a first click will need, in spare moments. The loading
 * screen has plenty of them while the graphics driver compiles. */
export function prepareBehindOpening() {
  idle(() => {
    // The window itself reports a failed download, and asks again.
    void loadStudios().catch(() => {})
    const index = (left: () => number) => {
      let more = true
      do more = indexNextScene()
      while (more && left() > 2)
      if (more) idle(index)
    }
    idle(index)
  })
}
