import type { DesktopPictures } from '@waterfallmusic/sdk/appearance'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { mountWaterfallMusic, type MusicHost } from '@waterfallmusic/sdk/host'
import { SongKeeper } from '@waterfallmusic/sdk/song-keeper'

const catalog = document.getElementById('desktop-pictures')
const pictures: DesktopPictures = JSON.parse(catalog?.textContent || '{}')
catalog?.remove()
const keeper = new SongKeeper()
const mount = () =>
  mountWaterfallMusic(requiredElements(document)('#waterfallmusic'), {
    page: true,
    pictures,
    prepare: keeper.restore,
  })
function open(desk: MusicHost) {
  const waterfallMusic = Object.assign(desk, { mount: mountWaterfallMusic })
  Object.defineProperty(window, 'waterfallMusic', { value: waterfallMusic })
  keeper.keep(waterfallMusic)
}
// The song of the last visit comes from the disk. The opening screen stays until a desk is
// drawn with it, as a song that breaks the desk must not keep the page shut.
if (keeper.waiting)
  Object.defineProperty(window, 'waterfallMusicOpening', {
    value: keeper
      .find()
      .then(() => keeper.first(mount))
      .then(open)
      .catch(reportError),
  })
else open(mount())
