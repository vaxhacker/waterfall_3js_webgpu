import { cm, distance, type Point } from './world'

/** Edit a group around its centroid or within its bounds without changing member order.
 * Resolve every member against the already accepted members or refuse all. */
export interface Transform { angle?: number, scale?: number, mirror?: boolean, offset?: Point, scatter?: () => number }
export function formation<T extends Point>(members: readonly T[], op: Transform,
  fit: (member: T, target: Point, accepted: readonly Point[]) => Point | undefined) {
  if (!members.length) return
  const center = { x: 0, z: 0 }
  for (const p of members) { center.x += p.x / members.length; center.z += p.z / members.length }
  const scale = op.scale ?? 1, theta = (op.angle ?? 0) * Math.PI / 180
  const c = Math.cos(theta) * scale, s = Math.sin(theta) * scale
  const placed: Point[] = []
  const xs = members.map(p => p.x), zs = members.map(p => p.z)
  const pick = (values: number[], r: number) => cm(Math.min(...values) + r * (Math.max(...values) - Math.min(...values)))
  for (const member of members) {
    if (op.scatter) {
      // Keep the selection inside its original rectangle. Dense or blocked
      // areas get a bounded number of tries, then the entire edit is refused.
      let hit: Point | undefined
      for (let i = 0; i < 48 && !hit; i++) {
        hit = fit(member, { x: pick(xs, op.scatter()), z: pick(zs, op.scatter()) }, placed)
      }
      if (!hit) return
      placed.push(hit)
      continue
    }
    const x = (member.x - center.x) * (op.mirror ? -1 : 1), z = member.z - center.z
    const p = fit(member, {
      x: cm(center.x + c * x - s * z + (op.offset?.x ?? 0)),
      z: cm(center.z + s * x + c * z + (op.offset?.z ?? 0)),
    }, placed)
    if (!p) return
    placed.push(p)
  }
  return placed
}

/** Resample a fast stroke by world distance. Rejected samples cannot poison
 * subsequent ones. The caller owns the accumulator and the undo boundary. */
export class Brush<T> {
  private previous: Point | undefined
  constructor(private readonly spacing: number, private value: T,
    private readonly dab: (p: Point, before: T) => T | undefined) {
    if (!(spacing > 0) || !Number.isFinite(spacing)) throw RangeError('Brush spacing')
  }
  lift() { this.previous = undefined }
  move(p: Point) {
    const from = this.previous ?? p
    const count = Math.min(128, Math.max(1, Math.ceil(distance(from, p) / this.spacing)))
    this.previous = p
    let changed = false
    for (let i = 1; i <= count; i++) {
      const next = this.dab({ x: from.x + (p.x - from.x) * i / count, z: from.z + (p.z - from.z) * i / count }, this.value)
      if (next !== undefined) { this.value = next; changed = true }
    }
    return changed ? this.value : undefined
  }
}
