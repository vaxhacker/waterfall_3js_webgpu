/** AUDIOWARMER on a strip, in the wiring that the newer effects share. */
import type { WarmFrame } from '@waterfallsim/studio/scene/audiowarmer-catalog'
import { warmProcessor, warmSource } from '@waterfallsim/studio/scene/audiowarmer-processor'
import { stripWorklet } from '@waterfallsim/studio/scene/strip-worklet'

export const audiowarmerInsert = stripWorklet<WarmFrame>({
  processor: warmProcessor, source: warmSource, readings: 8,
  heard: s => s.audioWarmBypass < .5 && s.audioWarmMix > 0,
})
