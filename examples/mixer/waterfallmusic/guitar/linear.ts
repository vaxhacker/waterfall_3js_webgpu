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
  // Four adjacent outputs share the inner samples of each symmetric pair.
  // Leave room for up to three unused outputs at the end of a short block.
  const input = new Float64Array(2 * m + capacity + 3)
  const even = new Float64Array(m + capacity)
  const odd = new Float64Array(2 * m + capacity + 3)
  const half = new Float64Array(capacity + 3)

  function interpolate(x: Float64Array, frames: number, offset: number) {
    for (let i = 0; i < frames; i += 4) {
      const centre = offset + i
      let a = 0,
        b = 0,
        c = 0,
        d = 0
      let l1 = x[centre + 1]!,
        l2 = x[centre + 2]!,
        l3 = x[centre + 3]!
      let r1 = l1,
        r2 = l2,
        r3 = l3
      // As the pairs move outwards, only the two outer samples are new.
      // Each sum still accumulates taps in the original order.
      for (let j = 0; j < m; j++) {
        const w = taps[j]!,
          left = x[centre - j]!,
          right = x[centre + 4 + j]!
        a += w * (left + r1)
        b += w * (l1 + r2)
        c += w * (l2 + r3)
        d += w * (l3 + right)
        l3 = l2
        l2 = l1
        l1 = left
        r1 = r2
        r2 = r3
        r3 = right
      }
      half[i] = a
      half[i + 1] = b
      half[i + 2] = c
      half[i + 3] = d
    }
  }

  function up(from: Float32Array | Float64Array, start: number, frames: number, to: Float64Array) {
    for (let i = 0; i < frames; i++) input[2 * m + i] = from[start + i]!
    interpolate(input, frames, m)
    for (let i = 0; i < frames; i++) {
      to[2 * i] = input[m + i]!
      to[2 * i + 1] = half[i]!
    }
    input.copyWithin(0, frames, frames + 2 * m)
  }

  function down(from: Float64Array, frames: number, to: Float32Array | Float64Array, start: number) {
    for (let i = 0; i < frames; i++) {
      even[m + i] = from[2 * i]!
      odd[2 * m + i] = from[2 * i + 1]!
    }
    interpolate(odd, frames, m - 1)
    for (let i = 0; i < frames; i++) to[start + i] = 0.5 * (even[i]! + half[i]!)
    even.copyWithin(0, frames, frames + m)
    odd.copyWithin(0, frames, frames + 2 * m)
  }
  return { up, down }
}
