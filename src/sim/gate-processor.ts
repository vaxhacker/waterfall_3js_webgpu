/** Gate on the audio thread, and the text that brings it there. */
import { gateKernel } from '@waterfallsim/studio/scene/gate-kernel'
import { stripProcessor } from '@waterfallsim/studio/scene/strip-worklet'

export const gateProcessor = 'cascade-gate'
export const gateSource = () => stripProcessor(gateProcessor, gateKernel.toString())
