import type { Settings } from '../../../simulation/settings/settings'

export type AltarVertex = [number, number, number]
type Vertex = AltarVertex
type Rim = [Vertex, Vertex, Vertex, Vertex, Vertex, Vertex, Vertex, Vertex]
const sides = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 0]] as const
type Face = (a: Vertex, b: Vertex, c: Vertex, material: number, shade: number) => void

// The solid geometry also feeds the studio's turnable study. Every course
// rests on the old bedrock. Keep the engraving plane at Z=3.74 throughout.
export function altarMesh(s: Pick<Settings, 'altarForm' | 'depth'>, tri: Face) {
  const cx = -0.52
  const cz = 3.14
  // Clipped corners, a bevel around the coping, and inset courses.
  const slab = (x: number, z: number, w: number, d: number, y: number, top: number, taper = 1) => {
    const cut = Math.min(0.12, w * 0.32)
    const bevel = Math.min(cut * 0.32, (top - y) * 0.2)
    function rim(height: number, inset: number, scale = 1): Rim {
      const u = (w - inset) * scale,
        v = (d - inset) * scale
      const trim = cut * scale
      return [
        [x - u + trim, height, z + v],
        [x + u - trim, height, z + v],
        [x + u, height, z + v - trim],
        [x + u, height, z - v + trim],
        [x + u - trim, height, z - v],
        [x - u + trim, height, z - v],
        [x - u, height, z - v + trim],
        [x - u, height, z + v - trim],
      ]
    }
    const base = rim(y, 0),
      edge = rim(top - bevel, 0, taper),
      cap = rim(top, bevel, taper)
    for (const [i, j] of sides) {
      tri(base[i], base[j], edge[j], 4, 0.67)
      tri(base[i], edge[j], edge[i], 4, 0.67)
      tri(edge[i], edge[j], cap[j], 4, 0.88)
      tri(edge[i], cap[j], cap[i], 4, 0.88)
      tri([x, top, z], cap[i], cap[j], 4, 0.92)
      tri([x, y, z], base[j], base[i], 4, 0.56)
    }
  }
  slab(cx, cz, 1.34, 0.94, -s.depth - 0.2, 0.28)
  slab(cx, cz, 1.21, 0.81, 0.28, 0.41)
  slab(cx, cz, 1.03, 0.6, 0.41, 1.33)
  slab(cx, cz, 1.11, 0.66, 1.33, 1.4)
  slab(cx, cz, 1.22, 0.74, 1.4, 1.56)

  if (s.altarForm === 'Stepped') {
    for (const side of [-1, 1]) {
      const x = cx + side * 1.18
      slab(x, 2.56, 0.13, 0.14, 0.26, 1.96)
      slab(x, 2.56, 0.16, 0.17, 1.96, 2.05)
    }
    return
  }

  // Radial ashlar. Give every voussoir a recessed outer edge and a front,
  // back and soffit. Each block meets its neighbours along both radii.
  function arc(y: number, inside: number, outside: number, end: number, count: number) {
    const ring = (r: number, a: number, z: number): Vertex => [cx + Math.cos(a) * r, y + Math.sin(a) * r, z]
    function quad(a: Vertex, b: Vertex, c: Vertex, d: Vertex, tone: number) {
      tri(a, b, c, 4, tone)
      tri(a, c, d, 4, tone)
    }
    for (let i = 0; i < count; i++) {
      const a = i * end / count, b = (i + 1) * end / count
      const front = 2.744
      const back = 2.394
      const outer = (t: number) => ring(outside, t, front - 0.033)
      const inner = (t: number) => ring(inside, t, front - 0.033)
      const foot = (t: number) => ring(inside + 0.035, t, front)
      const edge = (t: number) => ring(outside - 0.04, t, front)
      quad(foot(a), edge(a), edge(b), foot(b), i % 2 ? 0.75 : 0.87)
      quad(inner(a), foot(a), foot(b), inner(b), 0.89)
      quad(edge(a), outer(a), outer(b), edge(b), 0.97)
      quad(ring(outside,a,back), ring(outside,b,back), outer(b), outer(a), 0.83)
      quad(ring(inside,b,back), ring(inside,a,back), inner(a), inner(b), 0.52)
      quad(ring(outside,a,back), ring(inside,a,back), ring(inside,b,back), ring(outside,b,back), 0.63)
    }
  }

  const spires = s.altarForm === 'Twin spires'
  const arch = s.altarForm === 'Moon arch'
  for (const side of [-1, 1]) {
    const x = cx + side * 1.09
    slab(x, 2.56, 0.245, 0.242, 0.255, 0.53)
    slab(x, 2.56, 0.21, 0.201, 0.53, 0.65)
    slab(x, 2.56, 0.17, 0.184, 0.65, 1.66)
    slab(x, 2.56, 0.227, 0.218, 1.66, 1.79)
    const edge = cx + side * 0.766
    slab(edge, 3.717, 0.081, 0.106, 0.405, 1.33)
    slab(edge, 3.726, 0.116, 0.122, 0.41, 0.498)
    slab(edge, 3.726, 0.116, 0.122, 1.238, 1.33)
    if (arch) continue
    if (spires) {
      slab(x, 2.56, 0.17, 0.171, 1.79, 2.495, 0.72)
      slab(x, 2.56, 0.141, 0.144, 2.495, 2.59)
      slab(x, 2.56, 0.129, 0.131, 2.59, 2.982, 0.054)
      slab(cx + side * 0.68, 2.59, 0.17, 0.16, 1.56, 1.889)
      slab(cx + side * 0.68, 2.59, 0.181, 0.171, 1.889, 1.965)
      slab(cx + side * 0.68, 2.59, 0.151, 0.155, 1.965, 2.291, 0.041)
    } else {
      slab(x, 2.56, 0.154, 0.15, 1.79, 2.536)
      slab(x, 2.56, 0.239, 0.212, 2.536, 2.65)
    }
  }
  if (arch) {
    arc(1.79, 0.93, 1.251, Math.PI, 21)
    slab(cx, 2.56, 0.135, 0.23, 2.717, 3.112, 1.25)
  } else if (!spires) {
    arc(2.102, 0.362, 0.553, 2 * Math.PI, 28)
    slab(cx, 2.56, 1.358, 0.229, 2.65, 2.783)
    slab(cx, 2.56, 1.201, 0.218, 2.783, 2.885)
    slab(cx, 2.56, 0.51, 0.205, 2.885, 2.997, 0.64)
  }
}
