// The same strand roots and coat grain on every exposure.
export function seeded(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

export function grain(seed) {
  const random = seeded(seed)
  return Float32Array.from({ length: 65536 }, () => random() - 0.5)
}
