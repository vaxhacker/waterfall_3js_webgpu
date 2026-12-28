import { gateDischarge } from './headworks'
import { worksRunning } from './headworks-design'
import { riverSupply } from './inflow'
import type { Settings } from './settings'

export function riverFlow(s: Settings) {
  return worksRunning(s) ? gateDischarge(s) : riverSupply(s)
}

export function riverVelocity(s: Settings) {
  if (!s.riverEnabled) return 0
  // For a rectangular channel Q = width × depth × mean speed. At fixed discharge
  // doubling either dimension halves the linked speed. Freezing scales both modes,
  // while reversing the falls flips only the linked current.
  const speed = s.riverLinked ? riverFlow(s) / (s.riverWidth * s.riverDepth) : s.riverVelocity
  return speed * (1 - s.freeze / 100) * (s.riverLinked ? s.fallDirection : 1)
}
