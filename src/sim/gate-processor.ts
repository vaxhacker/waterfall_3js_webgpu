/** Gate on the audio thread, and the text that brings it there. */
import { gateCore, expansionGain } from '@waterfallsim/studio/audio/gate-kernel'
import { stripProcessor } from '@waterfallsim/studio/scene/strip-worklet'

export const gateProcessor = 'cascade-gate'
export const gateSource = () => stripProcessor(gateProcessor, `(rate, first) => (${gateCore.toString()})(rate, first, ${expansionGain.toString()})`)
