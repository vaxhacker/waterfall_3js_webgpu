import type { DesktopPictures } from '@waterfallmusic/sdk/appearance'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { mountWaterfallMusic } from '@waterfallmusic/sdk/host'

const catalog = document.getElementById('desktop-pictures')
const pictures: DesktopPictures = JSON.parse(catalog?.textContent || '{}')
catalog?.remove()
export const waterfallMusic = Object.assign(
  mountWaterfallMusic(requiredElements(document)('#waterfallmusic'), {
    page: true,
    pictures,
  }),
  { mount: mountWaterfallMusic },
)
Object.defineProperty(window, 'waterfallMusic', { value: waterfallMusic })
void waterfallMusic.shell.updateComplete.then(() => document.getElementById('music-splash')?.remove())
