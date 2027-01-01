// Four bars at 120 BPM, 4/4. Inspect the fourth step in the last bar.
export const rate = 48000
export const step = rate / 4
export const cycle = step * 8
export const boundary = cycle * 3 + step * 3
export const fragment = step / 4

export function markers() {
  return [173, 619].map(seed => {
    let state = seed
    return Float64Array.from({ length: 4 * cycle }, () => {
      state = Math.imul(state, 1664525) + 1013904223 | 0
      return state < 0 ? -1 / 32 : 1 / 32
    })
  })
}

// The reference markers have constant magnitude. Normalise the dot product
// against the observed level so attenuated or polarity-inverted signals work.
function match(input, output, at, candidates) {
  const width = 256
  let power = 0
  for (let i = 0; i < width; i++) power += output[at + i] ** 2
  if (!Number.isFinite(power) || power === 0) return null
  let best = null
  for (const [name, offset] of Object.entries(candidates)) {
    for (let slip = -128; slip <= 128; slip++) {
      const source = at + offset + slip
      if (source < 0 || source + width > input.length) continue
      let dot = 0
      for (let i = 0; i < width; i++) dot += input[source + i] * output[at + i]
      const score = 32 * dot / Math.sqrt(power * width)
      if (!best || Math.abs(score) > Math.abs(best.score)) best = { name, slip, score, offset: offset + slip }
    }
  }
  return best && Math.abs(best.score) >= 0.9 ? best : null
}

export function identify(channels) {
  if (!Array.isArray(channels) || channels.length !== 2)
    throw new RangeError('need exactly two channels')
  const results = markers().map((input, side) => {
    const output = channels[side]
    if (!Number.isSafeInteger(output?.length) || output.length < 4 * cycle) throw new RangeError('need four bars of stereo audio')
    const reference = match(input, output, boundary - step / 2, { direct: 0, one: -cycle, two: -2 * cycle })
    if (!reference) return null
    const hits = Array.from({ length: 4 }, (_, repeat) => {
      const t = boundary + repeat * fragment + fragment / 2
      const base = reference.offset - repeat * fragment
      const hit = match(input, output, t, {
        previousTail: base - cycle + step - fragment,
        previousHead: base - cycle,
        currentHead: base,
        recent: base - fragment,
      })
      return hit && { source: hit.name, frames: hit.offset - base, correlation: hit.score }
    })
    return { delay: reference.offset === 0 ? 0 : -reference.offset, hits }
  })
  const all = results.flatMap(result => result?.hits ?? [])
  const source = all.length === 8 && all.every(hit => hit && hit.source === all[0].source)
    ? all[0].source : 'inconclusive'
  return { source, results }
}
