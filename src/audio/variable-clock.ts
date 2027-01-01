/** Build on the control thread. The clock can sample up to .35 periods
 * into the future at 44 Hz. The remaining lookahead must cover both
 * the fractional read and the leading half of the smoothed step. */
export function clockTable(host: number, delay: number) {
  const wing = Math.min(20, Math.floor((delay - .35 * host / 44 - .5) / 2))
  if (wing < 2) return undefined
  const phases = 128, width = 2 * wing
  const reads = new Float32Array((phases + 1) * width)
  const edges = new Float32Array((phases + 1) * (width + 1))
  // Integrate a windowed sinc at eight times the table resolution. The
  // transition band above .425 cycles/frame keeps the edge below Nyquist.
  const end = wing * phases
  const pulse = new Float64Array(end + 1), area = new Float64Array(end + 1)
  let sum = 0, previous = 0
  for (let i = 0; i <= 8 * end; i++) {
    const a = Math.PI * i / (8 * phases)
    const window = .42 + .5 * Math.cos(a / wing) + .08 * Math.cos(2 * a / wing)
    const v = window * (i ? Math.sin(.85 * a) / a : .85)
    if (i) sum += previous + v
    previous = v
    if (!(i % 8)) {
      pulse[i / 8] = v
      area[i / 8] = sum
    }
  }
  for (let p = 0; p <= phases; p++) {
    const row = p * width
    let weight = 0
    for (let j = 0; j < width; j++) {
      const value = pulse[Math.abs((j + 1 - wing) * phases - p)]!
      reads[row + j] = value
      weight += value
    }
    for (let j = row; j < row + width; j++) reads[j] = reads[j]! / weight
    // The original frame averages the two held samples. Add only the
    // difference to a smooth unit step, so no error integrates into DC.
    for (let j = -wing; j <= wing; j++) {
      const t = j * phases + p - phases / 2
      const smooth = .5 + Math.sign(t) * area[Math.min(end, Math.abs(t))]! / (2 * sum)
      const held = j < 0 ? 0 : j > 0 ? 1 : p / phases
      edges[p * (width + 1) + j + wing] = smooth - held
    }
  }
  return { wing, phases, reads, edges }
}

/** Wide-range stereo sample and hold. At 44 Hz even a handful of sinc
 * lobes would take hundreds of milliseconds. Use two independent causal
 * ten-pole Butterworth banks, with one fixed lookahead for clock jitter.
 * A virtual edge can divide a host frame into two unequal held levels. */
