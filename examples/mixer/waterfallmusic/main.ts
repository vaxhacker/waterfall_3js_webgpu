import { requiredElements } from '@waterfallsim/sdk/dom'
import { mountWaterfallMusic } from '@waterfallmusic/sdk/host'

declare const MUSIC_WALLPAPERS: Record<string, string>
export const waterfallMusic = Object.assign(
  mountWaterfallMusic(requiredElements(document)('#waterfallmusic'), {
    page: true,
    pictures: typeof MUSIC_WALLPAPERS === 'undefined' ? {} : MUSIC_WALLPAPERS,
  }),
  { mount: mountWaterfallMusic },
)
Object.defineProperty(window, 'waterfallMusic', { value: waterfallMusic })
