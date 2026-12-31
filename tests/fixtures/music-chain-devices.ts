// The devices that `track-devices` does not list yet, built from the public
// parts of a project. The chain, its faces and its windows only see entry keys,
// so they can be tested before that model is complete. Every bank steps aside
// as soon as the real module has it. Delete this file then.
import { devices as constellation, fresh } from '@waterfallmusic/sdk/constellation/bank'
import { deviceDefaults } from '@waterfallmusic/sdk/constellation/parameters'
import { generators } from '@waterfallmusic/sdk/generators/bank'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { channelNumbers } from '@waterfallmusic/sdk/sequence'
import { availableEffects, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { colorPower, isColor } from '@waterfallsim/studio/scene/color-design'
import { deviceKeys, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { mixerBuses } from '@waterfallsim/studio/scene/mixer'
import { editRack, rackOrder } from '@waterfallsim/studio/scene/rack-edit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { effectNames } from '@waterfallsim/studio/ui/rack-add'
import * as real from '../../examples/mixer/waterfallmusic/track-devices'
import type { CatalogEntry, DeviceKind, TrackDevice } from '../../examples/mixer/waterfallmusic/track-devices'

export type * from '../../examples/mixer/waterfallmusic/track-devices'

const later = real as {
  stripDevices?: (project: MusicProject, bus: TrackId) => readonly TrackDevice[]
  addStripDevice?: (project: MusicProject, bus: TrackId, key: string) => string
}
const listed = new Set(real.catalog().map(({ key }) => key))
const effects = availableEffects('Master')
const entry = (key: string, title: string, kind: DeviceKind, scope: CatalogEntry['scope'] = 'track') => ({
  key,
  title,
  kind,
  scope,
  help: title,
  folder: 'Fixture',
  tags: [],
})
const extra = new Map(
  [
    entry('px', 'PX-24XXL', 'midi'),
    ...Object.values(generators).map(g => entry('generator:' + g.id, g.title, 'midi')),
    entry('wf33', 'WF-33', 'instrument', 'song'),
    entry('sampler', 'Sampler', 'instrument', 'song'),
    ...Object.entries(constellation).map(([id, d]) => entry('constellation:' + id, d.title, d.kind, 'song')),
    entry('studio:grains', 'Grains', 'instrument', 'song'),
    ...effects.map(id => entry('strip:' + id, effectNames[id] ?? id, 'effect')),
  ]
    .filter(({ key }) => !listed.has(key))
    .map(row => [row.key, row]),
)
export const catalog = (): readonly CatalogEntry[] => [...real.catalog(), ...extra.values()]

const powers: Partial<Record<RackEffect, string>> = {
  EQ: 'audioEqBypass',
  Glue: 'audioGlueBypass',
  Tape: 'audioTapeBypass',
  Converter: 'audioConverterBypass',
  Reverb: 'audioReverbBypass',
  Gate: 'audioGateBypass',
  BLKH0LE: 'audioHoleBypass',
  SPACEDUB: 'audioDubBypass',
  Comb: 'audioCombBypass',
  FUMAR0LE: 'audioVentBypass',
  AUDIOWARMER: 'audioWarmBypass',
  RIPTIDE: 'audioRipBypass',
  UNDERTOW: 'audioTowBypass',
  MISTBANK: 'audioMistBypass',
}
type Strip = TrackDevice & { bus: TrackId; shared: readonly number[] }
function onBus(project: MusicProject, bus: TrackId, channel: number): Strip[] {
  const { settings } = project
  const shared = project.tracks.midi.filter(n => n !== channel && project.audioTo(n) === bus)
  return rackOrder(settings, bus).map((id, index) => {
    const name = isColor(id) ? colorPower[id] : powers[id]
    const key = name && (deviceKeys(bus) as Record<string, string | undefined>)[name]
    const flat = settings as unknown as Record<string, number>
    const tune = (patch?: Partial<Settings>) => patch && project.tune(patch)
    return {
      uid: `strip:${bus}:${id}`,
      entry: extra.get('strip:' + id)!,
      channel,
      bus,
      shared,
      index,
      bypassed: !!key && flat[key]! > 0.5,
      ...(key ? {} : { canBypass: false }),
      setBypassed: off => key && tune({ [key]: off ? 1 : 0 }),
      moveTo: to => tune(editRack(project.settings, bus, { move: id, to })),
      remove() {
        const { effectChains, vintageEQ, vintageFX } = project.settings
        tune(editRack(project.settings, bus, { remove: id }))
        return () => tune({ effectChains, vintageEQ, vintageFX })
      },
    } satisfies Strip & { canBypass?: boolean }
  })
}
export const stripDevices: typeof later.stripDevices =
  later.stripDevices ?? ((project, bus) => onBus(project, bus, 0))
export const addStripDevice: typeof later.addStripDevice =
  later.addStripDevice ??
  ((project, bus, key) => {
    const id = key.slice('strip:'.length) as RackEffect
    const patch = editRack(project.settings, bus, { add: id })
    if (!patch) throw RangeError(extra.get(key)!.title + ' is already on this audio strip.')
    project.tune(patch)
    return `strip:${bus}:${id}`
  })

export function trackDevices(project: MusicProject, channel: number): readonly TrackDevice[] {
  const devices = real.trackDevices(project, channel)
  if (!project.tracks.midi.includes(channel)) return devices
  const { sequence } = project
  const row = (key: string, remove: () => void, back: () => void): TrackDevice[] => {
    const item = extra.get(key)
    if (!item) return []
    return [
      {
        uid: channel + ':' + key,
        entry: item,
        channel,
        bypassed: false,
        ...{ canBypass: false },
        setBypassed() {},
        remove() {
          remove()
          return back
        },
      },
    ]
  }
  const { active, layer } = sequence.generator(channel)
  const state = sequence.generator(channel)
  const written = channelNumbers.some(slot => slot < 5 && sequence.steps(channel, slot).some(s => s.velocity))
  const to = project.audioTo(channel)
  return [
    ...(active && !layer
      ? []
      : written
        ? row(
            'px',
            () => {
              for (let i = 1; i <= 24; i++) sequence.setStep(channel, i, { velocity: 0 })
            },
            () => {},
          )
        : []),
    ...(active
      ? row(
          'generator:' + active,
          () => sequence.setGenerator(channel, { ...state, active: null }),
          () => sequence.setGenerator(channel, state),
        )
      : []),
    ...devices,
    ...(project.receiver.channel === channel
      ? row(
          'wf33',
          () => project.receive('Wf33', 0),
          () => project.receive('Wf33', channel),
        )
      : []),
    ...(project.sampler.routing.channel === channel
      ? row(
          'sampler',
          () => project.sampler.route({ channel: 0 }),
          () => project.sampler.route({ channel }),
        )
      : []),
    ...Object.keys(constellation).flatMap(id => {
      const slot = project.constellation[id]
      const put = (n: number) =>
        project.setConstellation({
          ...project.constellation,
          [id]: { ...(slot ?? fresh(id)), on: !!n, channel: n },
        })
      return slot?.on && slot.channel === channel
        ? row(
            'constellation:' + id,
            () => put(0),
            () => put(channel),
          )
        : []
    }),
    ...(later.stripDevices || to === 'source' || to === 'off' ? [] : onBus(project, to, channel)),
  ]
}

export function addDevice(project: MusicProject, channel: number, key: string): string {
  if (!extra.has(key)) return real.addDevice(project, channel, key)
  const { sequence } = project
  const id = key.slice(key.indexOf(':') + 1)
  if (key === 'px') sequence.setStep(channel, 1, { note: 60, velocity: 100 })
  else if (key === 'wf33') project.receive('Wf33', channel)
  else if (key === 'sampler') project.sampler.route({ channel })
  else if (key.startsWith('generator:')) {
    const { patches } = sequence.generator(channel)
    sequence.setGenerator(channel, {
      active: id,
      patches: { ...patches, [id]: deviceDefaults(generators[id]!) },
    })
  } else if (key.startsWith('constellation:'))
    project.setConstellation({ ...project.constellation, [id]: { ...fresh(id), on: true, channel } })
  else if (key.startsWith('strip:')) {
    // A track that goes nowhere gets the strip with its own number.
    const to = project.audioTo(channel)
    const own = to === 'source' || to === 'off' ? mixerBuses[channel - 1]!.id : to
    if (own !== to) project.routeAudio(channel, own)
    return addStripDevice!(project, own, key)
  } else throw RangeError('Unknown device')
  return channel + ':' + key
}
