// One address per track, device and parameter. Strip effects appear once,
// even when several MIDI chains share the same destination.

import {
  type ChainPlace,
  canBypass,
  devicesOn,
  mainName,
  parseKey,
  stripPlace,
} from '@waterfallmusic/sdk/chain-place'
import { channelTitles, stripTitles } from '@waterfallmusic/sdk/channel-title'
import {
  deviceControls,
  muted,
  type SongControl,
  studio,
  trackControls,
} from '@waterfallmusic/sdk/explorer-controls'
import { pxControls } from '@waterfallmusic/sdk/explorer-coverage-px'
import { maqTarget } from '@waterfallmusic/sdk/maq16'
import { destinations } from '@waterfallmusic/sdk/constellation/bank'
import { basicModel, midiControls, midiDevices } from '@waterfallmusic/sdk/midi-effects'
import { targetLabel } from '@waterfallsim/studio/ui/input-routing'
import { routingControls } from '@waterfallmusic/sdk/explorer-coverage-routing'
import { type StudioFolder, studioFolders } from '@waterfallmusic/sdk/explorer-studio'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { sameFields } from '@waterfallmusic/sdk/receiver'
import type { StudioModulator } from '@waterfallmusic/sdk/studio-routes'
import type { TrackDevice } from '@waterfallmusic/sdk/track-devices'
import { analogKeys } from '@waterfallsim/studio/scene/analog-design'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import { outputOwners, outputStages } from '@waterfallsim/studio/scene/master-output'
import { mixerBuses } from '@waterfallsim/studio/scene/mixer'
import { returnEcho, returnReverb } from '@waterfallsim/studio/scene/return-design'
import { reverbDefaults } from '@waterfallsim/studio/scene/reverb-design'
import { controls, type Parameter } from '@waterfallsim/studio/scene/settings'
import { isField, settingLabel } from '@waterfallsim/studio/ui/catalog'
import type { TreeNode } from '@waterfallsim/studio/ui/tree-view'

export interface SongNode extends TreeNode {
  readonly place?: ChainPlace
  readonly app?: StudioModulator
  readonly device?: TrackDevice
  /** A search hit for a compatible insert not installed on this strip. */
  readonly preview?: string
  readonly folder?: boolean
  readonly controls: readonly SongControl[]
  readonly children?: readonly SongNode[]
  readonly field?: SongControl
}

// A shortcut can keep its address when a new track, device or pattern takes
// over. End the old DOM gesture before Lit gives it the new write handler.
export function editorKey(project: MusicProject, row: SongNode) {
  return [row.id, project.trackId(row.place ?? 'Master'), row.device?.id, row.device?.settings?.part].join(
    '|',
  )
}

const controlsId = (place: ChainPlace) => place + '/controls'

// Track fields keep their original addresses (e.g. 1#pan) inside Controls.
function fieldPrefix({ id, place }: SongNode) {
  return (place !== undefined && id === controlsId(place) ? place : id) + '#'
}

function fields(row: SongNode): SongNode[] {
  const prefix = fieldPrefix(row)
  return row.controls.map(field => ({
    id: prefix + field.key,
    label: field.label,
    filled: true,
    field,
    ...(row.place !== undefined && { place: row.place }),
    ...(row.app && { app: row.app }),
    ...(row.device && { device: row.device }),
    controls: [field],
  }))
}

function controlFolder(
  row: Omit<SongNode, 'controls' | 'children'>,
  read: () => readonly SongControl[],
): SongNode {
  let controls: readonly SongControl[] | undefined
  let children: SongNode[] | undefined
  return {
    ...row,
    folder: true,
    get controls() {
      controls ??= read()
      return controls
    },
    get children(): readonly SongNode[] {
      children ??= fields(this)
      return children
    },
  }
}

// Building the controls of a drum machine makes about a thousand of them, and a
// song is listed again on every edit. What a MIDI chain device shows comes only
// from its own patch and power, and its controls look the device up when they
// write. So keep them for as long as that device, its track and its patch last.
interface Kept {
  readonly scene: object
  readonly track: unknown
  readonly part: unknown
  readonly bypassed: boolean
  readonly patch: unknown
  readonly controls: readonly SongControl[]
}
const chains = new WeakMap<MusicProject, Map<string, Kept>>()
function keptControls(project: MusicProject, place: ChainPlace, device: TrackDevice): readonly SongControl[] {
  const { settings, bypassed, uid } = device
  if (!settings || parseKey(device.entry.key).bank !== 'chain') return deviceControls(project, device)
  let bank = chains.get(project)
  if (!bank) {
    bank = new Map()
    chains.set(project, bank)
  }
  const id = place + '/' + uid
  const { scene } = project
  const track = project.trackId(place)
  const { part } = settings
  const patch = settings.read()
  const last = bank.get(id)
  if (
    last?.scene === scene &&
    last.track === track &&
    last.part === part &&
    last.bypassed === bypassed &&
    sameFields(last.patch, patch)
  )
    return last.controls
  const controls = deviceControls(project, device)
  bank.set(id, { scene, track, part, bypassed, patch, controls })
  return controls
}

