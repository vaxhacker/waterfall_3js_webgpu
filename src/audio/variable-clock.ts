/** Wide-range stereo sample and hold. At 44 Hz even a handful of sinc
 * lobes would take hundreds of milliseconds. Use two independent causal
 * ten-pole Butterworth banks, with one fixed lookahead for clock jitter.
 * A virtual edge can divide a host frame into two unequal held levels. */
export function variableClock(host: number, delay: number) {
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
    if (!rate) phase = host - hz * .5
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
      const at = frame - delay + .5 - part + jitter * host / rate * (random / 2147483648 - 1)
      const value = code(read(inputL, at), read(inputR, at))
      heldL = value.l
      heldR = value.r
      x += (heldL - x) * part
      y += (heldR - y) * part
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
    capture.clear()
    restore.clear()
    rate = heldL = heldR = 0
  }
  return { tick, clear, get ticks() { return ticks } }
}
