import { altarMarks, type AltarMark } from '@waterfallsim/studio/scene/altar'

// Metres in the stone's front plane, +Y up. The projected preview, picker
// outlines and WebGPU distance functions take their strokes from this set.
type Point = readonly [number, number]
type Ring = readonly [number, number, number]
type Line = readonly [Point, Point]
export const outerRadius = 0.432
const turn = 2 * Math.PI
function polar(i: number, count: number, r: number): Point {
  const a = turn * i / count
  return [r * Math.sin(a), r * Math.cos(a)]
}
function inscribe(mark: AltarMark) {
  const rings: Ring[] = mark === 'Inverted star' ? [] : [[0, 0, outerRadius]]
  const lines: Line[] = []
  function path(...points: Point[]) {
    let last: Point | undefined
    for (const point of points) {
      if (last) lines.push([last, point])
      last = point
    }
  }
  switch (mark) {
    case 'Upright star':
      // Skip one vertex for each chord. The single north tip never rotates.
      for (let i = 0; i < 5; i++) path(polar(i, 5, 0.42), polar(i + 2, 5, 0.42))
      break
    case 'Inverted star':
      for (let i = 0; i < 5; i++) path(polar(i + 0.5, 5, 0.42), polar(i + 2.5, 5, 0.42))
      break
    case 'Solar wheel':
      rings.push([0, 0, 0.163], [0, 0, 0.06])
      for (let i = 0; i < 12; i++) path(polar(i, 12, 0.22), polar(i, 12, i % 2 ? 0.31 : 0.427))
      break
    case 'Three moons':
      for (let i = 0; i < 3; i++) rings.push([...polar(i, 3, 0.151), 0.209])
      break
    case 'Lotus':
      for (const side of [-1, 1]) {
        path([0, 0.315], [side * 0.104, 0.105], [0, -0.177], [side * 0.237, 0.137],
          [side * 0.205, -0.054], [0, -0.177], [side * 0.347, -0.032], [side * 0.216, -0.199], [0, -0.238])
      }
      break
    case 'Compass rose':
      rings.push([0, 0, 0.066], [0, 0, 0.251])
      for (let i = 0; i < 8; i++)
        path(polar(i, 8, i % 2 ? 0.275 : 0.417), polar(i + 0.5, 8, 0.134), polar(i + 1, 8, i % 2 ? 0.417 : 0.275))
      break
    case 'Mountain':
      path([-0.397, -0.156], [-0.167, 0.144], [0.043, -0.156])
      path([-0.014, -0.074], [0.166, 0.198], [0.392, -0.156])
      path([-0.398, -0.156], [0.398, -0.156])
      rings.push([-0.033, 0.242, 0.076])
      break
    case 'Tides':
      for (const y of [0.03, -0.114, -0.258]) {
        const width = 0.372 + y * 0.28
        path([-width, y], [-width / 2, y + 0.077], [0, y], [width / 2, y + 0.077], [width, y])
      }
      rings.push([0, 0.231, 0.082])
      break
  }
  return { lines, rings }
}

export const inscriptions = Object.fromEntries(altarMarks.map(mark => [mark, inscribe(mark)])) as
  Record<AltarMark, ReturnType<typeof inscribe>>
