import type { PropertyValues } from 'lit'
import { SettingsPanel } from './fields'
import { copyParkedLevels } from './mix-strip'
import { instruments, type InstrumentSpec } from './instrument-catalog'
import { analogKeys } from '../sim/analog-design'
import { mixerOwners } from '../sim/mixer'
import { channelIds, deviceKeys, insertOwners, type TrackId } from '../sim/insert-design'
import { lockGroups } from '../sim/random'
import { demoKeys } from '../sim/post-programs'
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
  ...demoKeys,
  'lfoClock',
])
const inputs = (Object.keys(defaults) as (keyof Settings)[]).filter(key => !visual.has(key))

// Only narrow a sample for fields owned exclusively by one strip.
// Solo switches, shared transport, pitch and scene sensors affect peers.
// Keep shared instruments together, including all three on the Drone bus.
const local = new Map<string, TrackId>()
for (const key of Object.values(deviceKeys('Master'))) local.set(key, 'Master')
for (const track of [...channelIds, 'Master'] as const) {
  for (const key of Object.values(analogKeys(track))) local.set(key, track)
}
for (const instrument of Object.values<InstrumentSpec>(instruments)) {
  if (!instrument.bus) continue
  // Brin and City share Drone, and Apollo shares Field. Their voice
  // dials still belong to the corresponding strip.
  const strip = `audio${instrument.bus}`
  const voice = instrument.voice && `audio${instrument.voice}`
  for (const key of instrument.keys)
    if (key.startsWith(strip) || (voice && key.startsWith(voice))) local.set(key, instrument.bus)
}
function affected(before: Settings, after: Settings) {
  const tracks = new Set<TrackId>()
  for (const key of inputs) {
    if (before[key] === after[key]) continue
    // Instruments show whether the output is silent. The Master strip
    // alone displays the actual volume between nonzero positions.
    if (key === 'audioLevel' && before.audioLevel > 0 && after.audioLevel > 0) {
      tracks.add('Master')
      continue
    }
    const owner = local.get(key) ?? insertOwners.get(key)?.id ?? mixerOwners.get(key)
    if (!owner || key.endsWith('Solo')) return undefined
    tracks.add(owner)
  }
  return tracks
}

// All open sound editors see the same live and authored pairs in a Lit
// batch. Keep both comparisons until the next microtask so alternating
// between them never scans the entire insert bank once per window.
const samples: { before: Settings; after: Settings; tracks: ReturnType<typeof affected> }[] = []
function soundChanged(before: Settings | undefined, after: Settings, view: TrackId | 'Mixer') {
  if (!before) return true
  let sample = samples.find(pair => pair.before === before && pair.after === after)
  if (!sample) {
    if (!samples.length) queueMicrotask(() => { samples.length = 0 })
    sample = { before, after, tracks: affected(before, after) }
    samples.push(sample)
  }
  const { tracks } = sample
  return !tracks || (view === 'Mixer' ? tracks.size > 0 : tracks.has(view))
}

export abstract class AudioPanel extends SettingsPanel {
  declare base?: Settings
  private deferred = false

  protected get audioView(): TrackId | 'Mixer' | undefined {
    return 'Mixer'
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
    if (!this.hasUpdated || !changed.has('settings') || !this.base || !this.audioView) return true
    const before = changed.get('settings')
    if (changed.size === 1) return soundChanged(before, this.settings, this.audioView)
    // An edit replaces both snapshots. A routed control may have
    // the same live value after a genuine edit, so check the base as well.
    if (changed.size !== 2 || !changed.has('base')) return true
    if (soundChanged(before, this.settings, this.audioView)) return true
    const old = changed.get('base')
    if (soundChanged(old, this.base, this.audioView)) return true
    copyParkedLevels(old, this.base)
    return false
  }
}
