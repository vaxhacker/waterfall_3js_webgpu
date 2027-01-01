import { command, type AppCommand } from '@waterfallsim/sdk/automation'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { flag, integer, pageOf, paging, pick, read, text, track } from '@waterfallmusic/sdk/automation-input'
import { generatorIds, generators, type GeneratorState } from '@waterfallmusic/sdk/generators/bank'
import type { DeviceDial, DevicePatch } from '@waterfallmusic/sdk/constellation/parameters'
import {
  destinations,
  devices,
  feedbackTargets,
  fresh,
  inputChannel,
  sources,
} from '@waterfallmusic/sdk/constellation/bank'

const generator = { track, id: pick(generatorIds) }
const edits = {
  type: 'array',
  minItems: 1,
  maxItems: 64,
  items: {
    type: 'object',
    additionalProperties: false,
    required: ['key', 'value'],
    properties: { key: text, value: { type: 'number' } },
  },
}
const matches = (query: unknown, key: string, name: string) =>
  (key + ' ' + name).toLowerCase().includes(String(query ?? '').toLowerCase())

// A generator can be the only source (implicit position) or one of several
// stages. Changing its patch must preserve all sibling stages and saved takes.
function stageFor(state: GeneratorState, id: string) {
  const stage = state.stages?.find(s => s.id === id)
  if (!stage && state.active !== id) throw Error('Choose a generator on this track from get_generators.')
  return stage
}

function describe(track: number, state: GeneratorState, id: string) {
  const stage = stageFor(state, id)
  return {
    track,
    id,
    title: generators[id]!.title,
    layer: !!(stage?.layer ?? state.layer),
    bypassed: !!stage?.bypass,
    after: stage?.after ?? 0,
  }
}

function generatorControls(id: string) {
  const spec = generators[id]!
  return spec.dials.filter(d => !d.actionOnly && !spec.holds?.includes(d.key))
}

function modulatorControls(id: string) {
  const spec = devices[id]!
  // MIDI trigger ownership belongs to the track, not the modulation patch.
  if (spec.kind !== 'modulator') return []
  return spec.dials.filter(d => !d.actionOnly && d.key !== 'noteSource' && d.key !== 'manual')
}

function fields(dials: DeviceDial[], patch: DevicePatch, search: unknown, offset: unknown) {
  const page = pageOf(
    dials.filter(d => matches(search, d.key, d.label)),
    offset,
  )
  return {
    ...page,
    items: page.items.map(({ key, label, min, max, step, unit, value, choices }) => ({
      key,
      label,
      min,
      max,
      step,
      unit: unit ?? '',
      default: value,
      value: patch[key],
      ...(choices && { choices }),
    })),
  }
}

function applyEdits(dials: DeviceDial[], patch: DevicePatch, edits: unknown) {
  const keys = new Set(dials.map(d => d.key))
  for (const { key, value } of edits as { key: string; value: number }[]) {
    if (!keys.delete(key)) throw Error('Choose distinct keys from the listed controls.')
    patch[key] = value
  }
}

