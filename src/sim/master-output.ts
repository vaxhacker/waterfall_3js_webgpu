import { limiter } from '@waterfallsim/studio/scene/limiter-design'
import { stereoizer } from '@waterfallsim/studio/scene/stereoizer-design'

// These devices follow the movable inserts. Each has one editor, one tap
// and one set of controls shared by both decks. This is signal order.
// The separate saved order in settings.ts must survive later additions.
const devices = { Stereoizer: stereoizer, Limiter: limiter }
export type OutputStage = keyof typeof devices
export const outputStages: readonly OutputStage[] = Object.keys(devices) as OutputStage[]
export function isOutputStage(stage: string): stage is OutputStage {
  return Object.hasOwn(devices, stage)
}

function owners() {
  const keys = new Map<string, OutputStage>()
  for (const stage of outputStages) {
    for (const key of Object.keys(devices[stage].controls)) {
      if (keys.has(key)) throw Error(`Repeated output control ${key}`)
      keys.set(key, stage)
    }
  }
  return keys
}
export const outputOwners: ReadonlyMap<string, OutputStage> = owners()
