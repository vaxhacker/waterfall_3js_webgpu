// node build/world-outline.mjs ne_110m_land.geojson
// Draw the encyclopedia's land outline from Natural Earth 1:110m land, which
// is in the public domain (naturalearthdata.com). Every ring becomes one flat
// list of steps in tenths of a degree, so the whole map stays a few kilobytes.
import { readFileSync, writeFileSync } from 'node:fs'

const tolerance = 1.6
const smallest = 40
const file = process.argv[2]
if (!file) throw Error('Pass the Natural Earth land file')

const { features } = JSON.parse(readFileSync(file, 'utf8'))
const rings = features.flatMap(({ geometry: { type, coordinates } }) =>
  (type === 'MultiPolygon' ? coordinates : [coordinates]).map(([outer]) => outer))

/** Keep the points that move the coast by more than the tolerance. */
function simplify(points) {
  const [a, b] = [points[0], points.at(-1)]
  const length = Math.hypot(b[0] - a[0], b[1] - a[1])
  let far = 0
  let at = 0
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i]
    const off = length
      ? Math.abs((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / length
      : Math.hypot(x - a[0], y - a[1])
    if (off > far) [far, at] = [off, i]
  }
  if (far <= tolerance) return [a, b]
  return [...simplify(points.slice(0, at + 1)).slice(0, -1), ...simplify(points.slice(at))]
}
const area = (ring) => Math.abs(ring.reduce((sum, [x, y], i) => {
  const [u, v] = ring[(i + 1) % ring.length]
  return sum + (x * v - u * y) / 2
}, 0))

const land = rings
  .map((ring) => simplify(ring.map(([lon, lat]) => [Math.round(lon * 10), Math.round(lat * 10)])))
  .map((ring) => ring.slice(0, -1))
  .filter((ring) => ring.length > 2 && area(ring) > smallest)
  .sort((a, b) => area(b) - area(a))
  .map((ring) => ring.flatMap(([x, y], i) => i ? [x - ring[i - 1][0], y - ring[i - 1][1]] : [x, y]))

writeFileSync('packages/waterfall-core/src/encyclopedia/land.json', '[\n' + land.map((ring) => JSON.stringify(ring)).join(',\n') + '\n]\n')
console.log(land.length, 'coasts,', land.flat().length / 2, 'points')
