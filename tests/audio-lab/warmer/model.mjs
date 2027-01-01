// Offline fit to dual-mono measurements. All buffers here describe a complete take.
const ceiling = 10 ** (-0.1 / 20)

function timing({ sampleRate = 48000, speed = 100, leadFrames = 0, phaseAware = true }) {
  if (![44100, 48000, 96000].includes(sampleRate)) throw new RangeError('Unmeasured sample rate')
  if (!(speed >= 0 && speed <= 100)) throw new RangeError('Speed must be in [0, 100]')
  if (!Number.isSafeInteger(leadFrames) || leadFrames < 0) throw new RangeError('Invalid silent lead')
  const exponent = speed / 100 - 1
  const attack = Math.floor(0.0012 * sampleRate * 16 ** exponent + 1e-6)
  return {
    attack,
    period: sampleRate === 96000 ? 512 : 256,
    releaseFrames: 0.0312 * sampleRate * 48 ** exponent,
    leadFrames,
    phaseAware,
  }
}

// The fitted region starts 63 frames before the cycle wraps. During the approach
// to a region only its record peaks survive, except at the newest window tap.
function peaks(level, { period, attack, leadFrames, phaseAware }) {
  const ahead = attack + 1
  const offset = (leadFrames % period) + 63
  const visible = new Float64Array(level)
  if (phaseAware) {
    let record = 0
    for (let i = 0; i < level.length; i++) {
      if ((offset + i) % period >= ahead) continue
      if (level[i] < record) visible[i] = 0
      else record = level[i]
    }
  }

  const result = new Float64Array(level.length)
  for (let i = 0; i < level.length; i++) {
    const entering = (offset + i) % period >= period - ahead
    const window = entering ? visible : level
    const end = Math.min(i + ahead, level.length)
    let peak = level[i + ahead] ?? 0
    for (let j = i; j < end; j++) peak = Math.max(peak, window[j])
    result[i] = peak
  }
  return result
}

/** Forward detector on nonnegative magnitudes, useful for isolated timing tests. */
export function detectorTargets(level, options = {}) {
  return peaks(level, timing(options))
}

// Bilinear 15 Hz Butterworth high-pass. Keep the signal signed until detection.
function highPass(sampleRate) {
  const k = Math.tan((Math.PI * 15) / sampleRate)
  const b = 1 / (1 + Math.SQRT2 * k + k * k)
  const a1 = 2 * (k * k - 1) * b
  const a2 = (1 - Math.SQRT2 * k + k * k) * b
  let z1 = 0
  let z2 = 0
  return x => {
    const y = b * x + z1
    z1 = z2 - 2 * b * x - a1 * y
    z2 = b * x - a2 * y
    return y
  }
}

// Two identical first-order sections give a critically damped low-pass.
function smooth(hz, sampleRate) {
  const k = Math.tan((Math.PI * hz) / sampleRate)
  const b = k / (1 + k)
  const pole = (1 - k) / (1 + k)
  let z1 = 0
  let z2 = 0
  return x => {
    const y = b * x + z1
    z1 = b * x + pole * y
    const z = b * y + z2
    z2 = b * y + pole * z
    return z
  }
}

/** Single band, hard knee, flat shelves, unity ceiling, no FAT or Long. Returns aligned mono. */
export function render(input, options = {}) {
  const { sampleRate = 48000, driveDb = 0, release = 1, auto = true } = options
  if (!(release >= 0.25 && release <= 4)) throw new RangeError('Release must be in [0.25, 4]')
  if (!(driveDb >= -24 && driveDb <= 24)) throw new RangeError('Drive must be in [-24, 24] dB')
  const time = timing(options)
  const drive = 2 ** (driveDb / 6)
  const bias = (drive * ceiling) / 1024
  const filter = highPass(sampleRate)
  // A nonzero first sample is already in view during the last part of the silent lead.
  const pad = Math.min(time.leadFrames, time.attack + 1)
  const signal = new Float64Array(input.length + pad)
  for (let i = 0; i < input.length; i++) signal[pad + i] = drive * filter(input[i])
  const target = peaks(signal.map(Math.abs), { ...time, leadFrames: time.leadFrames - pad })
  const slow = smooth(20, sampleRate)
  const fast = smooth(200, sampleRate)
  const attackStep = 1 - 20 ** (-1 / time.attack)
  const releaseFrames = time.releaseFrames * release ** (auto ? 0.75 : 1)
  let envelope = 0

  for (let i = 0; i < signal.length; i++) {
    const peak = target[i]
    let multiplier = 1
    if (auto) {
      // Both filters track the held peak throughout attack and release.
      const s = slow(peak) + bias
      const f = fast(peak) + bias
      multiplier = (1.812 * (s + 0.179 * f)) / (f + 0.179 * s)
    }
    const step = peak > envelope ? attackStep : 1 - 20 ** (-1 / (releaseFrames * multiplier))
    envelope += step * (peak - envelope)
    const gain = Math.min(1, ceiling / (envelope + bias))
    signal[i] = Math.max(-1, Math.min(1, signal[i] * gain))
  }
  return signal.subarray(pad)
}
