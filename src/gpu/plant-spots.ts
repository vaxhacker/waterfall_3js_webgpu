import type { PlantSpot } from '@waterfallsim/studio/scene/terrain'
import { fieldScans, localBoxes } from '@waterfallsim/studio/graphics/field'
import type { Placements } from '@waterfallsim/studio/graphics/scan-visibility'

interface Rooted {
  x: number
  z: number
  start: number
  end: number
}

/** The plants of the banks that can hide what stands behind them. Bamboo is
 * too thin. `vertices` hold the ones with roots, eight numbers a corner, and
 * `field` the scanned ones. */
export function plantSpots(vertices: Float32Array, roots: readonly Rooted[], field: Placements): PlantSpot[] {
  const spots: PlantSpot[] = [],
    boxes = localBoxes(fieldScans())
  for (const { x, z, start, end } of roots) {
    const material = vertices[start + 6]!,
      kind = Math.floor(material)
    if (kind < 8 || kind > 10) continue
    let top = -Infinity,
      wide = 0
    for (let i = start; i < end; i += 24) {
      top = Math.max(top, vertices[i + 1]!)
      wide = Math.max(wide, Math.hypot(vertices[i]! - x, vertices[i + 2]! - z))
    }
    spots.push({ x, z, top, wide, kind: kind === 10 ? 'hemp' : 'grass', from: material - kind })
  }
  const { values } = field
  for (const { plant, start, first, instances } of field.draws)
    if (plant) {
      const { min, max } = boxes.get(start)!,
        wide = 0.25 * (max.x - min.x + max.z - min.z)
      for (let i = 16 * first; i < 16 * (first + instances); i += 16) {
        const size = Math.hypot(values[i]!, values[i + 4]!, values[i + 8]!),
          density = values[i + 13]!
        spots.push({
          x: values[i + 3]!,
          z: values[i + 11]!,
          top: values[i + 7]! + size * max.y,
          wide: size * wide,
          kind: density < 0 ? 'foreground' : 'shrubs',
          from: Math.abs(density),
        })
      }
    }
  return spots
}
