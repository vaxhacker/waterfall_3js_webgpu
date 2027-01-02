// Names come from the saved fields and device catalogs. They describe a
// change, never decide whether it counts or how it can be undone.
import { availableEffects } from '@waterfallsim/studio/scene/effect-chains'
import { envelopeLanes, envelopeName } from '@waterfallsim/studio/scene/envelope-lanes'
import { channelIds, deviceKeys, insertOwners, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { mixerBuses, mixerOwners, type Bus } from '@waterfallsim/studio/scene/mixer'
import { deviceControls } from '@waterfallsim/studio/scene/processor-routing'
import { rackOrder } from '@waterfallsim/studio/scene/rack-edit'
import { defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import { auxKey } from '@waterfallsim/studio/scene/tape-design'
import {
  instrumentFor,
  instrumentOn,
  instruments,
  type InstrumentSpec,
} from '@waterfallsim/studio/ui/instrument-catalog'
import { isField, settingLabel } from '@waterfallsim/studio/ui/catalog'
import type { MusicSong } from '@waterfallmusic/sdk/documents'
import { devices } from '@waterfallmusic/sdk/constellation/bank'
import { chainDevice, chainModel } from '@waterfallmusic/sdk/devices/bank'
import { followerDials, freshRack, rowOf, shapeDials, type EnvelopeRack } from '@waterfallmusic/sdk/envelope-rack'
import { generators, type GeneratorStage } from '@waterfallmusic/sdk/generators/bank'
import { midiControls, midiDevices, type MidiControl } from '@waterfallmusic/sdk/midi-effects'
import { openReturns } from '@waterfallmusic/sdk/returns'
import { difference, leaves, type Change, type SongField } from '@waterfallmusic/sdk/song-changes'
import { envelopeTitle } from '@waterfallmusic/sdk/studio-routes'
import { catalog, modulatorTitle } from '@waterfallmusic/sdk/track-devices'

const titles = new Map(catalog().map(entry => [entry.key, entry.title]))
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const words = (s: string) =>
  capital(s.replace(/^audio(?=[A-Z])/, '').replace(/([a-z])([A-Z])/g, '$1 $2'))
/** The title on the desk. A second device of a kind has the same title there. */
function device(key: string) {
  const model = chainModel(key)
  return titles.get(model) ?? words(model.split(':').at(-1)!)
}
const first = <T>(list: readonly T[], other: readonly T[]) => list.find(item => !other.includes(item))
/** What a step did, and on which track. `before` and `after` are there when the
 * file has an address or a list in that place, such as the strip "Falls" for the
 * track Audio 1. Without them History shows the two values of the file. */
export interface StepTitle {
  name: string
  track: string
  before?: string
  after?: string
}
const named = (name: string, track = 'Song'): StepTitle => ({ name, track })
/** What an edit in Envelope Factory was. A preset moves several envelopes at once. */
function envelopeEdit(before: EnvelopeRack, after: EnvelopeRack) {
  const dials: Readonly<Record<string, { label: string }>> = { ...shapeDials, ...followerDials }
  const edits = envelopeLanes.flatMap(lane => {
    const old = rowOf(before, lane)
    const row = rowOf(after, lane)
    return Object.entries(row).flatMap(([key, value]) =>
      value === old[key as keyof typeof old] ? [] : [{ lane, label: dials[key]?.label ?? 'Source' }],
    )
  })
  const [edit] = edits
  if (!edit || edits.some(({ lane }) => lane !== edit.lane)) return envelopeTitle
  return envelopeName(edit.lane) + (edits.length === 1 ? ' · ' + edit.label : '')
}
const between = (name: string, track: string, before: string, after: string): StepTitle => ({
  name,
  track,
  before,
  after,
})
const gained = (thing: string, track: string) => between('Add ' + thing, track, '', thing)
const gone = (thing: string, track: string) => between('Remove ' + thing, track, thing, '')
/** Give the two places when the thing went to another track. */
const shifted = (thing: string, track: string, from = track, to = track) =>
  between('Move ' + thing, track, from === to ? '' : from, from === to ? '' : to)
const switched = (name: string, track: string, on: boolean) =>
  between(name, track, on ? 'Off' : 'On', on ? 'On' : 'Off')
const midi = (n: number) => 'MIDI ' + n
const strips: readonly TrackId[] = ['Master', ...channelIds]
/** The fields behind the power buttons of the effects on a strip. They are bypasses, so 1 is off. */
const powers = new Map<string, { bus: TrackId; effect: string }>()
for (const bus of strips)
  for (const effect of availableEffects(bus)) {
    const [bypass] = deviceControls(effect)
    if (bypass) powers.set(deviceKeys(bus)[bypass], { bus, effect })
  }
/** The effects of each strip by their addresses in the song, first to last as on the desk. */
function racks({ settings, constellation = {}, copies = {} }: MusicSong) {
  // A song leaves out the settings that have their factory value.
  const frame: Settings = Object.assign(Object.create(defaults), settings)
  const hosted: { key: string; strip: TrackId; index: number }[] = []
  for (const [key, { strip, index }] of Object.entries(copies)) hosted.push({ key, strip, index })
  for (const [id, slot] of Object.entries(constellation))
    if (slot?.strip) hosted.push({ key: 'constellation:' + id, strip: slot.strip, index: slot.index ?? 0 })
  hosted.sort((a, b) => a.index - b.index)
  return (bus: TrackId) => {
    const order: string[] = rackOrder(frame, bus).map(effect => 'strip:' + effect)
    for (const { key, strip, index } of hosted) if (strip === bus) order.splice(index, 0, key)
    return settings.avenue?.[bus] ? [...order, 'strip:Avenue'] : order
  }
}
/** Where a strip listens to another one, in the words of its menu. */
const taps = { pre: 'Pre FX', post: 'Post FX', mixer: 'Post Mixer' } as const

/** The clock anchor can move with an edit during playback. Show the knob
 * that moved, including its factory value if Save left that side out. */
export function leadField(change: Change): SongField | undefined {
  let fallback: SongField | undefined
  for (const item of leaves(change)) {
    const [group, key] = item.path
    fallback ??= item
    if (group === 'settings' && key === 'lfoClock') continue
    if (group === 'settings' && key && isField(key) && item.path.length === 2)
      return { path: item.path, before: item.before ?? defaults[key], after: item.after ?? defaults[key] }
    return item
  }
  return fallback
}

function movement(a: readonly string[], b: readonly string[], title: (key: string) => string, track: string) {
  const added = first(b, a),
    removed = first(a, b)
  if (added) return gained(title(added), track)
  if (removed) return gone(title(removed), track)
  // The device that was dragged went the farthest. Those it passed moved by one place.
  const distance = (key: string) => Math.abs(b.indexOf(key) - a.indexOf(key))
  const far = Math.max(0, ...b.map(distance))
  const moved = far && b.find(key => distance(key) === far)
  return moved ? shifted(title(moved), track) : undefined
}

export function songTitle(
  previous: MusicSong,
  song: MusicSong,
  change: Change | undefined,
  opened: boolean,
  print: number,
  owner?: (bus: TrackId) => TrackId | number | undefined,
): StepTitle {
  if (opened) return between('Open song', 'Song', '', '')
  const part = (n: number) => {
    const name = song.mixer?.midiNames[n - 1] || previous.mixer?.midiNames[n - 1]
    return name ? midi(n) + ' · ' + name : midi(n)
  }
  const strip = (bus: string) => {
    if (bus === 'Master') return 'Main'
    if (bus === 'TapeA' || bus === 'TapeB') return 'Return ' + bus.slice(-1)
    for (const [id, lane] of Object.entries(song.returns ?? previous.returns ?? {}))
      if (lane && 'strip' in lane && lane.strip === bus) return 'Return ' + id
    const i = mixerBuses.findIndex(b => b.id === bus)
    if (i < 0) return 'Main'
    const name = song.mixer?.names[i] || previous.mixer?.names[i]
    return 'Audio ' + (i + 1) + (name ? ' · ' + name : '')
  }
  // The words of the Audio To menus.
  const output = (to: string | undefined) =>
    to === 'off' ? 'No Output' : to === 'sends' ? 'Sends Only' : !to || to === 'main' ? 'Main' : strip(to)
  // The musician can see a dedicated strip only on the instrument's track.
  const effectTrack = (bus: TrackId) => {
    const place = owner?.(bus)
    return typeof place === 'number' ? part(place) : strip(bus)
  }
  if (!change) return named('Audio print', 'Track ' + (print + 1))
  const a = previous.trackLayout,
    b = song.trackLayout
  const removed = first(a.midi, b.midi),
    added = first(b.midi, a.midi)
  if (removed) return gone(part(removed), part(removed))
  if (added) return gained(part(added), part(added))
  const before = openReturns(previous.returns ?? {}),
    after = openReturns(song.returns ?? {})
  const letter = first(before, after) ?? first(after, before)
  if (letter) return (before.includes(letter) ? gone : gained)('Return ' + letter, 'Return ' + letter)
  const lost = first(a.audio, b.audio),
    extra = first(b.audio, a.audio)
  if (lost) return gone(strip(lost), strip(lost))

  // Adding an instrument can also add an audio destination, or set a program.
  for (const n of b.midi) {
    const i = n - 1,
      left = previous.chains[i]!,
      right = song.chains[i]!
    if (left !== right) {
      const moved = movement(left.order, right.order, id => device('chain:' + id), part(n))
      if (moved) return moved
      const power = first(left.bypassed, right.bypassed) ?? first(right.bypassed, left.bypassed)
      if (power)
        return switched(device('chain:' + power) + ' · Power', part(n), !right.bypassed.includes(power))
      const layer =
        first(left.layered ?? [], right.layered ?? []) ?? first(right.layered ?? [], left.layered ?? [])
      if (layer)
        return switched(
          device('chain:' + layer) + ' · Layer input',
          part(n),
          !!right.layered?.includes(layer),
        )
    }
    const old = previous.tracks[i]!.generator
    const next = song.tracks[i]!.generator
    if (old?.stages || next?.stages) {
      const list = (state: typeof old): GeneratorStage[] =>
        state?.stages ?? [{ id: state?.active ?? 'px', after: 0 }]
      const key = ({ id }: { id: string }) => (id === 'px' ? id : 'generator:' + id)
      const before = list(old),
        after = list(next)
      const moved = movement(before.map(key), after.map(key), device, part(n))
      if (moved) return moved
      for (const [index, stage] of after.entries()) {
        const prior = before[index]!
        if (prior.after !== stage.after) return shifted(device(key(stage)), part(n))
        if (!!prior.bypass !== !!stage.bypass)
          return switched(device(key(stage)) + ' · Power', part(n), !stage.bypass)
        if (!!prior.layer !== !!stage.layer)
          return switched(device(key(stage)) + ' · Layer input', part(n), !!stage.layer)
      }
    } else if (old?.active !== next?.active) {
      const id = next?.active || old?.active
      if (id) return (next?.active ? gained : gone)(device('generator:' + id), part(n))
    }
  }
  for (const { id: bus } of mixerBuses) {
    const from = previous.inputs[bus]
    const to = song.inputs[bus]
    if (from === to) continue
    const app = instrumentOn(bus)
    const name = app ? instruments[app].title : bus === 'Wf33' ? 'WF-33' : bus
    if (from && to) return shifted(name, part(to), part(from), part(to))
    return (to ? gained : gone)(name, part((to || from)!))
  }
  const app =
    first(previous.bypassedApps, song.bypassedApps) ?? first(song.bypassedApps, previous.bypassedApps)
  if (app) return switched(modulatorTitle(app) + ' · Power', 'Song', !song.bypassedApps.includes(app))
  if (previous.devices !== song.devices) {
    const left = previous.devices?.placed ?? [],
      right = song.devices?.placed ?? []
    const row = right.find((d, i) => d.key !== left[i]?.key || d.track !== left[i]?.track)
    const taken = left.find(d => !right.some(other => other.key === d.key))
    if (taken) return gone(device(taken.key), part(taken.track))
    if (row) {
      const old = left.find(d => d.key === row.key)
      if (!old) return gained(device(row.key), part(row.track))
      return shifted(device(row.key), part(row.track), part(old.track), part(row.track))
    }
  }
  for (const [id, slot] of Object.entries(song.constellation ?? {})) {
    const from = previous.constellation?.[id]?.strip,
      to = slot?.strip
    if (from && to && from !== to)
      return shifted(device('constellation:' + id), effectTrack(to), effectTrack(from), effectTrack(to))
  }
  // Compare the whole strip. An effect that comes, goes or moves also gives its neighbours new places.
  const inserts = ({ copies, constellation, settings }: MusicSong) => [
    copies,
    constellation,
    settings.effectChains,
    settings.avenue,
  ]
  if (difference(inserts(previous), inserts(song))) {
    const title = (key: string) => {
      const copy = song.copies?.[key] ?? previous.copies?.[key]
      if (!copy) return device(key)
      return device('module' in copy ? 'constellation:' + copy.module : 'strip:' + copy.effect)
    }
    const old = racks(previous),
      next = racks(song)
    for (const bus of strips) {
      const moved = movement(bus === extra ? [] : old(bus), next(bus), title, effectTrack(bus))
      if (moved) return moved
    }
  }
  if (extra) return gained(strip(extra), strip(extra))
  for (let i = 0; i < 16; i++) {
    const old = previous.mixer?.midiNames[i] ?? '',
      next = song.mixer?.midiNames[i] ?? ''
    if (old !== next) return between('Rename ' + midi(i + 1), part(i + 1), old, next)
  }
  for (const [i, { id }] of mixerBuses.entries()) {
    const old = previous.mixer?.names[i] ?? '',
      next = song.mixer?.names[i] ?? ''
    if (old !== next) return between('Rename ' + strip(id).split(' · ')[0], strip(id), old, next)
  }

  const lead = leadField(change)
  if (!lead) return named('Move device')
  // A second effect on a strip has the fields of the first one. Read them at the address of that one.
  const copy = lead.path[0] === 'copies' ? song.copies?.[lead.path[1]!] : undefined
  const path = !copy
    ? lead.path
    : 'module' in copy
      ? ['constellation', copy.module, ...lead.path.slice(2)]
      : ['settings', ...lead.path.slice(3)]
  const [group, key = '', field = '', model = ''] = path
  const end = path.at(-1)!
  const n = Number(key) + 1
  if (group === 'envelopes')
    return named(envelopeEdit(previous.envelopes ?? freshRack, song.envelopes ?? freshRack))
  if (group === 'px19') {
    const before = previous.px19?.mappings ?? []
    const after = song.px19?.mappings ?? []
    const label = (target: string) => (isField(target) ? settingLabel(target) : words(target))
    const added = first(
      after.map(mapping => mapping.key),
      before.map(mapping => mapping.key),
    )
    const removed = first(
      before.map(mapping => mapping.key),
      after.map(mapping => mapping.key),
    )
    if (added && removed) return between('PX19 · Destination', 'Song', label(removed), label(added))
    if (added) return gained('PX19 mapping · ' + label(added), 'Song')
    if (removed) return gone('PX19 mapping · ' + label(removed), 'Song')
    if (key === 'on' || key === '') return switched('PX19 · Power', 'Song', song.px19?.on ?? true)
    const mapping = after[Number(field)]
    const title = mapping ? 'PX19 · ' + label(mapping.key) : 'PX19'
    if (model === 'values') return named(title + ' · Step ' + (Number(path[4]) + 1))
    if (model === 'muted') return switched(title + ' · Mute', 'Song', !!mapping?.muted)
    return named(model ? title + ' · ' + words(model) : title)
  }
  if (group === 'tracks') {
    if (field === 'steps') return named('Step ' + (Number(model) + 1) + ' · ' + words(end), part(n))
    if (field === 'bank') return named('Pattern · ' + (end === 'playing' ? 'Launch' : words(end)), part(n))
    if (field === 'pattern') return named('PX19Lite · Lanes', part(n))
    if (field === 'generator') {
      const id = model === 'patches' ? path[4] : song.tracks[n - 1]!.generator?.active
      const spec = id && generators[id]
      if (spec)
        return named(spec.title + ' · ' + (spec.dials.find(d => d.key === end)?.label ?? words(end)), part(n))
    }
    return named(words(end), part(n))
  }
  if (group === 'chains') {
    const basic = Object.values(midiDevices).find(d => d.fields.some(k => k === end))
    const spec = chainDevice(model)
    const label = spec?.dials.find(d => d.key === end)?.label ?? midiControls[end as MidiControl]?.label
    return named((basic?.name ?? spec?.title ?? 'Device') + ' · ' + (label ?? words(end)), part(n))
  }
  if (group === 'channels') return named(words(field), part(n))
  if (group === 'audioTo')
    return between('Audio To', part(n), output(previous.audioTo[n - 1]), output(song.audioTo[n - 1]))
  if (group === 'routing') {
    if (field === 'take') return named('Piano Roll', part(n))
    const old = previous.routing[n - 1]!,
      next = song.routing[n - 1]!
    if (field === 'to') {
      const receiver = (to?: number) => (to ? part(to) : 'No Output')
      return between('MIDI To', part(n), receiver(old.to), receiver(next.to))
    }
    const sender = ({ feed }: typeof old) => {
      if (!feed) return 'No Input'
      const channel = feed.stage === 'channel' || feed.stage === 'channel-pre'
      const pre = feed.stage === 'pre' || feed.stage === 'channel-pre'
      const source = channel ? part(feed.source) : 'PX ' + String(feed.source).padStart(2, '0')
      return source + (pre ? ' · Pre FX' : ' · Post FX')
    }
    return between('MIDI From', part(n), sender(old), sender(next))
  }
  if (group === 'submix') {
    const bus = (key || Object.keys(song.submix ?? previous.submix ?? {})[0]!) as Bus
    return between('Audio To', strip(bus), output(previous.submix?.[bus]), output(song.submix?.[bus]))
  }
  if (group === 'stripFeeds') {
    const bus = (key || Object.keys(song.stripFeeds ?? previous.stripFeeds ?? {})[0]!) as Bus
    const source = ({ stripFeeds }: MusicSong) => {
      const feed = stripFeeds?.[bus]
      return feed ? strip(feed.bus) + ' · ' + taps[feed.stage] : 'No Input'
    }
    return between('Audio From', strip(bus), source(previous), source(song))
  }
  if (group === 'returns' || group === 'sendModes') {
    const id = key || Object.keys(song[group] ?? previous[group] ?? {})[0]!
    const name =
      field === 'name'
        ? 'Name'
        : field === 'to'
          ? 'Output'
          : field === 'mode' || group === 'sendModes'
            ? 'Send mode'
            : 'Send'
    const track = 'Return ' + id.slice(-1)
    const shown = ({ before, after }: SongField, text: (value?: string) => string) =>
      between(name, track, text(before as string | undefined), text(after as string | undefined))
    if (name === 'Output') return shown(lead, output)
    if (name === 'Send mode') return shown(lead, mode => (typeof mode === 'string' ? capital(mode) : ''))
    return named(name, track)
  }
  if (group === 'constellation') {
    const id = key || Object.keys(song.constellation ?? previous.constellation ?? {})[0]!
    const slot = copy && 'module' in copy ? copy : (song.constellation?.[id] ?? previous.constellation?.[id])
    const track = song.devices?.placed.find(d => d.key === 'constellation:' + id)?.track ?? slot?.channel
    const label = devices[id]?.dials.find(d => d.key === end)?.label
    return named(
      device('constellation:' + id) +
        ' · ' +
        (end === 'on' ? 'Power' : end === 'level' && slot?.strip ? 'Mix' : (label ?? words(end))),
      slot?.strip ? effectTrack(slot.strip) : track ? part(track) : 'Main',
    )
  }
  if (group === 'settings') {
    const label = isField(key) ? settingLabel(key) : words(key)
    for (const lane of ['TapeA', 'TapeB'] as const)
      for (const control of ['Mute', 'Solo', 'Pan', 'Level'] as const)
        if (key === auxKey(lane, control)) return named(control, strip(lane))
    const insert = insertOwners.get(key)
    const power = powers.get(key)
    if (power)
      return switched(
        device('strip:' + power.effect) + ' · Power',
        effectTrack(power.bus),
        Number(lead.after) < 0.5,
      )
    if (insert)
      return named(
        device('strip:' + insert.device) + ' · ' + label.split(' · ').at(-1)!,
        effectTrack(insert.id),
      )
    // The equalizer of a strip has some of its fields among those of the mixer, so the mixer comes last.
    const bus = mixerOwners.get(key)
    if (bus) return named(label.split(' · ').at(-1)!, strip(bus))
    if (key === 'effectChains' || key === 'avenue' || key === 'vintageFX') {
      const id = field || Object.keys(lead.after ?? lead.before ?? {})[0]!
      const track = effectTrack(id as TrackId)
      if (key === 'effectChains') return shifted('effect', track)
      const name = device(key === 'avenue' ? 'strip:Avenue' : 'strip:EQ+')
      if (end === (key === 'avenue' ? 'power' : 'on')) return switched(name + ' · Power', track, !!lead.after)
      return named(name + ' · ' + words(end), track)
    }
    const app = isField(key) && instrumentFor(key)
    if (app) {
      const spec: InstrumentSpec = instruments[app]
      const track = spec.bus && song.inputs[spec.bus]
      const control = label.startsWith(spec.title) ? label.slice(spec.title.length).trim() : label
      return named(spec.title + (control ? ' · ' + capital(control) : ''), track ? part(track) : 'Song')
    }
    return named(label, 'Main')
  }
  if (group === 'concertA') return named('Concert A')
  if (group === 'bars') return named('Song bars')
  if (group === 'beatUnit' || group === 'length') return named('Time signature')
  if (group === 'pingPong') return named('Ping-Pong loop')
  return named(group === 'key' ? 'Piano Roll · Key' : words(group!))
}
