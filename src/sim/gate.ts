/** Gate on a strip, in the wiring that the newer effects share. */
import { gateWorks, type GateFrame } from '@waterfallsim/studio/scene/gate-design'
import { gateProcessor, gateSource } from '@waterfallsim/studio/scene/gate-processor'
import { stripWorklet } from '@waterfallsim/studio/scene/strip-worklet'

export const gateInsert = stripWorklet<GateFrame>({
  processor: gateProcessor, source: gateSource, readings: 3,
  lasts: true,
  heard: s => gateWorks(s.audioGateBypass, s.audioGateFloor),
})
