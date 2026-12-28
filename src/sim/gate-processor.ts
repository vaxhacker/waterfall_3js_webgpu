/** Gate on the audio thread, and the text that brings it there. */
import { gateKernel } from '../audio/gate-kernel'
import { stripProcessor } from './strip-worklet'

export const gateProcessor = 'cascade-gate'
export const gateSource = () => stripProcessor(gateProcessor, gateKernel.toString())
