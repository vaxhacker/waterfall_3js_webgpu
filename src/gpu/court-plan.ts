import { poolAxis } from '@waterfallsim/studio/scene/resort'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { bankScale, type Footprint } from '@waterfallsim/studio/graphics/bank-space'

// Both the masonry and the ground use these dimensions in world metres.
export const colonnade = { centerX: -0.68, spacing: 3.84, front: 5.2, bayDepth: 2.3, half: 1.025 }
export const gatePier = { offset: 4.42, z: -1.034, width: 1.29, depth: 1.25 }
export const galleryPost = { offset: 5.83, z: 0.29, span: 2.24, width: 0.72, depth: 0.67 }

// Front bays move apart with the banks, each as one piece.
export function columnX(s: Settings, side: number, z: number) {
  const { centerX, spacing } = colonnade
  const { max, min } = Math
  const expansion = 2.48 * (bankScale(s.opening, max(0.6, s.bankStart), z) - 1)
  const hearth = side < 0 && s.fire ? 1.23 * min(1, max(0, (z - 1.6) / 1.43)) : 0
  return centerX + side * (spacing + min(2.85, max(hearth, expansion)))
}

/** A built gate takes the rear bays, a gallery takes the front ones.
 * Keep the rock cuts broad enough for the treads. Rooted plants and
 * basalt shafts need only avoid the individual piers. */
export function courtPlan(s: Settings) {
  const ruins = s.region === 'Ancient ruins'
  if (!ruins && !s.relicGate && !s.relicBays) return
  const arch = ruins && !s.relicGate,
    forecourt = ruins && !s.relicBays
  const bays = []
  const cuts: Footprint[] = [],
    piers: Footprint[] = []
  const { front, bayDepth, half } = colonnade
  const margin = half + 0.075
  // Fit widest first. The last two bays flank the waterfall sill.
  for (let bay = forecourt ? 0 : 2; bay < (arch ? 5 : 2); bay++) {
    const z = front - bay * bayDepth
    const left = columnX(s, -1, z),
      right = columnX(s, 1, z)
    bays.push({ bay, z, left, right })
    for (const axis of [left, right]) piers.push({ axis, width: margin, start: z - margin, end: z + margin })
    const end = forecourt ? front + margin : front - 2 * bayDepth + margin
    if (bay < 3) {
      const start = bay === 2 ? z - bayDepth - margin : z - margin
      cuts.push({ axis: (left + right) / 2, width: (right - left) / 2 + margin, start, end })
    } else if (bay === 4) {
      for (const axis of [left, right]) cuts.push({ axis, width: margin, start: z - margin, end })
    }
  }
  for (const side of [-1, 1]) {
    if (s.relicGate) {
      const { offset, z, width, depth } = gatePier
      const pier = { axis: poolAxis + side * offset, width, start: z - depth, end: z + depth }
      piers.push(pier)
      cuts.push(pier)
    }
    if (s.relicBays) {
      const { offset, z, span, width, depth } = galleryPost
      const axis = poolAxis + side * offset
      cuts.push({ axis, width, start: z - depth, end: z + s.relicBays * span + depth })
      for (let i = 0; i <= s.relicBays; i++) {
        const at = z + i * span
        piers.push({ axis, width, start: at - depth, end: at + depth })
      }
    }
  }
  return { arch, forecourt, bays, cuts, piers }
}
export type Court = NonNullable<ReturnType<typeof courtPlan>>
