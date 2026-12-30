// Build a reproducible strength-two covering array. Every pair of columns
// differs at a bit position, so sweeping both sides of each bit partition
// covers every pair of levels, even for several hundred step controls.
import { random } from './probes.mjs'

export function jamPlan(dials, seed) {
  const rng = random(seed)
  const fields = dials.map(({ key, choices, min, max, step, value }) => {
    const n = Math.round((max - min) / step)
    const mid = min + Math.floor(n / 2) * step
    const levels = choices
      ? Array.from({ length: n + 1 }, (_, i) => min + i * step)
      : [...new Set([min, mid, max, value])]
    for (let i = levels.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[levels[i], levels[j]] = [levels[j], levels[i]]
    }
    return { key, levels }
  })
  const rows = []
  const seen = new Set()
  for (let bit = 1; bit < Math.max(2, fields.length); bit *= 2) {
    const count = [1, 1]
    fields.forEach(({ levels }, i) => {
      const side = Number(!!(i & bit))
      count[side] = Math.max(count[side], levels.length)
    })
    for (let a = 0; a < count[0]; a++) {
      for (let b = 0; b < count[1]; b++) {
        const row = fields.map(({ levels }, i) => (i & bit ? b : a) % levels.length)
        const key = row.join(',')
        if (seen.has(key)) continue
        seen.add(key)
        rows.push(row)
      }
    }
  }
  // Count the actual pairs in the deduplicated schedule independently.
  let pairs = 0
  for (const [i, a] of fields.entries()) {
    for (let j = 0; j < i; j++) {
      const b = fields[j]
      const coverage = new Uint8Array(a.levels.length * b.levels.length)
      for (const row of rows) coverage[row[i] * b.levels.length + row[j]] = 1
      if (coverage.includes(0)) throw Error('Missing pair ' + a.key + '/' + b.key)
      pairs += coverage.length
    }
  }
  const patches = rows.map(row =>
    Object.fromEntries(fields.map(({ key, levels }, i) => [key, levels[row[i]]])),
  )
  return { fields, pairs, patches }
}
