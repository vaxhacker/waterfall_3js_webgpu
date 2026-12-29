import { requiredElements } from '@waterfallsim/sdk/dom'
import '@waterfallmusic/sdk/desktop'
import { mountClips } from '@waterfallmusic/sdk/clips'
export const mixer = mountClips(requiredElements(document)('duet-desktop main'))
