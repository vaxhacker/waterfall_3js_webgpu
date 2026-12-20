import { useScans, type Scans } from './field'
import { prepare } from './preparation'
import type { Settings } from '../sim/settings'

let scratch: Float32Array | undefined
self.onmessage = ({
  data,
}: {
  data: { id: number; settings: Settings; miniature: boolean } | { scans: Scans }
}) => {
  if ('scans' in data) return useScans(data.scans)
  const { vertices, solidCount, withoutHemp, architecture, terrain, field } = prepare(
    data.settings,
    data.miniature,
    scratch,
  )
  scratch = new Float32Array(vertices.buffer)
  const packed = vertices.slice()
  self.postMessage(
    { id: data.id, vertices: packed, solidCount, withoutHemp, architecture, heights: terrain.heights, field },
    { transfer: [packed.buffer, terrain.heights.buffer, field.values.buffer] },
  )
}
