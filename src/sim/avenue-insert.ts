import { avenueBank, avenueCore, avenueTable } from '@waterfallsim/studio/scene/avenue-kernel'
import type { AvenuePatch } from '@waterfallsim/studio/scene/avenue'
import type { AvenueChanges } from '@waterfallsim/studio/scene/avenue-tuning'
import { baseHalfBand, halfBand } from '@waterfallsim/studio/scene/half-band'
import { stripWorklet, volumeStripProcessor } from '@waterfallsim/studio/scene/strip-worklet'

function source(name: string, table: typeof avenueTable) {
  return volumeStripProcessor(
    name,
    `(rate, frame) => (${avenueCore.toString()})(rate, frame, ${JSON.stringify(table)},
      ${halfBand.toString()}, new Float64Array(${JSON.stringify([...baseHalfBand])}))`,
  )
}
export const avenueSource = (changes?: AvenueChanges) => source('waterfall-avenue', avenueBank(changes))

function factory(processor: string, table: typeof avenueTable) {
  return stripWorklet<AvenuePatch & { loudness?: number }>({
    processor,
    source: () => source(processor, table),
    readings: 15,
    heard: p => !!p.power,
  })
}
export const avenueInsert = factory('waterfall-avenue', avenueTable)

/** Register a distinct processor per custom calibration. A context can host
 * two tunings side by side. Reuse the returned factory for identical strips. */
let serial = 0
export function tunedAvenueInsert(changes: AvenueChanges) {
  return factory('waterfall-avenue-' + ++serial, avenueBank(changes))
}
