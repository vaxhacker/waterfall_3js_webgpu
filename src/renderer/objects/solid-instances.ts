import type { Body } from '../../simulation/core/dynamics'
import { balls, type Settings } from '../../simulation/settings/settings'
import { stoneProfiles, stoneTints } from '../../simulation/objects/stone'

/** One instance stream for main, mirror and local environment passes. */
export function packBodies(
  data: Float32Array,
  bodies: readonly Body[],
  s: Settings,
  dt: number,
  checker: boolean,
  flying: number,
  detail: number,
) {
  // The checker uses its own high-resolution mesh in both scene passes.
  // Exclude that one body from both ends of the packed instance range.
  const bodyCount = bodies.length - (checker ? 1 : 0) - flying
  let solidCount = 0,
    dropEnd = bodyCount
  // Pack solids first and glass last without allocating an array per drop.
  let burningDrums = false
  let ducks = 0
  for (const b of bodies) {
    if (b.kind === 'Checkerball') continue
    if (flying && b.suspended !== undefined && b.kind === 'drop') {
      flying--
      continue
    }
    let i = (b.kind === 'drop' ? --dropEnd : solidCount++) * 12
    if (b.kind === 'Rubber duck') {
      // Keep higher-detail meshes contiguous in this buffer. Move one
      // existing solid into the newly reserved slot, never a glass drop.
      if (ducks * 12 < i) data.copyWithin(i, ducks * 12, ducks * 12 + 12)
      i = ducks++ * 12
    }
    data[i] = b.p.x + dt * b.v.x
    data[i + 1] = b.p.y + dt * b.v.y
    data[i + 2] = b.p.z + dt * b.v.z
    data[i + 3] = b.radius
    data[i + 4] = b.v.x
    data[i + 5] = b.v.y
    data[i + 6] = b.v.z
    data[i + 7] = b.age
    data[i + 8] = b.kind === 'drop' ? 0 : b.kind === 'stone' ? 1 : 2 + balls.indexOf(b.kind)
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
  return { solidCount, bodyCount, burningDrums, ducks, divisions }
}

export function drawSolids(pass: Pick<GPURenderPassEncoder, 'draw'>, batch: ReturnType<typeof packBodies>) {
  const { ducks, divisions, solidCount } = batch
  const cells = 6 * 32 * 18
  const detailed = divisions > 1 ? ducks : 0
  if (detailed) pass.draw(cells * divisions * divisions, detailed)
  if (solidCount > detailed) pass.draw(cells, solidCount - detailed, 0, detailed)
}
