import { useScans, type Scans } from './field'
import { prepare } from './preparation'
import type { Settings } from '../sim/settings'

let scratch: Float32Array | undefined
self.onmessage = ({ data }: { data: { key: string; settings: Settings } | { scans: Scans } }) => {
  if ('scans' in data) return useScans(data.scans)
  const { vertices, solidCount, withoutHemp, architecture, terrain, field } = prepare(data.settings, false, scratch)
  scratch = new Float32Array(vertices.buffer)
  const packed = vertices.slice()
  self.postMessage(
    { key: data.key, vertices: packed, solidCount, withoutHemp, architecture, heights: terrain.heights, field },
    { transfer: [packed.buffer, terrain.heights.buffer, field.values.buffer] },
  )
}
