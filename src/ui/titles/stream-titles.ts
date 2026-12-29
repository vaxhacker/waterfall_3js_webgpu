import type { Broadcast } from '@waterfallsim/studio/ui/broadcast'
import { TitlePress } from '@waterfallsim/studio/ui/titles/press'
import { TitleFrames, type TourTitles } from '@waterfallsim/studio/ui/titles/tour-titles'

/** Lays the titles over the picture that a stream sends. The page has its own
 * canvas for them, which a copy of the scene does not contain. */
export function streamTitles(titles: TourTitles, broadcast: Broadcast) {
  const press = new TitlePress()
  broadcast.layer = {
    get stamp() { return titles.stamp },
    paint(paper, { width, height }) {
      const { picture } = titles
      if (picture) press.paint(paper, picture, { width, height })
    },
  }
  new TitleFrames(broadcast.layerMoved).follow(titles)
}
