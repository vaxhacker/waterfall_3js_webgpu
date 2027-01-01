import type { DesktopPictures } from '@waterfallmusic/sdk/appearance'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { mountWaterfallMusic, type MusicHost } from '@waterfallmusic/sdk/host'
import { prepareBuffering } from '@waterfallmusic/sdk/buffering'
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
// Compile in parallel with storage. The opening screen is the only
// loading UI. It also owns the error and reload action if Wasm is blocked.
const buffering = prepareBuffering()
const restoring = keeper.waiting
const song = restoring ? keeper.find() : undefined
const opening = Promise.all([buffering, song])
  .then(() => (restoring ? keeper.first(mount) : mount()))
  .then(open)
Object.defineProperties(window, {
  waterfallMusicBuffering: { value: buffering },
  waterfallMusicOpening: { value: opening },
})
// The page observes the original promises after DOMContentLoaded. An
// embedded entry without the opening script must still surface the error.
void opening.catch(error => {
  if (!document.querySelector('music-opening')) reportError(error)
})
