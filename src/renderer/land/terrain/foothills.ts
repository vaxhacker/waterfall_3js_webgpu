import { poolAxis } from '../../../simulation/buildings/resort/resort'
import { regions } from '../../../simulation/settings/setting-options'
import { frontLand } from '../../../simulation/water/ice/ice-front'
import type { Settings } from '../../../simulation/settings/settings'
import { poolSite } from '../../water/pool/pool-site'

type Point = [number, number, number]
/** Rings of the ground around the basin, from under the water to the far ridge. */
export const hillRows = 27
const reach = (s: Settings, j: number) => s.basin * 0.5 * (0.73 + j * 0.064) + Math.max(0, j - 6) ** 1.34

/** The sloping ground and distant ridge that close the basin. */
export function foothills(s: Settings) {
  const area = regions.indexOf(s.region)
  const site = poolSite(s)
  const shore = frontLand(s)
  const phase = Math.round(s.terrainSeed) * Math.PI * (3 - Math.sqrt(5))
  return function ridge(angle: number, j: number): Point {
    const rx = reach(s, j)
    const x = Math.sin(angle) * rx,
      z = Math.cos(angle) * rx + (s.basin - 24) * 0.5
    if (site && Math.abs(x - poolAxis) < site.width + 1.2 &&
        z > site.start - 1.2 && z < site.end + 1.2)
      return [x, -s.depth - 0.02, z]
    const fold =
      Math.sin(0.43 * x + 0.19 * z + phase) +
      Math.cos(0.52 * z - 0.17 * x) +
      Math.sin(0.25 * x + Math.cos(0.78 * z))
    const scree = 0.24 * Math.sin(2.56 * x + 0.92 * z) * Math.cos(z * 2.45)
    const ridges =
      0.62 * Math.sin(0.16 * x + Math.cos(0.11 * z) + phase) + 0.36 * Math.cos(0.26 * z + 0.2 * x - phase)
    const rise = Math.max(0, j - 5) * (s.cityTowers > 0 ? Math.max(0, 1 - s.cityLift / 9) : 1)
    // Keep the original submerged shelf. Above the strand, broad strata
    // split into gullies, with softer dune crests in the pyramid valley.
    const shelf = Math.min(1.2, (j - 2.35) * 0.88) + fold * 0.31 + scree
    const spur = Math.abs(Math.sin(x * 0.54 + z * 0.18 + 0.69 * fold))
    const cliff = rise * (0.54 + ridges * 0.35 + 0.073 * spur)
    const terrace = Math.sin(4.3 * cliff + 0.49 * fold) * 0.14
    const dune = rise * (0.29 + ridges * 0.19) + 0.38 * Math.sin(0.59 * x + 0.26 * z + ridges)
    const escarpment = rise * (0.58 + 0.21 * ridges) + 0.43 * fold
    const benches = 2.6 * Math.floor(escarpment / 2.6) + 0.24 * (escarpment % 2.6)
    const relief =
      area === 13 ? benches + spur * 0.22 : area === 11 ? dune : cliff + terrace + (spur - 0.5) * 0.83
    const y = j === 0 ? -s.depth - 0.02 : shelf + relief * Math.min(1, rise * 0.33)
    if (shore && j > 4) {
      // The land is a low island in front of the ice, a little higher behind
      // the falls than on the side toward us.
      const back = Math.max(0, -Math.cos(angle)), out = Math.min(1, Math.max(0, (j - 8 - 4 * back) / 5))
      const low = Math.min(y, 1 + 0.4 * fold + rise * 0.55 * back)
      return [x, low + (-1.6 - low) * out * out * (3 - 2 * out), z]
    }
    return [x, y, z]
  }
}

/** The height of that ground at a place, between its rings as the mesh is. */
export function hillHeights(s: Settings) {
  const ridge = foothills(s)
  return (x: number, z: number) => {
    const depth = z - (s.basin - 24) * 0.5
    const angle = Math.atan2(x, depth), far = Math.hypot(x, depth)
    let j = 0
    while (j < hillRows - 2 && reach(s, j + 1) < far) j++
    const t = Math.min(1, Math.max(0, (far - reach(s, j)) / (reach(s, j + 1) - reach(s, j))))
    return ridge(angle, j)[1] * (1 - t) + ridge(angle, j + 1)[1] * t
  }
}