export function variableClock(host: number, delay: number, table?: ReturnType<typeof clockTable>) {
  const wing = table?.wing ?? 0, width = 2 * wing
  const pendingMask = 2 ** Math.ceil(Math.log2(width + 1)) - 1
  const pendingL = new Float64Array(pendingMask + 1), pendingR = new Float64Array(pendingMask + 1)
  const size = 2 ** Math.ceil(Math.log2(delay + .36 * host / 44 + 8)), mask = size - 1
  const inputL = new Float64Array(size), inputR = new Float64Array(size)
  const poles = Float64Array.from({ length: 5 }, (_, i) => 2 * Math.cos((2 * i + 1) * Math.PI / 20))
  function bank() {
    const m = new Float64Array(20), inverse = new Float64Array(5)
    let g = 0, last = 0
    function run(x: number, side: number) {
      for (let i = 0; i < 5; i++) {
        const at = 2 * i + side
        const b = (m[at]! + g * (x - m[at + 1]!)) * inverse[i]!
        x = m[at + 1]! + g * b
        m[at] = 2 * b - m[at]!
        m[at + 1] = 2 * x - m[at + 1]!
      }
      return x
    }
    function tune(edge: number) {
      if (last === edge) return
      last = edge
      g = Math.tan(Math.PI * Math.min(.47, edge / host))
      for (let i = 0; i < 5; i++) inverse[i] = 1 / (1 + g * (g + poles[i]!))
    }
    return { run, tune, clear() { m.fill(0) } }
  }
  const capture = bank(), restore = bank()
  let rate = 0, phase = 0, random = 142756, ticks = 0
  let heldL = 0, heldR = 0, anti = 0, image = 0, fold = 0, raw = 0, jitter = 0
  const slew = -Math.expm1(-1 / (host * .005))
  const output = { l: 0, r: 0 }
  function read(input: Float64Array, at: number) {
    const i = Math.floor(at), t = at - i
    return input[i & mask]! * (1 - t) + input[(i + 1) & mask]! * t
  }
  function tick(
    frame: number, l: number, r: number, hz: number, deviation: number, images: number,
    leak: number, hold: number, drift: number, code: (l: number, r: number) => { l: number, r: number },
  ) {
    const k = rate ? slew : 1
    // Advance the crossing by one wing so that a noncausal step can
    // start now. The input read and output ring compensate this together.
    if (!rate) phase = table ? (host + hz * (wing - .5)) % host : host - hz * .5
    rate += (hz - rate) * k
    anti += (deviation - anti) * k
    image += (images - image) * k
    fold += (leak - fold) * k
    raw += (hold - raw) * k
    jitter += (drift - jitter) * k
    capture.tune(.5 * rate * anti)
    const a = capture.run(l, 0), b = capture.run(r, 10)
    inputL[frame & mask] = a + (l - a) * fold
    inputR[frame & mask] = b + (r - b) * fold

    let x = heldL, y = heldR
    phase += rate
    if (phase >= host) {
      ticks++
      phase -= host
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0
      const part = phase / rate
      const at = frame - delay + wing + .5 - part + jitter * host / rate * (random / 2147483648 - 1)
      let value: { l: number, r: number }
      if (table) {
        const { phases, reads, edges } = table
        const i = Math.floor(at)
        const f = (at - i) * phases, row = Math.min(phases - 1, Math.floor(f)), t = f - row
        // Accumulate around one sample. A constant level exactly on a
        // quantizer boundary must stay there at every fractional phase.
        const baseL = inputL[i & mask]!, baseR = inputR[i & mask]!
        let left = baseL, right = baseR
        for (let j = 0; j < width; j++) {
          const k = row * width + j, index = (i + 1 - wing + j) & mask
          const w = reads[k]! + t * (reads[k + width]! - reads[k]!)
          left += w * (inputL[index]! - baseL)
          right += w * (inputR[index]! - baseR)
        }
        value = code(left, right)
        const dl = value.l - heldL, dr = value.r - heldR
        const p = part * phases, edge = Math.min(phases - 1, Math.floor(p)), blend = p - edge
        for (let j = 0; j <= width; j++) {
          const k = edge * (width + 1) + j, index = (frame + j) & pendingMask
          const w = edges[k]! + blend * (edges[k + width + 1]! - edges[k]!)
          pendingL[index] = pendingL[index]! + dl * w
          pendingR[index] = pendingR[index]! + dr * w
        }
      } else value = code(read(inputL, at), read(inputR, at))
      heldL = value.l
      heldR = value.r
      x += (heldL - x) * part
      y += (heldR - y) * part
    }
    if (table) {
      const head = (frame + wing) & pendingMask, tail = frame & pendingMask
      pendingL[head] = pendingL[head]! + x
      pendingR[head] = pendingR[head]! + y
      x = pendingL[tail]!
      y = pendingR[tail]!
      pendingL[tail] = pendingR[tail] = 0
    }
    restore.tune(.5 * (rate + image * (host - rate)))
    const u = restore.run(x, 0), v = restore.run(y, 10)
    output.l = u + (x - u) * raw
    output.r = v + (y - v) * raw
    return output
  }
  function clear() {
    inputL.fill(0)
    inputR.fill(0)
    pendingL.fill(0)
    pendingR.fill(0)
    capture.clear()
    restore.clear()
    rate = heldL = heldR = 0
  }
  return { tick, clear, get ticks() { return ticks } }
}
