// Each drag step is a pair of opposite, compact vortices. With x,z measured
// from the pen, psi=(dx*z-dz*x)*f. Its perpendicular gradient transports
// pigment along the stroke at the centre and curls back along the flanks.
// A midpoint step limits drift when the user swipes fast.
const radius = 1.12
const inv = 1 / (radius * radius)
export function brushVelocity(x, z, dx, dz) {
  const u = Math.max(0, 1 - (x * x + z * z) * inv)
  const slope = -6 * inv * (dx * z - dz * x)
  return { x: u * u * (dx * u + z * slope), z: u * u * (dz * u - x * slope) }
}

export function drawPigment(flow, terrain, from, to, twist = 0) {
  const dx = to.x - from.x,
    dz = to.z - from.z
  const distance = Math.hypot(dx, dz)
  if (!Number.isFinite(distance) || (!distance && !twist)) return false
  const count = Math.min(128, Math.max(1, Math.ceil(distance / 0.045)))
  const sx = dx / count,
    sz = dz / count
  let moved = false
  for (const row of flow.rows)
    for (const p of row.points) {
      if (p.stage !== 1) continue
      let x = p.x,
        z = p.z
      for (let i = 0; i < count; i++) {
        const rx = x - from.x - i * sx,
          rz = z - from.z - i * sz
        const u = 1 - (rx * rx + rz * rz) * inv
        // A moving brush can reach a point between the start and midpoint.
        // Skip only when it lies outside both samples.
        if (u <= 0 && (twist || (rx - sx / 2) ** 2 + (rz - sz / 2) ** 2 >= radius * radius)) continue
        let nx, nz
        if (twist) {
          // A tap rotates a disc with zero radial displacement.
          const a = twist * u * u * u
          nx = from.x + rx * Math.cos(a) - rz * Math.sin(a)
          nz = from.z + rz * Math.cos(a) + rx * Math.sin(a)
        } else {
          const start = brushVelocity(rx, rz, sx, sz)
          const mid = brushVelocity(rx + (start.x - sx) * 0.5, rz + (start.z - sz) * 0.5, sx, sz)
          nx = x + mid.x
          nz = z + mid.z
        }
        if (terrain && terrain.at(nx, nz) > 0) break
        x = nx
        z = nz
      }
      if (x !== p.x || z !== p.z) {
        p.x = Math.fround(x)
        p.z = Math.fround(z)
        moved = true
      }
    }
  if (moved) flow.revision++
  return moved
}
