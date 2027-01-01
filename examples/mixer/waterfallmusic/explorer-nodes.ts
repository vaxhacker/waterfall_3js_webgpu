// One address per track, device and parameter. Strip effects appear once,
// even when several MIDI chains share the same destination.
import { mixerBuses } from '@waterfallsim/studio/scene/mixer'
import type { TreeNode } from '@waterfallsim/studio/ui/tree-view'
import {
  canBypass,
  devicesOn,
  effectPlace,
  mainName,
  onStrip,
  type ChainPlace,
} from '@waterfallmusic/sdk/chain-place'
import { channelTitles, stripTitles } from '@waterfallmusic/sdk/channel-title'
import { deviceControls, muted, trackControls, type SongControl } from '@waterfallmusic/sdk/explorer-controls'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { TrackDevice } from '@waterfallmusic/sdk/track-devices'

export interface SongNode extends TreeNode {
  readonly place: ChainPlace
  readonly device?: TrackDevice
  readonly controls: readonly SongControl[]
  readonly children?: readonly SongNode[]
  readonly field?: SongControl
}
const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

function fields(row: SongNode): SongNode[] {
  return row.controls.map(field => ({
    id: row.id + '#' + field.key,
    label: field.label,
    field,
    place: row.place,
    ...(row.device && { device: row.device }),
    controls: [field],
  }))
}

function deviceRow(project: MusicProject, place: ChainPlace, device: TrackDevice): SongNode {
  let controls: SongControl[] | undefined
  let children: SongNode[] | undefined
  return {
    place,
    device,
    id: place + '/' + device.uid,
    label: device.entry.title,
    note: device.bypassed ? 'Off' : 'On',
    dim: device.bypassed ? 'soft' : undefined,
    hasChildren: canBypass(device) || device.entry.key === 'px' ? true : undefined,
    get controls() {
      controls ??= deviceControls(project, device)
      return controls
    },
    get children(): readonly SongNode[] {
      children ??= fields(this)
      return children
    },
  }
}

/** Read the controls of the selected device only. In particular, leave the
 * 24 cells of each other PX pattern alone during a drag. */
export function songRow(nodes: readonly SongNode[], id: string): SongNode | undefined {
  const node = nodes.find(row => id === row.id || id.startsWith(row.id + '/') || id.startsWith(row.id + '#'))
  if (!node || node.id === id) return node
  return songRow(node.children ?? [], id)
}

export function songNodes(project: MusicProject): SongNode[] {
  const midi = channelTitles(project)
  const audio = stripTitles(project, project.audioInputSources(), midi)
  const row = (place: ChainPlace, label: string, name = ''): SongNode => {
    const quiet = muted(project, place)
    let controls: SongControl[] | undefined
    return {
      place,
      id: String(place),
      label: name && name !== label ? label + ' · ' + name : label,
      note: quiet ? 'Muted' : undefined,
      dim: quiet ? 'soft' : undefined,
      get controls() {
        controls ??= trackControls(project, place)
        return controls
      },
      children: devicesOn(project, place)
        .filter(
          device =>
            typeof place !== 'number' || !onStrip(device) || effectPlace(project, device.uid) === place,
        )
        .map(device => deviceRow(project, place, device)),
    }
  }
  return [
    ...project.tracks.midi.map(n => row(n, 'MIDI ' + n, midi.get(n))),
    ...project.tracks.audio.map(bus =>
      row(bus, 'Audio ' + (mixerBuses.findIndex(item => item.id === bus) + 1), audio.get(bus)),
    ),
    ...project.returns.map(id => row(project.returnChannel(id), project.returnLabel(id))),
    row('Master', mainName),
  ]
}

/** Keep each match in context. Terms may be split across a track, device
 * and field. Searching never changes the folds in the unfiltered tree. */
export function findRows(nodes: readonly SongNode[], query: string) {
  const terms = normalize(query).split(/\s+/).filter(Boolean)
  const expanded = new Set<string>()
  let first: SongNode | undefined
  const visit = (node: SongNode, path: string): SongNode[] => {
    const text = path + ' ' + normalize(node.label + ' ' + (node.field?.key ?? ''))
    if (terms.every(term => text.includes(term))) {
      first ??= node
      return [node]
    }
    if (node.field) return []
    const below = node.device ? (node.children ?? []) : [...(node.children ?? []), ...fields(node)]
    const children = below.flatMap(child => visit(child, text))
    if (!children.length) return []
    expanded.add(node.id)
    return [{ ...node, children }]
  }
  const found = nodes.flatMap(node => visit(node, ''))
  return { found, expanded, first }
}
