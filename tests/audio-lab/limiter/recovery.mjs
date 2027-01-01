// Offline 48 kHz model of the slow gain stage. All indices refer to latency-aligned audio.
const framesPerMs = 48
const lookahead = 128
const poles = 8

// Keep future samples in descending order of magnitude. Read before inserting
// the current sample so a peak at i affects frames i-128 through i-1.
function futurePeak(input) {
  const peak = new Float64Array(input.length)
  const queue = new Uint32Array(input.length)
  let first = 0, end = 0
  for (let i = input.length - 1; i >= 0; i--) {
    if (!Number.isFinite(input[i])) throw new RangeError('Samples must be finite')
    while (first < end && queue[first] > i + lookahead) first++
    if (first < end) peak[i] = Math.abs(input[queue[first]])
    while (first < end && Math.abs(input[queue[end - 1]]) <= Math.abs(input[i])) end--
    queue[end++] = i
  }
  return peak
}

/** One channel of linear gain reduction. Swap the inputs for the other channel. */
export function recovery(input, opposite = input, { releaseMs = 200, link = 1, drive = 4, transient = 0 } = {}) {
  if (input.length !== opposite.length) throw new RangeError('Channel lengths must match')
  if (!Number.isFinite(releaseMs) || !(releaseMs >= 1 && releaseMs <= 1000)) throw new RangeError('Release must be 1 to 1000 ms')
  if (![link, transient].every(value => Number.isFinite(value) && value >= 0 && value <= 1)) {
    throw new RangeError('Link and transient must be fractions from 0 to 1')
  }
  if (!Number.isFinite(drive) || drive < 0) throw new RangeError('Drive must be a nonnegative linear gain')

  const own = futurePeak(input)
  const other = input === opposite ? own : futurePeak(opposite)
  const gain = new Float64Array(input.length)
  const winner = new Int8Array(input.length)
  const envelope = new Float64Array(poles)
  const coefficients = (startMs, endMs) => Float64Array.from({ length: poles }, (_, k) => {
    const timeMs = startMs + (endMs - startMs) * k / (poles - 1)
    return -Math.expm1(-1 / (framesPerMs * timeMs))
  })
  const attack = coefficients(1, 32)
  const release = coefficients(2, releaseMs)
  const mix = 0.5 * transient ** 2
  for (let i = 0; i < input.length; i++) {
    const target = drive * (own[i] + link * Math.max(0, other[i] - own[i]))
    let maximum = 1
    winner[i] = -1
    for (let k = 0; k < poles; k++) {
      const delta = target - envelope[k]
      envelope[k] += delta * (delta > 0 ? attack[k] : release[k])
      if (envelope[k] > maximum) {
        maximum = envelope[k]
        winner[i] = k
      }
    }
    gain[i] = mix + (1 - mix) / maximum
  }
  return { gain, winner }
}

/** A continuous 3 kHz carrier with a brief change in level. */
export function burst(durationMs, peakDb = -6, tailMs = 160) {
  const start = 200 * framesPerMs
  const drop = start + Math.round(durationMs * framesPerMs)
  const quiet = 10 ** (-36 / 20), loud = 10 ** (peakDb / 20)
  const samples = new Float32Array(drop + Math.round(tailMs * framesPerMs))
  for (let i = 0; i < samples.length; i++) {
    const level = i >= start && i < drop ? loud : quiet
    samples[i] = level * Math.sin(i * Math.PI / 8)
  }
  return { samples, drop }
}
