import type { DesktopPictures } from '@waterfallmusic/sdk/appearance'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { mountWaterfallMusic } from '@waterfallmusic/sdk/host'
import { SongKeeper } from '@waterfallmusic/sdk/song-keeper'

const catalog = document.getElementById('desktop-pictures')
const pictures: DesktopPictures = JSON.parse(catalog?.textContent || '{}')
catalog?.remove()
const keeper = new SongKeeper()
function start() {
  const container = requiredElements(document)('#waterfallmusic')
  for (;;) {
    try {
      return mountWaterfallMusic(container, { page: true, pictures, prepare: keeper.restore })
    } catch (error) {
      // A song that breaks the desk cannot keep the page shut. The next try has the copy
      // before it, and the last one has no song.
      if (!keeper.more) throw error
    }
  }
}
function open() {
  const waterfallMusic = Object.assign(start(), { mount: mountWaterfallMusic })
  Object.defineProperty(window, 'waterfallMusic', { value: waterfallMusic })
  keeper.keep(waterfallMusic)
}
// The song of the last visit comes from the disk. The opening screen stays until then.
if (keeper.waiting)
  Object.defineProperty(window, 'waterfallMusicOpening', {
    value: keeper.find().then(open).catch(reportError),
  })
else open()
