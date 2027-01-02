// Envelope Factory in Explorer: a folder per envelope with its source, its dials and the
// dials it moves. Same names, limits and source lists as in the window.
import { envelopeName, envelopeLanes, type EnvelopeLane } from '@waterfallsim/studio/scene/envelope-lanes'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import type { DropRow } from '@waterfallmusic/sdk/dropdown'
import {
  editRow,
  followerDials,
  freshRack,
  rowOf,
  shapeDials,
  type Follower,
  type Shape,
} from '@waterfallmusic/sdk/envelope-rack'
import {
  followerSourceName,
  followerSources,
  shapeSourceName,
  shapeSources,
} from '@waterfallmusic/sdk/envelope-sources'
import { dial, type SongControl } from '@waterfallmusic/sdk/explorer-controls'
import { menu } from '@waterfallmusic/sdk/explorer-coverage-routing'
import type { StudioFolder } from '@waterfallmusic/sdk/explorer-studio'
import type { MusicProject } from '@waterfallmusic/sdk/project'

const isShape = (row: Shape | Follower): row is Shape => 'sustain' in row

export function envelopeFolders(
  project: MusicProject,
  destinations: (lane: EnvelopeLane) => StudioFolder[],
): StudioFolder[] {
  const { scene, sequence } = project
  return envelopeLanes.map(lane => {
    const row = rowOf(sequence.envelopes, lane)
    const initial = rowOf(freshRack, lane)
    // A field can outlive its song by a moment, and must not write into the next one.
    const edit = (patch: Partial<Shape> | Partial<Follower>) => {
      if (project.scene === scene) sequence.setEnvelopes(editRow(sequence.envelopes, lane, patch))
    }
    const from = (rows: () => readonly DropRow[], name: (id: string) => string) =>
      menu('from', 'Source', row.from, initial.from, rows, id => edit({ from: id } as Partial<Shape>), name)
    const source = isShape(row)
      ? from(
          () => shapeSources(project, row.from),
          id => shapeSourceName(project, id as Shape['from']),
        )
      : from(
          // The browser only opens a microphone from the window, where it can ask for it.
          () => followerSources(project, row.from).filter(({ id }) => id !== 'Mic' || row.from === 'Mic'),
          id => followerSourceName(project, id as Follower['from']),
        )
    const specs = Object.entries(isShape(row) ? shapeDials : followerDials)
    const values = row as unknown as Readonly<Record<string, number>>
    const dials = specs.map(([key, { label, value, min, max, unit }]): SongControl =>
      dial({ key, label, min, max, step: 0.1, value, unit }, values[key]!, next =>
        edit({ [key]: Math.min(max, Math.max(min, next)) }),
      ),
    )
    return {
      id: String(lane),
      label: envelopeName(lane),
      app: 'envelopes',
      controls: [source, ...dials],
      children: destinations(lane),
    }
  })
}

/** The envelope that an address in Explorer belongs to. */
export function envelopeAt(address: string): EnvelopeLane | undefined {
  const id = Number(/^modulation\/envelopes\/(\d+)[/#]/.exec(address)?.[1])
  return envelopeLanes.find(lane => lane === id)
}
/** The dials an envelope moves, for the links beside its row. */
export const movedBy = (
  { routes, chainLanes }: MusicProject['settings'],
  lane: EnvelopeLane,
): Parameter[] =>
  (Object.keys(routes) as Parameter[]).filter(key => (routes[key] ?? 0) & 16 && chainLanes[key] === lane)
