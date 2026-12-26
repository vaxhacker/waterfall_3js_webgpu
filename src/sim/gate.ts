/** Gate on a strip, in the wiring that the newer effects share. */
import { gateWorks, type GateFrame } from './gate-design'
import { gateProcessor, gateSource } from './gate-processor'
import { stripWorklet } from './strip-worklet'

export const gateInsert = stripWorklet<GateFrame>({
  processor: gateProcessor, source: gateSource, readings: 3,
  lasts: true,
  heard: s => gateWorks(s.audioGateBypass, s.audioGateFloor),
})
