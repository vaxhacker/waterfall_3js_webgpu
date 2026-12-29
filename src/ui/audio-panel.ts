import type { PropertyValues } from 'lit'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import type { SceneSlot } from '@waterfallsim/studio/scene/crossfader'
import { RackConnection } from '@waterfallsim/studio/ui/rack-audio'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { ControlScene } from '@waterfallsim/studio/ui/control-scene'
import { copyParkedLevels } from '@waterfallsim/studio/scene/arrival'
import { instruments, type InstrumentSpec } from '@waterfallsim/studio/ui/instrument-catalog'
import { analogKeys } from '@waterfallsim/studio/scene/analog-design'
import { mixerOwners } from '@waterfallsim/studio/scene/mixer'
import { channelIds, deviceKeys, insertOwners, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { lockGroups } from '@waterfallsim/studio/scene/random'
import { demoKeys } from '@waterfallsim/studio/scene/post-programs'
import { defaults, type Settings } from '@waterfallsim/studio/scene/settings'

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
const local = new Map<string, TrackId>()
for (const key of Object.values(deviceKeys('Master'))) local.set(key, 'Master')
for (const track of [...channelIds, 'Master'] as const) {
  for (const key of Object.values(analogKeys(track))) local.set(key, track)
}
for (const { bus, keys } of Object.values<InstrumentSpec>(instruments)) {
  if (!bus) continue
  // Rivet owns the older Beat, Pulse and Break names. Strata owns Pad
  // and PadEnter, while Choir also displays its Drift and Detune.
  const prefix = bus === 'Drone' ? 'audioPad' : `audio${bus}`
  for (const key of keys)
    if (bus === 'Drums' || key.startsWith(prefix)) local.set(key, bus)
}
const trackFor = (key: string) => local.get(key) ?? insertOwners.get(key)?.id ?? mixerOwners.get(key)

// A visual input or another strip can invalidate a local Undo even
// when this channel's dials stay still on a flat section of a curve.
// Only compare authored changes. A moving live frame has no history.
function linkedEdit(before: Settings, after: Settings, view: TrackId | 'Mixer') {
  const arms = after.octopus
  if (!arms?.targets.length) return false
  const { source, targets } = arms
  if (before[source] === after[source] && targets.every(t => before[t.key] === after[t.key])) return false
  const owns = (key: string) => view === 'Mixer' ? key.startsWith('audio') : trackFor(key) === view
  return owns(source) || targets.some(t => owns(t.key))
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
    // Return controls gate every wet-only source. Only crossing the
    // threshold changes the path, but the return itself still needs updates.
    if ((key === 'audioTapeALevel' || key === 'audioTapeBLevel') && (before[key] > -60) !== (after[key] > -60)) return undefined
    if ((key === 'audioTapeAMute' || key === 'audioTapeBMute') && (before[key] >= .5) !== (after[key] >= .5)) return undefined
    const owner = trackFor(key)
    if (!owner || key.endsWith('Solo')) return undefined
    tracks.add(owner)
    // PUREMOODS reads these two strips to choose the accompaniment chord.
    if (after.audioMood && (owner === 'Synth' || owner === 'Wf2080')) {
      tracks.add('Didgeridoo')
      tracks.add('Carrier')
    }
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
  declare audio?: FallsAudio
  declare deck?: SceneSlot
  constructor() {
    super()
    RackConnection.provide(this, () => this.sourceAudio)
  }
  protected get sourceAudio() {
    return this.audio?.forSlot?.(this.deck) ?? this.audio
  }

  private deferred = false
  private readonly rackScene = new ControlScene(this)

  /** An app may also run outside the shell or inside another rack. */
  protected presentControls(visit: object | undefined) {
    this.rackScene.load(visit)
    this.rackScene.sample(this.settings, this.base ?? this.settings)
  }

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
    if (soundChanged(old, this.base, this.audioView) || (old && linkedEdit(old, this.base, this.audioView))) return true
    copyParkedLevels(old, this.base, this.rackScene.current)
    return false
  }
}
