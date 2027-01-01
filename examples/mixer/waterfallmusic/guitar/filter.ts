// State-variable sections keep the integrator history when a control moves.
// The shelf gain is its asymptote. A bell has unity gain at both ends.
export function rigFilter(rate: number) {
  const slew = -Math.expm1(-1 / (0.005 * rate))
  const db = (level: number) => 10 ** (level / 20)
  function smooth() {
    let current = 0,
      target = 0,
      first = true
    return {
      set(value: number) {
        target = value
        if (first) current = value
        first = false
      },
      tick() {
        current += slew * (target - current)
        return current
      },
      get settled() {
        return current === target
      },
    }
  }
  function section(kind: 'low' | 'high' | 'band' | 'peak' | 'bass' | 'treble') {
    let s1 = 0,
      s2 = 0
    const freq = smooth(),
      damp = smooth(),
      amplitude = smooth()
    // A rendered patch never moves. Its coefficients are worked out once.
    let moving = true,
      g = 0,
      k = 0,
      a = 0,
      divisor = 1
    function move() {
      g = freq.tick()
      k = damp.tick()
      a = amplitude.tick()
      divisor = 1 + g * (g + k)
      moving = !(freq.settled && damp.settled && amplitude.settled)
    }
    function set(hz: number, q = Math.SQRT1_2, gain = 1) {
      const a = Math.sqrt(gain)
      const shift = kind === 'treble' ? Math.sqrt(a) : kind === 'bass' ? 1 / Math.sqrt(a) : 1
      freq.set(shift * Math.tan(Math.PI * Math.min(0.43, hz / rate)))
      damp.set(1 / (kind === 'peak' ? q * a : q))
      amplitude.set(a)
      moving = true
    }
    function tick(x: number) {
      if (moving) move()
      const v = (s1 + g * (x - s2)) / divisor,
        low = s2 + g * v
      s1 = 2 * v - s1
      s2 = 2 * low - s2
      const band = k * v,
        high = x - low - band
      switch (kind) {
        case 'low':
          return low
        case 'high':
          return high
        case 'band':
          return band
        case 'peak':
          return x + (a * a - 1) * band
        case 'bass':
          return high + a * band + a * a * low
        case 'treble':
          return a * a * high + a * band + low
      }
    }
    return { set, tick }
  }
  return { section, smooth, db }
}
export type RigFilter = ReturnType<typeof rigFilter>
