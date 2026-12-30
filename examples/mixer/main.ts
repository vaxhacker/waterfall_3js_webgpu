import { offerPage, scriptDialog } from '@waterfallsim/sdk/automation'
import { clipAutomation } from '@waterfallmusic/sdk/clip-automation'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { mountClips } from '@waterfallmusic/sdk/clips'
const host = requiredElements(document)('main')
export const mixer = mountClips(host)
export const automation = clipAutomation(mixer)
host.addEventListener('open-script', scriptDialog(automation, 'clips()'))
offerPage(automation)
