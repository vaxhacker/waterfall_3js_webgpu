// One address per track, device and parameter. Strip effects appear once,
// even when several MIDI chains share the same destination.

import {
  type ChainPlace,
  canBypass,
  devicesOn,
  effectPlace,
  mainName,
  onStrip,
} from '@waterfallmusic/sdk/chain-place'
import { channelTitles, stripTitles } from '@waterfallmusic/sdk/channel-title'
import { deviceControls, muted, type SongControl, trackControls } from '@waterfallmusic/sdk/explorer-controls'
import { type StudioFolder, studioFolders } from '@waterfallmusic/sdk/explorer-studio'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { StudioModulator } from '@waterfallmusic/sdk/studio-routes'
import type { TrackDevice } from '@waterfallmusic/sdk/track-devices'
import { mixerBuses } from '@waterfallsim/studio/scene/mixer'
import type { TreeNode } from '@waterfallsim/studio/ui/tree-view'

export interface SongNode extends TreeNode {
  readonly place?: ChainPlace
  readonly app?: StudioModulator
  readonly device?: TrackDevice
  readonly folder?: boolean
  readonly controls: readonly SongControl[]
  readonly children?: readonly SongNode[]
  readonly field?: SongControl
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

function deviceRow(project: MusicProject, place: ChainPlace, device: TrackDevice): SongNode {
  return controlFolder(
    {
      place,
      device,
      id: place + '/' + device.uid,
      label: device.entry.title,
      note: device.bypassed ? 'Off' : 'On',
      dim: device.bypassed ? 'soft' : undefined,
      hasChildren: canBypass(device) || device.entry.key === 'px' ? true : undefined,
    },
    () => deviceControls(project, device),
  )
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

function modulation(project: MusicProject): SongNode {
  let children: SongNode[] | undefined
  return {
    id: 'modulation',
    label: 'Modulation',
    folder: true,
    controls: [],
    hasChildren: true,
    get children(): readonly SongNode[] {
      children ??= studioFolders(project).map(folder => studioRow(this.id, folder))
      return children
    },
  }
}

/** Follow only the addressed branch, stopping at the last surviving folder.
 * Leave the 24 cells of each other PX pattern alone during a drag. */
export function songTrail(nodes: readonly SongNode[], id: string): SongNode[] {
  const node = nodes.find(
    row => id === row.id || id.startsWith(row.id + '/') || id.startsWith(fieldPrefix(row)),
  )
  if (!node) return []
  if (node.id === id) return [node]
  return [node, ...songTrail(node.children ?? [], id)]
}

export function songRow(nodes: readonly SongNode[], id: string): SongNode | undefined {
  const row = songTrail(nodes, id).at(-1)
  return row?.id === id ? row : undefined
}

export function songNodes(project: MusicProject): SongNode[] {
  const midi = channelTitles(project)
  const audio = stripTitles(project, project.audioInputSources(), midi)
  const row = (place: ChainPlace, label: string, name = ''): SongNode => {
    const quiet = muted(project, place)
    const parameters = controlFolder(
      { place, id: controlsId(place), label: 'Controls', hasChildren: true },
      () => trackControls(project, place),
    )
    const devices = devicesOn(project, place)
      .filter(
        device => typeof place !== 'number' || !onStrip(device) || effectPlace(project, device.uid) === place,
      )
      .map(device => deviceRow(project, place, device))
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
  return [
    ...project.tracks.midi.map(n => row(n, 'MIDI ' + n, midi.get(n))),
    ...project.tracks.audio.map(bus =>
      row(bus, 'Audio ' + (mixerBuses.findIndex(item => item.id === bus) + 1), audio.get(bus)),
    ),
    ...project.returns.map(id => row(project.returnChannel(id), project.returnLabel(id))),
    row('Master', mainName),
    modulation(project),
  ]
}

const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}.]+/gu, ' ')
    .trim()

/** Keep each match in context. Terms may be split across a track, device
 * and field. Searching never changes the folds in the unfiltered tree. */
export function findRows(nodes: readonly SongNode[], query: string) {
  // In “LFO B rate” the letter names a lane. In “MIDI 1” the number names a track.
  // A dot can be part of a sampler key such as p0.slice.
  const words = normalize(query)
    .split(' ')
    .filter(Boolean)
    .map(word => (word === 'sc' || word === 'sidechain' ? 'ef' : word))
  const terms = words.map(word =>
    (word.length === 1 && words.length > 1) || word === 'ef' ? ' ' + word + ' ' : word,
  )
  const expanded = new Set<string>()
  let first: SongNode | undefined
  const visit = (node: SongNode, path: string): SongNode[] => {
    const text = path + ' ' + normalize([node.label, node.app, node.field?.key].join(' ')) + ' '
    if (node.field && node.id.startsWith('~') && !terms.some(term => path.includes(term))) return []
    if (terms.every(term => text.includes(term))) {
      first ??= node
      return [node]
    }
    if (node.field) return []
    const children = (node.children ?? []).flatMap(child => visit(child, text))
    if (!children.length) return []
    expanded.add(node.id)
    return [{ ...node, children }]
  }
  const found = nodes.flatMap(node => visit(node, ''))
  return { found, expanded, first }
}
