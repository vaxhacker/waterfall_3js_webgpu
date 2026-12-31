import { avenueCore, avenueTable } from '@waterfallsim/studio/scene/avenue-kernel'
import type { AvenuePatch } from '@waterfallsim/studio/scene/avenue'
import { baseHalfBand, halfBand } from '@waterfallsim/studio/scene/half-band'
import { stripWorklet, volumeStripProcessor } from '@waterfallsim/studio/scene/strip-worklet'

export const avenueSource = () =>
  volumeStripProcessor(
    'waterfall-avenue',
    `(rate, frame) => (${avenueCore.toString()})(rate, frame, ${JSON.stringify(avenueTable)},
      ${halfBand.toString()}, new Float64Array(${JSON.stringify([...baseHalfBand])}))`,
  )
/** The console on one strip, behind its movable rack and the fades of that rack. */
export const avenueInsert = stripWorklet<AvenuePatch & { loudness?: number }>({
  processor: 'waterfall-avenue',
  source: avenueSource,
  readings: 15,
  heard: p => !!p.power,
})