export function generatorsCommands(project: MusicProject): AppCommand[] {
  const { sequence } = project
  function slotFor(id: string) {
    if (!Object.hasOwn(project.constellation, id)) throw Error('Choose a slot from get_constellation.')
    return project.constellation[id]!
  }
  const rackRow = (id: string) => {
    const slot = slotFor(id)
    const spec = devices[id]!
    return {
      id,
      title: spec.title,
      kind: spec.kind,
      on: slot.on,
      level: slot.level,
      ...(slot.strip
        ? { strip: slot.strip }
        : { channel: inputChannel(id, slot) || project.placements.channel(id) }),
      ...(spec.sense && { source: slot.source }),
      ...(spec.modulate && { outputs: slot.destinations }),
    }
  }
  function sender(id: string) {
    const slot = slotFor(id)
    if (!devices[id]!.modulate) throw Error('Choose a device with outputs from get_constellation.')
    return slot
  }

  // Match the socket menus. Existing connections keep their places even if
  // the receiving control is hidden by a mode change, until explicitly cleared.
  function available(id: string) {
    const rack = project.constellation
    const blocked = feedbackTargets(rack, id)
    const taken = new Set(
      Object.entries(rack).flatMap(([other, slot]) => (other !== id ? (slot?.destinations ?? []) : [])),
    )
    const receivers = new Map<string, Record<string, number>>()
    return (key: string) => {
      const target = destinations.get(key)
      if (!target || taken.has(key) || blocked.has(target.id)) return false
      const receiver = devices[target.id]!
      if (!receiver.active) return true
      let patch = receivers.get(target.id)
      if (!patch) {
        patch = rack[target.id]?.patch ?? fresh(target.id).patch
        receivers.set(target.id, patch)
      }
      return receiver.active(target.dial.key, patch)
    }
  }

  return [
    command(
      'get_generators',
      'List track generators',
      'Find installed generators by name or track. Use track and id for get_generator. The after field counts preceding MIDI processors. Install a generator with add_device using its key from find_devices.',
      { track, ...paging },
      [],
      ({ track, search, offset }) => {
        const rows = project.tracks.midi.flatMap(n => {
          if (track !== undefined && track !== n) return []
          const state = sequence.generator(n)
          const ids = state.stages?.map(s => s.id) ?? (state.active ? [state.active] : [])
          return ids
            .filter(id => id !== 'px' && matches(search, 'generator:' + id, generators[id]!.title))
            .map(id => ({
              ...describe(n, state, id),
              channel: sequence.primary(n),
              printed: sequence.printedSources(n).includes(id),
            }))
        })
        return pageOf(rows, offset)
      },
      read,
    ),
    command(
      'get_generator',
      'Inspect a generator patch',
      'Read authored controls, including pattern cells and stored takes. Search by key or label, 24 per page. Choices begin at min. Live hold buttons are excluded.',
      { ...generator, ...paging },
      ['track', 'id'],
      ({ track, id, search, offset }) => {
        const n = Number(track),
          model = String(id)
        const state = sequence.generator(n)
        const row = describe(n, state, model)
        return { ...row, ...fields(generatorControls(model), state.patches[model]!, search, offset) }
      },
      read,
    ),
    command(
      'set_generator',
      'Edit a generator patch',
      'Change up to 64 distinct controls from get_generator in one edit. Set layer to keep incoming notes alongside the phrase. Bypass and chain order stay unchanged.',
      { ...generator, layer: flag, edits },
      ['track', 'id'],
      ({ track, id, layer, edits = [] }) => {
        const n = Number(track),
          model = String(id)
        const state = sequence.generator(n)
        const stage = stageFor(state, model)
        const changes = edits as { key: string; value: number }[]
        if (layer === undefined && !changes.length) throw Error('Give layer or edits.')
        applyEdits(generatorControls(model), state.patches[model]!, changes)
        if (layer !== undefined) {
          if (stage) stage.layer = Boolean(layer)
          else state.layer = Boolean(layer)
        }
        // setGenerator checks every value on this detached snapshot before publishing.
        sequence.setGenerator(n, state)
        return { ...describe(n, state, model), edits: changes }
      },
    ),
    command(
      'get_constellation',
      'Inspect Constellation routing',
      'List song slots with channel or strip, level, sensing input and outputs. An empty output is unassigned. Give a slot id to inspect it and search its modulator controls.',
      { id: text, ...paging },
      [],
      ({ id, search, offset }) => {
        if (id === undefined)
          return pageOf(
            Object.keys(project.constellation)
              .filter(id => matches(search, 'constellation:' + id, devices[id]!.title))
              .map(rackRow),
            offset,
          )
        const model = String(id)
        const row = rackRow(model)
        return {
          ...row,
          parameters: fields(modulatorControls(model), project.constellation[model]!.patch, search, offset),
        }
      },
      read,
    ),
    command(
      'set_constellation',
      'Edit a Constellation slot',
      'Set instrument level, effect mix or modulation depth in percent. Modulators also accept up to 64 distinct parameter edits from get_constellation. Wiring stays in place.',
      { id: text, level: integer(0, 100), edits },
      ['id'],
      ({ id, level, edits }) => {
        const model = String(id)
        const slot = slotFor(model)
        if (level === undefined && edits === undefined) throw Error('Give level or edits.')
        const patch = { ...slot.patch }
        if (edits) applyEdits(modulatorControls(model), patch, edits)
        project.setConstellation({
          ...project.constellation,
          [model]: { ...slot, patch, level: Number(level ?? slot.level) },
        })
        return rackRow(model)
      },
    ),
    command(
      'find_constellation_targets',
      'Find Constellation destinations',
      'Choose a sender id from get_constellation. Search available destinations by key or name, 24 per page. Off receivers can be wired in advance.',
      { id: text, ...paging },
      ['id'],
      ({ id, search, offset }) => {
        const model = String(id)
        sender(model)
        const canAssign = available(model)
        return pageOf(
          Array.from(destinations)
            .filter(([key, target]) => matches(search, key, target.name) && canAssign(key))
            .map(([key, { name, id }]) => ({ key, name, on: !!project.constellation[id]?.on })),
          offset,
        )
      },
      read,
    ),
    command(
      'route_constellation',
      'Wire Constellation outputs',
      'Set a sensing device’s input strip or connect a numbered output to a key from find_constellation_targets. A key moves between outputs of the same sender. Use an empty target to disconnect.',
      {
        id: text,
        source: pick(sources),
        output: integer(1, 10, 'One-based position in the outputs list from get_constellation.'),
        target: { type: 'string', maxLength: 160 },
      },
      ['id'],
      ({ id, source, output, target }) => {
        const model = String(id)
        const next = { ...sender(model) }
        if (source === undefined && output === undefined) throw Error('Give source or an output and target.')
        if (source !== undefined) {
          if (!devices[model]!.sense) throw Error('Choose a device with a sensing input.')
          next.source = source as (typeof sources)[number]
        }
        if (output !== undefined || target !== undefined) {
          const index = Number(output) - 1
          if (typeof target !== 'string' || next.destinations?.[index] === undefined)
            throw Error('Give a valid output number and target.')
          if (target && !available(model)(target))
            throw Error('Choose an available key from find_constellation_targets.')
          next.destinations = next.destinations.map(key => (key === target ? '' : key))
          next.destinations[index] = target
        }
        project.setConstellation({ ...project.constellation, [model]: next })
        return rackRow(model)
      },
    ),
  ]
}
