import { debrisMaterials } from '@waterfallsim/studio/scene/debris-design'
import type { Body } from '@waterfallsim/studio/scene/dynamics'
import { balls, type Settings } from '@waterfallsim/studio/scene/settings'
import { stoneProfiles, stoneTints } from '@waterfallsim/studio/scene/stone'

/** One instance stream for main, mirror and local environment passes. */
export function packBodies(
  data: Float32Array,
  bodies: readonly Body[],
  s: Settings,
  dt: number,
  checker: boolean,
  flying: number,
  detail: number,
  debrisDetail = detail,
) {
  // The checker uses its own high-resolution mesh in both scene passes.
  // Exclude that one body from both ends of the packed instance range.
  const bodyCount = bodies.length - (checker ? 1 : 0) - flying
  let solidCount = 0,
    dropEnd = bodyCount
  // Pack solids first and glass last without allocating an array per drop.
  let burningDrums = false
  let ducks = 0,
    debris = 0
  for (const b of bodies) {
    if (b.kind === 'Checkerball') continue
    if (flying && b.suspended !== undefined && b.kind === 'drop') {
      flying--
      continue
    }
    let i = (b.kind === 'drop' ? --dropEnd : solidCount++) * 12
    const mesh = b.debris ? debrisMaterials[b.debris].mesh : 0
    if (mesh || b.kind === 'Rubber duck') {
      // Ducks, low-poly debris, normal solids, then spray. Displace at most
      // one ordinary body and one piece of debris, never an entire range.
      const next = (ducks + debris) * 12
      if (next < i) data.copyWithin(i, next, next + 12)
      if (mesh) {
        i = next
        debris++
      } else {
        if (debris) data.copyWithin(next, ducks * 12, ducks * 12 + 12)
        i = ducks++ * 12
      }
    }
    data[i] = b.p.x + dt * b.v.x
    data[i + 1] = b.p.y + dt * b.v.y
    data[i + 2] = b.p.z + dt * b.v.z
    data[i + 3] = b.radius
    data[i + 4] = b.v.x
    data[i + 5] = b.v.y
    data[i + 6] = b.v.z
    data[i + 7] = b.age
    data[i + 8] = mesh
      ? 13 + mesh
      : b.kind === 'drop'
        ? 0
        : b.kind === 'stone'
          ? 1
          : 2 + balls.indexOf(b.kind)
    data[i + 9] = b.angle
    // For a drop, the camera's exposure in seconds of the scene.
    data[i + 10] = b.kind === 'drop' ? Math.min(1, s.timeScale) / 75 : 0
    if (b.kind === 'Rubber duck') {
      data[i + 10] = (b.pitch ?? 0) + dt * (b.pitchRate ?? 0)
    }
    if (b.kind === 'Oil drum') {
      data[i + 10] = b.heat ?? 0
      if (b.heat) burningDrums = true
    }
    if (b.kind === 'stone') {
      const rock = b.stone ?? s
      data[i + 10] = stoneProfiles[rock.skipShape].mesh
      data[i + 11] = stoneTints[rock.skipColor]
    }
  }

  // Only refine the multi-part toy. Cap the extra work for large throws.
  const divisions = ducks > 24 ? 1 : Math.min(ducks > 6 ? 2 : 3, detail + 1)
  for (let i = 0; i < ducks; ++i) data[i * 12 + 11] = divisions
  const sides = debrisDetail <= 0 ? 6 : debrisDetail === 1 ? 8 : 12
  for (let i = ducks; i < ducks + debris; i++) data[i * 12 + 10] = sides
  return { solidCount, bodyCount, burningDrums, ducks, divisions, debris, sides }
}

export function drawSolids(pass: Pick<GPURenderPassEncoder, 'draw'>, batch: ReturnType<typeof packBodies>) {
  const { ducks, divisions, solidCount, debris, sides } = batch
  const cells = 6 * 32 * 18
  const detailed = divisions > 1 || debris ? ducks : 0
  if (detailed) pass.draw(cells * divisions * divisions, detailed)
  if (debris) pass.draw(6 * 12 * sides, debris, 0, detailed)
  const first = detailed + debris
  if (solidCount > first) pass.draw(cells, solidCount - first, 0, first)
}
