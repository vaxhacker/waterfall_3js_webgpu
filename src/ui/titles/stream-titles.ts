import type { Broadcast } from '../broadcast'
import { TitlePress } from './press'
import { TitleFrames, type SceneTitles } from './scene-titles'

/** Lays the names over the picture that a stream sends. The page has its own
 * canvas for them, which a copy of the scene does not contain. */
export function streamTitles(titles: SceneTitles, broadcast: Broadcast) {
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
