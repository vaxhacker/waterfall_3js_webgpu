import { requiredElements } from '@waterfallsim/sdk/dom'
import { mountClips } from '@waterfallmusic/sdk/clips'
export const mixer = mountClips(requiredElements(document)('main'))
