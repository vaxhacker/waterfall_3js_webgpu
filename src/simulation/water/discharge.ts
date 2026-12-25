import { gateDischarge } from './headworks/headworks'
import { worksRunning } from './headworks/headworks-design'
import { riverSupply } from './inflow'
import type { Settings } from '../settings/settings'

export function riverFlow(s: Settings) {
  return worksRunning(s) ? gateDischarge(s) : riverSupply(s)
}

export function riverVelocity(s: Settings) {
  if (!s.riverEnabled) return 0
  const speed = s.riverLinked ? riverFlow(s) / (s.riverWidth * s.riverDepth) : s.riverVelocity
  return speed * (1 - s.freeze / 100) * (s.riverLinked ? s.fallDirection : 1)
}
