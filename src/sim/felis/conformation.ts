// Bounded changes from the adult rig. Lengths are in cm, timing in cycles,
// angles in radians. A fit modifies rest dimensions once for the whole walk.
export const limits = {
  length: 5, croup: 4.5, shoulder: 4, neck: 3, head: .26, belly: 1.7, limb: .16,
  lag: .15, stride: 8, lift: 2, track: 2, blade: 2.4,
}
export const limbLimits = { offset: 6, flex: .86, socket: 2.6, timing: .065 }
export type Adjustment = Partial<Record<keyof typeof limbLimits, number>>
export type Build = Partial<Record<keyof typeof limits, number>> & {
  legs?: Adjustment[]
  tailless?: boolean
  faceDepth?: number
  // Tangents sampled along the fitted 3D caudal chain.
  tail?: number[]
  reference?: number
}

function bounded<T extends Record<string, number>>(source: unknown, bounds: T) {
  const out: Partial<Record<keyof T, number>> = {}
  if (source && typeof source === 'object') {
    for (const k in bounds) {
      const n = (source as Record<string, number>)[k]
      if (n && Number.isFinite(n)) out[k] = Math.max(-bounds[k]!, Math.min(n, bounds[k]!))
    }
  }
  return out
}

// Offline photo viewer links are user-editable. Never trust arbitrary keys,
// array lengths or numeric values from a URL.
export function readBuild(raw: string | null): Build | undefined {
  if (!raw || raw.length > 4096) return
  let data: Record<string, unknown>
  try { data = JSON.parse(raw) } catch { return }
  if (!data || typeof data !== 'object') return
  const build: Build = bounded(data, limits)
  if (typeof data.faceDepth === 'number' && Number.isFinite(data.faceDepth))
    build.faceDepth = Math.max(.8, Math.min(1.15, data.faceDepth))
  if (Array.isArray(data.legs))
    build.legs = data.legs.slice(0, 4).map((leg: unknown) => bounded(leg, limbLimits))
  if (data.tailless === true) return { ...build, tailless: true }
  if (Array.isArray(data.tail) && data.tail.length === 66 && data.tail.every(Number.isFinite)) {
    for (let i = 0; i < 66; i += 3) {
      const d = Math.hypot(data.tail[i], data.tail[i + 1], data.tail[i + 2])
      if (d < .76 || d > 1.67) return build
    }
    build.tail = data.tail
    build.reference = typeof data.reference === 'number' && Number.isFinite(data.reference) ? data.reference % 1.22 : 0
  }
  return build
}
