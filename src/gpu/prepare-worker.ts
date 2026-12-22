import { useScans, type Scans } from './field'
import { prepare } from './preparation'
import type { Settings } from '../sim/settings'

let scratch: Float32Array | undefined
self.onmessage = ({
  data,
}: {
  data: { id: number; settings: Settings; miniature: boolean; compact?: boolean } | { scans: Scans }
}) => {
  if ('scans' in data) return useScans(data.scans)
  const { vertices, solidCount, withoutHemp, hemp, architecture, terrain, field } = prepare(
    data.settings,
    data.miniature,
    scratch,
    data.compact,
  )
  // On iOS transfer the backing store itself. Retaining the worker's full
  // mesh plus an upload copy doubles the peak on the very first frame.
  scratch = data.compact ? undefined : new Float32Array(vertices.buffer)
  const packed = data.compact ? vertices : vertices.slice()
  self.postMessage(
    { id: data.id, vertices: packed, solidCount, withoutHemp, hemp, architecture,
      heights: terrain.heights, face: terrain.face, branches: terrain.branches, field },
    { transfer: [packed.buffer, architecture.bounds.buffer, terrain.heights.buffer, field.values.buffer,
      ...(terrain.face ? [terrain.face.buffer] : [])] },
  )
}
