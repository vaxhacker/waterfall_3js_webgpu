/** Duration of the finite tap cluster before the two short diffusers. */
export const gateSeconds = (decay: number) => .055 + .072 * decay

/**
 * A finite cluster for every arrival. Two short sparse FIR diffusers scatter
 * the taps into thousands of arrivals. Crossfade fixed read positions on
 * length edits so that a held note does not slide when the gate changes.
 */
export function gatedTank(rate: number, duration: typeof gateSeconds) {
  const count = 96
  const capacity = Math.ceil((duration(12) + .01) * rate) + 1
  const lead = Math.round(.0049 * rate)
  const fade = Math.round(rate * .021), slew = -Math.expm1(-1 / (rate * .021))
  const hp = -Math.expm1(-2 * Math.PI * 84 / rate)
  const out = { l: 0, r: 0 }
  let seed = 3239669
  function roll() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function diffuser(seconds: number, signs: number[]) {
    const n = Math.ceil(seconds * rate), data = new Float64Array(n + 1)
    const delays = Int32Array.from(signs, (_, i) => Math.floor((i + roll()) * n / signs.length))
    let head = 0
    return (x: number) => {
      data[head] = x
      let sum = 0
      for (let i = 0; i < delays.length; i++) {
        const at = head - delays[i]!
        sum += signs[i]! * data[at < 0 ? at + data.length : at]!
      }
      if (++head === data.length) head = 0
      return sum / 3
    }
  }
  function room() {
    const first = diffuser(.0016, [1, 1, -1, 1, -1, 1, 1, -1, 1])
    const second = diffuser(.0027, [1, -1, -1, 1, 1, 1, -1, 1, 1])
    const ring = new Float32Array(capacity)
    const phases = Float64Array.from({ length: count }, (_, i) => (i + roll()) / count)
    const signs = Float64Array.from(phases, () => (roll() < .5 ? -1 : 1) / Math.sqrt(count))
    let low = 0, high = 0, head = 0
    function taps() {
      const delays = new Int32Array(count), weights = new Float64Array(count)
      function set(length: number, rise: number) {
        for (let i = 0; i < count; i++) {
          const t = phases[i]!
          delays[i] = lead + Math.floor(t * length)
          weights[i] = signs[i]! * Math.min(1, t / rise, (1 - t) / .118)
        }
      }
      function read() {
        let sum = 0
        for (let i = 0; i < count; i++) {
          const at = head - delays[i]!
          sum += weights[i]! * ring[at < 0 ? at + capacity : at]!
        }
        return sum
      }
      return { set, read }
    }
    const a = taps(), b = taps()
    function tick(input: number, lp: number, bank: number, mix: number) {
      low += hp * (input - low)
      high += lp * (input - low - high)
      ring[head] = second(first(high))
      const value = bank ? b.read() : a.read()
      const y = mix ? value + mix * ((bank ? a.read() : b.read()) - value) : value
      if (++head === capacity) head = 0
      return y
    }
    return { a, b, tick }
  }
  const left = room(), right = room()
  let length = 0, wanted = 0, rise = 0, attack = 0
  let bank = 0, remaining = 0, lp = 0, target = 0
  function tune(decay: number, dark: number, motion: number) {
    wanted = Math.round(rate * duration(decay))
    attack = .035 + .38 * motion
    target = -Math.expm1(-2 * Math.PI * (10900 - 8300 * dark) / rate)
  }
  function tick(l: number, r: number) {
    if (!remaining && (wanted !== length || attack !== rise)) {
      if (length) {
        remaining = fade
        bank = 1 - bank
      } else lp = target
      length = wanted
      rise = attack
      const next = bank ? 'b' : 'a'
      left[next].set(length, rise)
      right[next].set(length, rise)
    }
    lp += (target - lp) * slew
    const mix = remaining / fade
    out.l = left.tick(.81 * l + .19 * r, lp, bank, mix)
    out.r = right.tick(.81 * r + .19 * l, lp, bank, mix)
    if (remaining) remaining--
    return out
  }
  return { tune, tick }
}