function deviceRow(
  project: MusicProject,
  place: ChainPlace,
  device: TrackDevice,
  targets: () => readonly Parameter[],
  label: string,
): SongNode {
  return controlFolder(
    {
      place,
      device,
      id: place + '/' + device.uid,
      label,
      note: device.bypassed ? 'Off' : 'On',
      dim: device.bypassed ? 'soft' : undefined,
      hasChildren: canBypass(device) || device.settings ? true : undefined,
    },
    () => {
      const rows = keptControls(project, place, device)
      return device.entry.key === 'px' ? [...rows, ...pxControls(project, device, targets)] : rows
    },
  )
}

// These processors are attached to the strip itself. They never appear
// in stripDevices(), which enumerates only the movable effect chain.
function fixedRows(project: MusicProject, place: TrackId): SongNode[] {
  const owner = project.trackId(place)
  const present = () => project.trackId(place) === owner && project.hasStrip(place)
  const folder = (id: string, label: string, keys: string[]) =>
    controlFolder({ id: place + '/' + id, label, place, hasChildren: true }, () =>
      keys
        .filter(isField)
        .map(key => studio(project, key, settingLabel(key).replace(/^[^·]+ · /, ''), present)),
    )
  if (place === 'TapeA') return [folder('echo', 'Echo', Object.keys(returnEcho.defaults))]
  if (place === 'TapeB')
    return [
      folder('reverb', 'Reverb', [...Object.keys(returnReverb.defaults), ...Object.keys(reverbDefaults)]),
    ]
  if (place === 'Master')
    return outputStages.map(stage =>
      folder(
        stage.toLowerCase(),
        stage,
        [...outputOwners.keys()].filter(key => outputOwners.get(key) === stage),
      ),
    )
  return []
}

function stripControls(project: MusicProject, place: ChainPlace) {
  const rows = trackControls(project, place)
  rows.push(...routingControls(project, place))
  if (typeof place !== 'number') {
    const owner = project.trackId(place)
    const present = () => project.trackId(place) === owner && project.hasStrip(place)
    for (const key of Object.values(analogKeys(place)))
      rows.push(studio(project, key, 'Tone · ' + settingLabel(key).replace(/^[^·]+ · /, ''), present))
  }
  return rows
}

function studioRow(parent: string, folder: StudioFolder): SongNode {
  const id = parent + '/' + folder.id
  let children: SongNode[] | undefined
  return {
    id,
    label: folder.label,
    app: folder.app,
    folder: true,
    controls: folder.controls,
    hasChildren: !!(folder.controls.length || folder.children?.length),
    get children(): readonly SongNode[] {
      children ??= [...fields(this), ...(folder.children ?? []).map(child => studioRow(id, child))]
      return children
    },
  }
}

function modulation(project: MusicProject, targets: () => ReadonlyMap<Parameter, SongControl>): SongNode {
  let children: SongNode[] | undefined
  return {
    id: 'modulation',
    label: 'Modulation',
    folder: true,
    controls: [],
    hasChildren: true,
    get children(): readonly SongNode[] {
      children ??= studioFolders(project, targets).map(folder => studioRow(this.id, folder))
      return children
    },
  }
}

// A drum machine has about a thousand fields in one folder, and the lists of a
// finished song hold thousands of addresses. Look up a field in a long folder
// by its address instead of walking past its neighbours for every one of them.
const indices = new WeakMap<readonly SongNode[], Map<string, SongNode>>()
function addressed(nodes: readonly SongNode[], id: string) {
  // Below this length, a walk costs less than building the index.
  if (nodes.length < 32) return nodes.find(row => row.id === id)
  let index = indices.get(nodes)
  if (!index) {
    index = new Map()
    for (const row of nodes) if (!index.has(row.id)) index.set(row.id, row)
    indices.set(nodes, index)
  }
  return index.get(id)
}

/** Follow only the addressed branch, stopping at the last surviving folder.
 * Leave the 24 cells of each other PX pattern alone during a drag. */
export function songTrail(nodes: readonly SongNode[], id: string): SongNode[] {
  const node =
    addressed(nodes, id) ?? nodes.find(row => id.startsWith(row.id + '/') || id.startsWith(fieldPrefix(row)))
  if (!node) return []
  if (node.id === id) return [node]
  return [node, ...songTrail(node.children ?? [], id)]
}

