import { avenueCore, avenueTable } from '@waterfallsim/studio/audio/avenue'
import type { AvenuePatch } from '@waterfallsim/studio/scene/avenue'
import { stripProcessor, stripWorklet } from '@waterfallsim/studio/scene/strip-worklet'

export const avenueSource = () =>
  stripProcessor(
    'waterfall-avenue',
    `(rate, frame) => (${avenueCore.toString()})(rate, frame, ${JSON.stringify(avenueTable)})`,
  )
const attach = stripWorklet<AvenuePatch>({
  processor: 'waterfall-avenue',
  source: avenueSource,
  readings: 15,
  heard: p => !!p.power,
})

/** Keep the editor independent of insertion order. Allocate the worklet
 * only on an enabled strip, after the movable path and its crossfade. */
export function avenueInsert(destination: AudioNode) {
  const input = destination.context.createGain()
  input.connect(destination)
  let unit: ReturnType<typeof attach> | undefined
  return {
    input,
    update(p: AvenuePatch | undefined, open = true) {
      if (!unit && p?.power && open) {
        unit = attach(destination)
        input.disconnect(destination)
        input.connect(unit.input)
      }
      if (!unit) return
      if (p) unit.update(p, open)
      else unit.silence()
    },
    get unit() {
      return unit
    },
    close() {
      input.disconnect()
      unit?.close()
    },
  }
}
