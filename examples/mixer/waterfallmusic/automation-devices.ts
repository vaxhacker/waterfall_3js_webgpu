import { command, type AppCommand, type Arguments } from '@waterfallsim/sdk/automation'
import { avenueControl, avenueDials, avenueEdit, type AvenuePatch } from '@waterfallsim/studio/scene/avenue'
import { deviceKeys, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { controls, type Parameter } from '@waterfallsim/studio/scene/settings'
import { vintageUnits } from '@waterfallsim/studio/scene/vintage-design'
import { channel, flag, integer, pageOf, paging, read, text } from '@waterfallmusic/sdk/automation-input'
import {
  addable,
  addTo,
  canBypass,
  canRemove,
  devicesOn,
  laneOf,
  parseKey,
  stripPlaces,
} from '@waterfallmusic/sdk/chain-place'
import { devices as constellation } from '@waterfallmusic/sdk/constellation/bank'
import { deviceBank } from '@waterfallmusic/sdk/devices/bank'
import type { Dial, Patch } from '@waterfallmusic/sdk/devices/types'
import { normalizeWave } from '@waterfallmusic/sdk/devices/one-model'
import { sampleBounds, waveEdit } from '@waterfallmusic/sdk/devices/sample-edits'
import { midiControls, phraseSources, type MidiControl } from '@waterfallmusic/sdk/midi-effects'
import { programSource, takeOff } from '@waterfallmusic/sdk/programs'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { TrackDevice } from '@waterfallmusic/sdk/track-devices'

const strip = {
  ...text,
  description: 'Strip ID from strip_devices, a return letter from get_mixer or Master for Main.',
}
const address = {
  channel,
  strip,
  uid: {
    ...text,
    description: 'Installed uid from devices or strip_devices. Give exactly one of channel or strip.',
  },
}
const matches = (search: unknown, ...fields: string[]) =>
  fields
    .join(' ')
    .toLowerCase()
    .includes(String(search ?? '').toLowerCase())

// Expose the values that belong to this instance. The preset reader already
// excludes the transport, routing and other owners' parameters. Never return
// the raw patch, which can also contain large structures or private text.
type Control = Pick<Dial, 'key' | 'value' | 'label' | 'unit' | 'min' | 'max' | 'step' | 'reserved'> & {
  choices?: readonly string[]
  stops?: readonly number[]
  studioKey?: string
}

function parameters(project: MusicProject, device: TrackDevice): Control[] {
  const patch = device.settings?.read()
  // DRUMWELT's pad editor, the score and generator commands own their
  // dependent fields, including trim bounds, source timing and note cells.
  if (!patch || device.entry.key === 'chain:legowelt') return []
  const { bank, id } = parseKey(device.entry.key)
  if (bank === 'strip' && id === 'Avenue') {
    const now = patch as AvenuePatch
    return Object.keys(now).map(key => {
      const { label, min, max, step, unit, choices } = avenueDials[key]!
      return {
        key,
        label,
        min,
        max,
        step,
        unit,
        ...(choices && { choices }),
        value: now[avenueControl(now, key)]!,
      }
    })
  }
  if (bank === 'strip' && id === 'EQ+') {
    const unit = vintageUnits.find(unit => unit.id === patch.model)
    return (unit?.dials ?? []).map(({ key, label, min, max, step, unit, titles, stops }) => ({
      key,
      label,
      min,
      max,
      step,
      unit,
      ...(stops && { stops }),
      ...(titles && { choices: titles }),
      value: Number(patch[key]),
    }))
  }
  if (bank === 'strip' || bank === 'studio' || bank === 'wf33') {
    // A strip program uses the names on Master. Its actual address and
    // range depend on the destination, and some returns have no mix knob.
    const keys: Partial<Record<string, Parameter>> | undefined =
      bank === 'strip' ? deviceKeys(device.bus!) : undefined
    return Object.entries(patch).flatMap(([key, value]) => {
      const studioKey = keys ? keys[key] : (key as Parameter)
      if (typeof value !== 'number' || !studioKey || !Object.hasOwn(controls, studioKey)) return []
      const [label, min, max, step, unit] = controls[studioKey]
      return [{ key, label, min, max, step, unit, value, studioKey }]
    })
  }
  const spec =
    bank === 'chain' ? deviceBank.get(id) : bank === 'constellation' ? constellation[id] : undefined
  if (spec) {
    const result: Control[] = []
    if (bank === 'chain' && phraseSources.includes(id)) {
      const layered = project.sequence.chain(device.channel).layered?.includes(device.chainId!)
      result.push({
        key: 'layered',
        label: 'Layer incoming notes',
        min: 0,
        max: 1,
        step: 1,
        value: Number(!!layered),
      })
    }
    const wave = device.entry.key === 'chain:onewave' ? normalizeWave(patch as Patch) : undefined
    for (const d of spec.dials) {
      const { key, label, unit, min, max, step, choices } = d
      if (wave && key === 'bendRange') continue
      const value = wave ? (key === 'loopStart' && wave.linkStart ? 0 : wave[key]) : patch[key]
      if (typeof value !== 'number' || d.hidden || ('actionOnly' in d && d.actionOnly)) continue
      const reserved = 'reserved' in d && d.reserved
      result.push({
        key,
        value,
        label,
        ...(wave ? sampleBounds(wave, key, d) : { min, max }),
        step,
        ...(unit && { unit }),
        ...(reserved && { reserved }),
        ...(choices && { choices }),
      })
    }
    return result
  }
  if (bank !== 'chain' && bank !== 'midi-effects') return []
  return Object.entries(patch).flatMap(([key, value]) => {
    if (typeof value !== 'number' || !Object.hasOwn(midiControls, key)) return []
    const { label, min, max, unit } = midiControls[key as MidiControl]
    return [
      {
        key,
        value,
        label,
        min: key === 'highNote' ? Number(patch.lowNote) : min,
        max: key === 'lowNote' ? Number(patch.highNote) : max,
        unit,
        step: 1,
      },
    ]
  })
}

function change(project: MusicProject, device: TrackDevice, key: string, value: number) {
  const dial = parameters(project, device).find(d => d.key === key)
  if (!dial) throw Error('Unknown device parameter. Use get_device.')
  const ticks = (value - dial.min) / dial.step
  if (
    value < dial.min ||
    value > dial.max ||
    dial.reserved?.includes(value) ||
    (dial.stops
      ? !dial.stops.includes(value)
      : value !== dial.max && Math.abs(ticks - Math.round(ticks)) > 1e-7)
  )
    throw Error('Invalid value for ' + key + '. Check get_device for its range and choices.')
  const settings = device.settings!
  const { bank, id } = parseKey(device.entry.key)
  if (bank === 'chain' && key === 'layered' && phraseSources.includes(id)) {
    project.sequence.editChain(device.channel, { layer: device.chainId!, on: !!value })
  } else if (device.entry.key === 'chain:onewave') {
    if (value !== dial.value) settings.write(waveEdit(normalizeWave(settings.read() as Patch), key, value))
  } else if (device.entry.key === 'strip:Avenue') {
    const patch = settings.read() as AvenuePatch
    const side = key.slice(1)
    const link =
      side === 'fader'
        ? 'outLink'
        : ['trim', 'tape'].includes(side)
          ? 'InputLink'
          : ['lowPass', 'highPass', 'presence', 'lift'].includes(side)
            ? 'FilterLink'
            : /\d$/.test(side)
              ? 'ToneLink'
              : 'LimiterLink'
    settings.write(avenueEdit(patch, key, value, side !== 'pole' && !!patch[link]))
  } else settings.write({ [key]: value })
  return { uid: device.uid, key, value: parameters(project, device).find(d => d.key === key)?.value }
}

// A channel can hold rolls from several lanes. Give callers the exact
// track argument for get_roll and splice_roll without parsing a device UID.
export function rollAddress(device: TrackDevice) {
  return device.entry.key === 'roll' ? { track: laneOf(device) } : {}
}

function summary(device: TrackDevice) {
  const { uid, entry, bus, bypassed, index, shared } = device
  return {
    uid,
    key: entry.key,
    title: entry.title,
    kind: entry.kind,
    ...rollAddress(device),
    bypassed,
    ...(bus && { strip: bus }),
    ...(shared && { shared }),
    ...(index !== undefined && { index }),
  }
}

export function devicesCommands(project: MusicProject): AppCommand[] {
  const stripId = (id: unknown) => {
    const letter = project.returns.find(letter => letter === id)
    if (letter) return project.returnChannel(letter)
    if (!project.hasStrip(id as TrackId)) throw Error('Unknown strip. Use strip_devices for IDs.')
    return id as TrackId
  }
  const find = ({ channel, strip, uid }: Arguments) => {
    if ((channel === undefined) === (strip === undefined))
      throw Error('Give exactly one of channel or strip.')
    const chain = devicesOn(project, channel === undefined ? stripId(strip) : Number(channel))
    const item = chain.find(device => device.uid === uid)
    if (!item) throw Error('Unknown device here. Use devices or strip_devices for a current uid.')
    return item
  }
  const presets = (args: Arguments) => {
    const source = programSource(find(args))
    if (!source) throw Error('This device has no presets.')
    return source
  }
  return [
    command(
      'strip_devices',
      'Inspect audio inserts',
      'List audio strips, returns and Main. Give a strip ID to read its effects in order and search what it can add, 24 at a time.',
      { strip, ...paging },
      [],
      ({ strip, search, offset }) => {
        if (strip === undefined) return { strips: stripPlaces(project) }
        const place = stripId(strip)
        const available = addable(place, project)
          .filter(({ key, title, tags }) => matches(search, key, title, ...tags))
          .map(({ key, title, scope }) => ({ key, title, scope }))
        return {
          strip,
          devices: devicesOn(project, place).map(summary),
          available: pageOf(available, offset),
        }
      },
      { ...read, untrusted: true },
    ),
    command(
      'add_strip_device',
      'Add an audio insert',
      'Add an available effect from strip_devices. Use the returned uid to edit this copy independently.',
      { strip, key: text },
      ['strip', 'key'],
      ({ strip, key }) => {
        const place = stripId(strip)
        if (!addable(place, project).some(entry => entry.key === key))
          throw Error('Choose an available effect from strip_devices.')
        return { strip, uid: addTo(project, place, String(key)) }
      },
    ),
    command(
      'bypass_strip_device',
      'Switch an audio insert',
      'Set bypass for an effect on an audio strip, return or Main. All tracks feeding it hear this change.',
      { strip, uid: text, bypassed: flag },
      ['strip', 'uid', 'bypassed'],
      args => {
        const item = find(args)
        if (!canBypass(item)) throw Error('This device has no bypass.')
        item.setBypassed(Boolean(args.bypassed))
        return summary(find(args))
      },
    ),
    command(
      'get_device',
      'Inspect one device',
      'Read a MIDI device or audio insert. Search numeric parameters 24 at a time. Positions start at zero within the movable group. Use get_note_pattern, get_roll, get_generator and drum_pad for their own settings.',
      { ...address, ...paging },
      ['uid'],
      args => {
        const item = find(args)
        const list = parameters(project, item).filter(d => matches(args.search, d.key, d.label))
        const moves: number[] = []
        if (item.moveTo && item.canMoveTo) {
          const chain = devicesOn(project, item.channel || item.bus!)
          for (const { bus, moveGroup, index } of chain)
            if (
              index !== undefined &&
              bus === item.bus &&
              moveGroup === item.moveGroup &&
              item.canMoveTo(index)
            )
              moves.push(index)
        }
        return {
          ...summary(item),
          canBypass: canBypass(item),
          canRemove: canRemove(item),
          moves,
          hasPresets: !!item.settings,
          parameters: pageOf(list, args.offset),
        }
      },
      read,
    ),
    command(
      'set_device_parameter',
      'Set one device parameter',
      'Use a key and step from get_device. For stepped circuits use an actual number from stops. A shared insert affects every track using it.',
      { ...address, key: text, value: { type: 'number' } },
      ['uid', 'key', 'value'],
      args => change(project, find(args), String(args.key), Number(args.value)),
    ),
    command(
      'device_presets',
      'Find device presets',
      'Read the selected preset and search factory and user programs by name or tag, 24 at a time.',
      { ...address, ...paging },
      ['uid'],
      args => {
        const source = presets(args)
        const list = source.list().filter(p => matches(args.search, p.name, ...(p.tags ?? [])))
        return { current: source.current(), ...pageOf(list, args.offset) }
      },
      { ...read, untrusted: true },
    ),
    command(
      'load_device_preset',
      'Load a device preset',
      'Apply one preset ID from device_presets to this device. Leaves the preset library unchanged.',
      { ...address, preset: text },
      ['uid', 'preset'],
      args => {
        const source = presets(args)
        source.load(String(args.preset))
        return source.current()
      },
      { untrusted: true },
    ),
    command(
      'move_device',
      'Move a device',
      'Move within a MIDI chain or an audio strip. Pick a zero-based index from moves in get_device.',
      { ...address, index: integer(0, 10000) },
      ['uid', 'index'],
      args => {
        const item = find(args)
        const to = Number(args.index)
        if (!item.moveTo || !item.canMoveTo?.(to)) throw Error('Choose an available move from get_device.')
        item.moveTo(to)
        return summary(find(args))
      },
    ),
    command(
      'remove_device',
      'Remove a device',
      'Take a device off a MIDI channel or strip. Removing a shared insert affects every track feeding it. Undo restores it.',
      address,
      ['uid'],
      args => {
        const item = find(args)
        if (!canRemove(item)) throw Error('This device cannot be removed.')
        takeOff(item)
        return { removed: item.uid }
      },
    ),
  ]
}
