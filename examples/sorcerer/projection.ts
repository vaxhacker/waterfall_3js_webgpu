import { palettes, type World } from '@sorcerersimulator/sdk/world'
import { at, type Run } from '@sorcerersimulator/sdk/rules'

export function rgb(hex: string) {
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
}
const tints = [
  [0.58, 0.81, 1],
  [1, 0.53, 0.38],
  [0.52, 0.92, 0.69],
  [0.84, 0.57, 1],
]
export function layout(w: World, r: Run) {
  const f = w.floors[r.z]!
  const grid = new Uint32Array(31 * 31)
  f.cells.forEach((_, i) => {
    const k = at(w, r, i).kind
    grid[i] = k === 'wall' ? 1 : k === 'door' ? 2 : k === 'lock' ? 3 : 0
  })
  return {
    grid,
    width: f.width,
    height: f.height,
    light: f.light / 100,
    tint: tints[palettes.indexOf(f.palette)]!,
    fire: rgb(w.torch),
  }
}
export type Layout = ReturnType<typeof layout>
export interface Camera {
  x: number
  y: number
  angle: number
}
export function eye(w: World, r: Run): Camera {
  const f = w.floors[r.z]!
  return { x: (r.p % f.width) + 0.5, y: Math.floor(r.p / f.width) + 0.5, angle: (r.d * Math.PI) / 2 }
}
export function projection(cam: Camera, width: number, height: number) {
  const dx = Math.sin(cam.angle),
    dy = -Math.cos(cam.angle),
    focal = Math.min(height * 0.84, width * 0.72)
  return { ...cam, width, height, dx, dy, focal, horizon: height * 0.47 }
}
export type Lens = ReturnType<typeof projection>
export function wall(l: Layout, x: number, y: number) {
  return x < 0 || y < 0 || x >= l.width || y >= l.height ? 1 : l.grid[y * l.width + x]!
}
export function trace(l: Layout, c: Lens, column: number) {
  const u = (column + 0.5 - c.width / 2) / c.focal,
    rx = c.dx - u * c.dy,
    ry = c.dy + u * c.dx
  let x = Math.floor(c.x),
    y = Math.floor(c.y),
    t = 0,
    k = 0,
    side = false
  const sx = rx < 0 ? -1 : 1,
    sy = ry < 0 ? -1 : 1,
    ax = 1 / Math.max(1e-7, Math.abs(rx)),
    ay = 1 / Math.max(1e-7, Math.abs(ry))
  let tx = ax * (rx < 0 ? c.x - x : x + 1 - c.x),
    ty = ay * (ry < 0 ? c.y - y : y + 1 - c.y)
  for (let i = 0; i < 65; i++) {
    side = ty < tx
    if (side) {
      t = ty
      ty += ay
      y += sy
    } else {
      t = tx
      tx += ax
      x += sx
    }
    k = wall(l, x, y)
    if (k) break
  }
  const a = side ? c.x + t * rx : c.y + t * ry
  return { t, side, k, u: a - Math.floor(a), rx, ry }
}
