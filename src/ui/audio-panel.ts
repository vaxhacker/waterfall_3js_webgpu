import type { PropertyValues } from 'lit'
import { SettingsPanel } from './fields'
import { lockGroups } from '../sim/random'
import { defaults, type Settings } from '../sim/settings'

// Only these groups are independent of the channel rack and its source
// editors. Keep the rest, including scene triggers (forge, wheel, wildlife),
// the entire insert bank, routing, oscillator depths and sidechain inputs.
// The clock itself is read by transport callbacks, never by a sound editor.
const visual = new Set<keyof Settings>([
  ...lockGroups['Sky & weather'],
  ...lockGroups.Camera,
  ...lockGroups.Textures,
  ...lockGroups.Color,
  ...lockGroups.Interface,
  'lfoClock',
])
const inputs = (Object.keys(defaults) as (keyof Settings)[]).filter(key => !visual.has(key))

// The mixer and all open apps receive the same pair of sampled scenes in
// one Lit batch. Compare once and release both references before the next
// turn. Do not cache across edits or retain an unbounded history of frames.
let sample: { before: Settings; after: Settings; changed: boolean } | undefined
function soundChanged(before: Settings | undefined, after: Settings) {
  if (!before) return true
  if (sample?.before === before && sample.after === after) return sample.changed
  const changed = inputs.some(key => before[key] !== after[key])
  if (!sample) queueMicrotask(() => { sample = undefined })
  sample = { before, after, changed }
  return changed
}

export abstract class AudioPanel extends SettingsPanel {
  declare base?: Settings
  private deferred = false

  protected get audioOnly() {
    return true
  }
  protected override shouldUpdate(changed: PropertyValues<this>) {
    if (!super.shouldUpdate(changed)) {
      this.deferred = true
      return false
    }
    // A reveal may share a Lit batch with a new sample. Its previous
    // settings then describe the hidden frame, not the visible controls.
    if (this.deferred) {
      this.deferred = false
      return true
    }
    if (!this.hasUpdated || changed.size !== 1 || !changed.has('settings') || !this.base || !this.audioOnly) return true
    return soundChanged(changed.get('settings'), this.settings)
  }
}
