/** Stereo DAT transfer, with independent sample memory per track. A deck
 * shares read-only FIR tables. Each channel owns its word clock. Both advance on
 * empty blocks too, so hard panning cannot move one track out of sync.
 *
 * The format choices follow the PCM-R500 operating instructions. Long
 * play uses a segmented approximation to nonlinear 12-bit PCM. This is
 * an audio transfer model, not a DAT file reader or a tape image codec. */
export function digitalTape(host: number) {
  const clocks = [48000, 44100, 32000]
  const phases = 128, wing = 12, taps = 2 * wing
  // Evaluate a Blackman-windowed sinc at the *capture* instant. A sample
  // hold in front of the quantizer would fold whistles back into the bass.
  // Keep tables outside the sample loop and normalize every phase for DC.
  const kernels: readonly (ArrayLike<number> | undefined)[] = clocks.map(hz => {
    // Native-speed capture writes a delayed word directly. No filtering.
    if (hz === host) return undefined
    const data = new Float64Array(phases * taps)
    const cutoff = Math.min(1, hz / host) * .93
    for (let p = 0; p < phases; p++) {
      let sum = 0
      for (let i = 0; i < taps; i++) {
        const x = i - wing + 1 - p / phases, a = Math.PI * x / wing
        const window = .42 + .5 * Math.cos(a) + .08 * Math.cos(2 * a)
        const h = x ? window * Math.sin(Math.PI * cutoff * x) / (Math.PI * x) : cutoff
        data[p * taps + i] = h
        sum += h
      }
      for (let i = 0; i < taps; i++) data[p * taps + i] = data[p * taps + i]! / sum
    }
    return data
  })
  function word(x: number, lp: boolean) {
    // Eight magnitude segments per polarity. The first 256 steps and the
    // next 256 share unit spacing, then each segment doubles the interval.
    const magnitude = Math.abs(x) * 32768
    const step = lp && magnitude >= 512 ? 1 << Math.min(6, Math.floor(Math.log2(magnitude)) - 8) : 1
    const n = Math.round(x * 32768 / step) * step
    return Math.min(32768 - step, Math.max(-32768, n)) / 32768
  }
  function stream() {
    const line = new Float64Array(32), words = new Float64Array(16)
    let cursor = 0, index = 0, phase = 0, format = -1, hz = host, delay = 8
    function set(mode: number) {
      phase = index = cursor = 0
      words.fill(0)
      line.fill(0)
      format = mode
      hz = clocks[mode] ?? host
      // Two recorded samples on the far side of the cubic read head must
      // already exist. The dry copy is delayed by the same whole frames.
      delay = hz === host ? 8 : wing + Math.ceil(2 * host / hz)
    }
    function tick(x: number) {
      line[cursor++ & 31] = x
      if (hz === host) return word(line[(cursor - 9) & 31]!, format === 2)
      phase += hz
      while (phase >= host) {
        phase -= host
        const at = cursor - 1 - wing - phase / hz
        const base = Math.floor(at), slot = Math.floor((at - base) * phases) * taps
        const weights = kernels[format]!
        let value = 0
        for (let i = 0; i < taps; i++) value += line[(base - wing + 1 + i) & 31]! * weights[slot + i]!
        words[index++ & 15] = word(value, format === 2)
      }
      const distance = ((delay - wing) * hz - phase) / host
      const n = Math.ceil(distance), k = index - 1 - n, u = n - distance
      const a = words[(k - 1) & 15]!, b = words[k & 15]!, c = words[(k + 1) & 15]!, d = words[(k + 2) & 15]!
      return b + .5 * u * (c - a + u * (2*a - 5*b + 4*c - d + u * (3*(b - c) + d - a)))
    }
    return { tick, set, get delay() { return delay } }
  }
  // Format edits crossfade two independently clocked streams. Retire the
  // first only after the second has enough history for its entire kernel.
  // The analog deck never becomes audible during a DAT clock edit.
  return function channel() {
    let a = stream(), b = stream()
    let current = -1, next = -1, target = -1, priming = 0, warmup = 0, blend = 0
    const step = 1 / (.008 * host)
    const history = (delay: number, mode: number) => delay + wing + Math.ceil(2 * host / clocks[mode]!)
    function set(mode: number) {
      target = mode
      if (current < 0) {
        current = mode
        a.set(current)
        priming = history(a.delay, current)
      }
    }
    function tick(x: number) {
      if (next < 0 && target !== current) {
        next = target
        b.set(next)
        warmup = history(b.delay, next)
      }
      const start = a.tick(x)
      if (priming) priming--
      if (next < 0) return start
      const end = b.tick(x)
      if (warmup-- > 0) return start
      blend += step
      if (blend < 1) return start + blend * (end - start)
      const swap = a
      a = b
      b = swap
      current = next
      next = -1
      blend = 0
      return end
    }
    function dry(line: Float32Array, p: number, mask: number) {
      const x = line[(p - a.delay) & mask]!
      return blend ? x + blend * (line[(p - b.delay) & mask]! - x) : x
    }
    function clear() {
      current = next = target = -1
      priming = blend = 0
    }
    return { tick, dry, set, clear, get ready() { return !priming } }
  }
}