export function songRow(nodes: readonly SongNode[], id: string): SongNode | undefined {
  const row = songTrail(nodes, id).at(-1)
  return row?.id === id ? row : undefined
}

function trackNodes(project: MusicProject) {
  const midi = channelTitles(project)
  const audio = stripTitles(project, project.audioInputSources(), midi)
  // Build destination menus only on demand. Use the controls actually
  // installed on this song, including fixed processors and bypassed devices.
  let available: Map<Parameter, SongControl> | undefined
  const targets = () => {
    if (available) return available
    const fields = new Map<Parameter, SongControl>()
    const visit = (node: SongNode) => {
      const field = node.field
      const key = field?.studioKey
      if (field && key && Object.hasOwn(controls, key)) fields.set(key as Parameter, field)
      node.children?.forEach(visit)
    }
    tracks.forEach(visit)
    available = fields
    return fields
  }
  const row = (place: ChainPlace, label: string, name = ''): SongNode => {
    const quiet = muted(project, place)
    const parameters = controlFolder(
      { place, id: controlsId(place), label: 'Controls', hasChildren: true },
      () => stripControls(project, place),
    )
    const chain = devicesOn(project, place).filter(
      device => typeof place !== 'number' || !device.bus || stripPlace(project, device.bus) === place,
    )
    // The UID survives a reorder. The visible ordinal follows the face on
    // the chain so two identical inserts also have distinct readable paths.
    const counts = new Map<string, number>()
    for (const {
      entry: { title },
    } of chain)
      counts.set(title, (counts.get(title) ?? 0) + 1)
    const seen = new Map<string, number>()
    const devices = chain.map(device => {
      const { title } = device.entry
      const index = (seen.get(title) ?? 0) + 1
      seen.set(title, index)
      return deviceRow(
        project,
        place,
        device,
        () => [...targets().keys()],
        (counts.get(title) ?? 0) > 1 ? title + ' · ' + index : title,
      )
    })
    if (typeof place !== 'number') {
      const fixed = fixedRows(project, place)
      if (place === 'Master') devices.push(...fixed)
      else devices.unshift(...fixed)
    }
    return {
      place,
      id: String(place),
      label: name && name !== label ? label + ' · ' + name : label,
      note: quiet ? 'Muted' : undefined,
      dim: quiet ? 'soft' : undefined,
      folder: true,
      get controls() {
        return parameters.controls
      },
      children: [...devices, parameters],
    }
  }
  const tracks = [
    ...project.tracks.midi.map(n => row(n, 'MIDI ' + n, midi.get(n))),
    ...project.tracks.audio.map(bus =>
      row(bus, 'Audio ' + (mixerBuses.findIndex(item => item.id === bus) + 1), audio.get(bus)),
    ),
    ...project.returns.map(id => row(project.returnChannel(id), project.returnLabel(id))),
    row('Master', mainName),
  ]
  const kept = chains.get(project)
  if (kept?.size) {
    const installed = new Set(tracks.flatMap(track => (track.children ?? []).map(child => child.id)))
    for (const id of kept.keys()) if (!installed.has(id)) kept.delete(id)
  }
  return { tracks, targets }
}

export function maqTargets(project: MusicProject) {
  const { targets } = trackNodes(project)
  const result: { key: string; label: string; group: string }[] = [...targets().keys()]
    .filter(maqTarget)
    .map(key => ({
      key,
      label: targetLabel(project.settings, key),
      group: 'Studio',
    }))
  for (const n of project.tracks.midi) {
    const { order } = project.sequence.chainLayout(n)
    for (const id of order) {
      const model = basicModel(id)
      if (!model || model === 'range') continue
      const device = midiDevices[model]
      const siblings = order.filter(key => basicModel(key) === model)
      const ordinal = siblings.length > 1 ? ' · ' + (siblings.indexOf(id) + 1) : ''
      for (const field of device.fields)
        result.push({
          key: 'midi/' + n + '/' + id + '/' + field,
          group: 'MIDI devices',
          label:
            project.sequence.channelLabel(n) +
            ' · ' +
            device.name +
            ordinal +
            ' · ' +
            midiControls[field].label,
        })
    }
  }
  for (const [key, { id, name, dial }] of destinations) {
    const slot = project.constellation?.[id]
    // A removed instrument can leave a parked patch without an owner.
    // A bypassed one still belongs to its channel, strip or placement.
    if (slot && dial.step > 0 && (slot.on || slot.channel || slot.strip || project.placements.channel(id)))
      result.push({ key: 'rack/' + key, label: name, group: 'Rack' })
  }
  return result
}

export function songNodes(project: MusicProject): SongNode[] {
  const { tracks, targets } = trackNodes(project)
  return [...tracks, modulation(project, targets)]
}

export { findRows } from '@waterfallmusic/sdk/explorer-search'
