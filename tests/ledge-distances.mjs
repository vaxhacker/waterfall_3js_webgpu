import { Ray, Triangle, Vector3 } from 'three'

// Distances are in metres. "buried" uses the signed y difference along
// (0,1,1), the same convention as the interpolated collision field. "nearest"
// is Euclidean distance to the nearest triangle, unsigned and independent of
// that projection. Both use full triangles, without sampling the raster.
export function ledgeDistances(m, s, contacts, threshold = .04) {
  const points = contacts.flat()
  const xs = points.map(p => p.x)
  const ds = points.map(p => p.z - p.y)
  // Reserve at least 20 cm around the samples for nearest-point checks.
  const minX = Math.min(...xs) - .2, maxX = Math.max(...xs) + .2
  const minD = Math.min(...ds) - .3, maxD = Math.max(...ds) + .3
  const triangles = []
  class Capture extends m.Terrain {
    // Both the unindexed bank and the transformed scanned rocks pass through
    // this method. No need to fill another projection or modify a prototype.
    triangle(v, a, b, c) {
      if (Math.min(v[a], v[b], v[c]) > maxX || Math.max(v[a], v[b], v[c]) < minX) return
      const ay = v[a + 1], by = v[b + 1], cy = v[c + 1]
      const az = v[a + 2], bz = v[b + 2], cz = v[c + 2]
      // Match the vertical and depth extent used for bank collision in Terrain.
      const top = Math.max(ay, by, cy)
      if (top >= 4 || top <= 0 || Math.min(az, bz, cz) >= 1 || Math.max(az, bz, cz) <= -3.2) return
      if (Math.min(az - ay, bz - by, cz - cy) > maxD || Math.max(az - ay, bz - by, cz - cy) < minD) return
      triangles.push(new Triangle(...[a, b, c].map(i => new Vector3().fromArray(v, i))))
    }
  }
  const { vertices, solidCount } = m.landscapes.read(s)
  const terrain = new Capture(vertices, solidCount, s.basin, s.depth)
  m.populate(s, terrain)

  const ray = new Ray(new Vector3(), new Vector3(0, -1, -1).normalize())
  const hit = new Vector3()
  let buried = 0, uncovered = 0, worst = -Infinity, far = 0, nearestMax = 0
  for (const point of points) {
    ray.origin.set(point.x, 4, 4 + point.z - point.y)
    let depth = -Infinity, nearest = Infinity
    for (const tri of triangles) {
      if (ray.intersectTriangle(tri.a, tri.b, tri.c, false, hit)) depth = Math.max(depth, hit.y - point.y)
      nearest = Math.min(nearest, tri.closestPointToPoint(point, hit).distanceTo(point))
    }
    if (!Number.isFinite(depth)) uncovered++
    if (depth > threshold) buried++
    if (nearest > threshold) far++
    worst = Math.max(worst, depth)
    nearestMax = Math.max(nearestMax, nearest)
  }
  return { triangles: triangles.length, samples: points.length, buried, uncovered, worst, far, nearestMax }
}
