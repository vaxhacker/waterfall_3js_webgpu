import { makeSkin, type SkinJob } from './deer-mesh'
import { useScans, type Scans } from './field'
import { prepare } from './preparation'
import type { Settings } from '../sim/settings'

let scratch: Float32Array | undefined
self.onmessage = ({
  data,
}: {
  data: { id: number; settings: Settings; miniature: boolean; compact?: boolean } | { scans: Scans } | { deer: SkinJob; key: string }
}) => {
  if ('scans' in data) return useScans(data.scans)
  if ('deer' in data) {
    const skin = makeSkin(data.deer)
    self.postMessage({ key: data.key, skin }, { transfer: [skin.vertices, skin.indices.buffer as ArrayBuffer, ...(skin.hairs ? [skin.hairs] : [])] })
    return
  }
  const { vertices, solidCount, withoutHemp, hemp, architecture, buildings, terrain, field } = prepare(
    data.settings,
    data.miniature,
    scratch,
    data.compact,
  )
  // On iOS transfer the backing store itself. Retaining the worker's full
  // mesh plus an upload copy doubles the peak on the very first frame.
  scratch = data.compact ? undefined : new Float32Array(vertices.buffer)
  const packed = data.compact ? vertices : vertices.slice()
  // On a phone they are known already, and with palms somebody is about to ask.
  const built = data.compact || data.settings.palms >= 1 ? { cells: terrain.buildings?.space } : undefined
  self.postMessage(
    { id: data.id, vertices: packed, solidCount, withoutHemp, hemp, architecture,
      heights: terrain.heights, face: terrain.face, solid: terrain.solid, buildings, built, plants: terrain.plants, branches: terrain.branches, field },
    { transfer: [packed.buffer, architecture.bounds.buffer, terrain.heights.buffer, field.values.buffer,
      ...[terrain.face, terrain.solid, built?.cells].flatMap((cells) => cells ? [cells.buffer] : [])] },
  )
}
