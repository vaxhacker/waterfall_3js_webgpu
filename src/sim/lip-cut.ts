import { rockMesh, type RockShape } from '@waterfallsim/studio/scene/rock-shapes'

type Point = [number, number]
const axes: Point[] = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]

/** Eight supports of the actual rotated mesh. Normalize after turning,
 * just as standRocks does, so a turn cannot push a foot through a bank. */
function measure(shape: RockShape, yaw: number) {
  const { vertices } = rockMesh(shape), c = Math.cos(yaw * Math.PI / 180), s = Math.sin(yaw * Math.PI / 180)
  let wide = 0, high = 0, deep = 0
  const peak: Point = [0, 0], rim = axes.map((): Point => [0, 0])
  for (let i = 0; i < vertices.length; i += 8) {
    const x = c * vertices[i]! + s * vertices[i + 2]!, y = vertices[i + 1]!
    const z = c * vertices[i + 2]! - s * vertices[i]!
    wide = Math.max(wide, Math.abs(x))
    deep = Math.max(deep, Math.abs(z))
    if (y > high) { high = y; peak[0] = x; peak[1] = z }
    for (let j = 0; j < axes.length; j++) {
      const [a, b] = axes[j]!, p = rim[j]!
      if (a * (x - p[0]) + b * (z - p[1]) > 0) { p[0] = x; p[1] = z }
    }
  }
  for (const p of [...rim, peak]) { p[0] /= wide; p[1] /= deep }
  // An oblique shoulder sheds a stronger wake on one side.
  const skew = .5 * (rim[0]![1] - rim[4]![1])
  return { wide, high, deep, peak, rim, skew }
}

const cuts = new Map<string, ReturnType<typeof measure>>()
export function lipCut({ shape, yaw }: { shape: RockShape; yaw: number }) {
  const key = shape + yaw
  let cut = cuts.get(key)
  if (!cut) { cut = measure(shape, yaw); cuts.set(key, cut) }
  return cut
}
