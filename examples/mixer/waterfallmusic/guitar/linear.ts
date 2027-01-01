/**
 * Symmetric half-band FIR for parallel paths. Twice the windowed sinc is one
 * at its centre and zero at every other even tap. Store just one half of the
 * odd taps, normalized so both interpolation phases pass a constant exactly.
 * The four-term Blackman-Harris window widens the transition by about four
 * bins on each side. Allow for 20 kHz at 44.1 kHz on the first doubling.
 * Later stages need only the bottom quarter of their input spectrum.
 */
function weights(pairs: number) {
  const taps = new Float64Array(pairs)
  let sum = 0
  for (let j = 0; j < pairs; j++) {
    const k = 2 * j + 1
    const angle = (k * Math.PI) / (2 * pairs)
    const window =
      0.35875 + 0.48829 * Math.cos(angle) + 0.14128 * Math.cos(2 * angle) + 0.01168 * Math.cos(3 * angle)
    const tap = ((j % 2 ? -1 : 1) * window) / k
    taps[j] = tap
    sum += 2 * tap
  }
  for (let j = 0; j < pairs; j++) taps[j] = taps[j]! / sum
  return taps
}

const first = weights(48),
  upper = weights(8)

// One delay of 'pairs' lower-rate samples each way. The second and third
// stages run at twice and four times the first stage's rate respectively.
export function linearLatency(times: number) {
  return 2 * first.length + (times >= 4 ? upper.length : 0) + (times === 8 ? upper.length / 2 : 0)
}

/** One channel. Copy a block into history before writing any result so
 * successive stages can expand and contract the same work buffer in place. */
export function linearBand(capacity: number, base: boolean) {
  const taps = base ? first : upper
  const m = taps.length
  const input = new Float64Array(2 * m + capacity)
  const even = new Float64Array(m + capacity)
  const odd = new Float64Array(2 * m + capacity)

  function up(from: Float32Array | Float64Array, start: number, frames: number, to: Float64Array) {
    for (let i = 0; i < frames; i++) input[2 * m + i] = from[start + i]!
    for (let i = 0; i < frames; i++) {
      const centre = m + i
      let half = 0
      for (let j = 0; j < m; j++) half += taps[j]! * (input[centre - j]! + input[centre + 1 + j]!)
      to[2 * i] = input[centre]!
      to[2 * i + 1] = half
    }
    input.copyWithin(0, frames, frames + 2 * m)
  }

  function down(from: Float64Array, frames: number, to: Float32Array | Float64Array, start: number) {
    for (let i = 0; i < frames; i++) {
      even[m + i] = from[2 * i]!
      odd[2 * m + i] = from[2 * i + 1]!
    }
    for (let i = 0; i < frames; i++) {
      const centre = m + i
      let half = 0
      for (let j = 0; j < m; j++) half += taps[j]! * (odd[centre - 1 - j]! + odd[centre + j]!)
      to[start + i] = 0.5 * (even[i]! + half)
    }
    even.copyWithin(0, frames, frames + m)
    odd.copyWithin(0, frames, frames + 2 * m)
  }
  return { up, down }
}
