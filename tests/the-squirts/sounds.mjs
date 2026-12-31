// The sound bank. Seventy-two short sounds, from a kick drum to a modem, all
// computed here and identical on every run. No recordings.
//   render('squelch', { rate: 48000 }) returns { l, r, stop }
// `stop` is the frame where the sound ends. The silence after it shows tails.
import { block, random } from './probes.mjs'

export const fartParts = [
  ['deep', 0, 1.5],
  ['climb', 1.5, 3.3],
  ['fan', 3.3, 4.1],
  ['blast', 4.1, 5.0],
  ['modem', 5.0, 7.4],
]
export function fart({ rate, seed = 1973, seconds = 8.4 }) {
  const n = Math.ceil((rate * seconds) / block) * block,
    l = new Float32Array(n),
    r = new Float32Array(n)
  const rnd = random(seed),
    noise = () => 2 * rnd() - 1
  const reson = () => {
    let a = 0,
      b = 0
    return (x, hz, q) => {
      // state-variable bandpass
      const g = Math.tan((Math.PI * Math.min(hz, rate * 0.45)) / rate),
        k = 1 / q,
        d = 1 / (1 + g * (g + k)),
        v = d * (a + g * (x - b)),
        w = b + g * v
      a = 2 * v - a
      b = 2 * w - b
      return v
    }
  }
  // Lips: an uneven pulse train through three moving throat resonances.
  const throat = [reson(), reson(), reson(), reson()]
  let lip = 0,
    jitter = 1,
    flap = 1
  for (let i = 0; i < 3.3 * rate; i++) {
    const t = i / rate,
      up = Math.max(0, (t - 1.5) / 1.8)
    const hz = (34 + 16 * Math.sin(TAU * 0.7 * t) + 9 * Math.sin(TAU * 5.3 * t)) * 2 ** (4.3 * up ** 1.3)
    lip += (hz * jitter) / rate
    if (lip >= 1) {
      lip -= 1
      jitter = 1 + 0.22 * noise() * (1 - 0.7 * up)
      flap = 0.6 + 0.4 * rnd()
    }
    const buzz = flap * (Math.exp(-9 * lip) - 0.32 * Math.exp(-3 * lip)) + 0.09 * noise() * Math.exp(-6 * lip)
    const f = 2 ** (5.2 * up)
    const wet =
      1.3 * throat[0](buzz, 95 * f, 4) +
      throat[1](buzz, 240 * f, 6) +
      0.7 * throat[2](buzz, 610 * f, 8) +
      0.5 * throat[3](buzz, 1300 * f ** 0.6, 9)
    // Shimmer: detuned octaves that open as it climbs, each one circling the head at its own speed.
    let sl = 0,
      sr = 0
    for (let k = 1; k <= 6; k++) {
      const pan = Math.sin(TAU * (0.31 * k) * t + k),
        tone = Math.sin(TAU * (170 * 2 ** (k * 0.83 + 1.1 * up)) * t + 2.4 * Math.sin(TAU * (4 + k) * t))
      const a = 0.05 * up * (0.6 + 0.4 * Math.sin(TAU * (6.5 + 1.7 * k) * t))
      sl += a * tone * (1 - pan)
      sr += a * tone * (1 + pan)
    }
    const gate = Math.min(1, t * 200) * (0.72 + 0.28 * Math.sin(TAU * (9 + 14 * up) * t)),
      swing = 0.55 * Math.sin(TAU * 0.45 * t),
      body = 0.62 * Math.tanh(2.4 * wet) * gate
    l[i] = body * (1 - swing) + sl
    r[i] = body * (1 + swing) + sr
  }
  // Fan: 28 partials start on one pitch and spread out to 40 Hz and 17 kHz.
  for (let k = 0; k < 28; k++) {
    const to = 40 * (17000 / 40) ** (k / 27),
      pan = (k / 27) * 2 - 1
    let ph = rnd()
    for (let i = Math.floor(3.3 * rate); i < 4.1 * rate; i++) {
      const u = (i / rate - 3.3) / 0.8,
        hz = 900 * (to / 900) ** (u ** 1.5)
      if (hz > rate * 0.45) break
      ph += hz / rate
      const a = 0.045 * Math.min(1, u * 40) * (0.7 + 0.3 * Math.sin(TAU * (11 + k) * u)),
        x = a * Math.sin(TAU * ph)
      l[i] += x * (1 - pan * u)
      r[i] += x * (1 + pan * u)
    }
  }
  // Blast: a boom, a crack and wet debris thrown left and right.
  const debris = Array.from({ length: 34 }, () => ({
    at: 4.12 + 0.75 * rnd() ** 1.6,
    hz: 120 * 2 ** (6 * rnd()),
    pan: noise(),
    a: 0.25 + 0.5 * rnd(),
    f: reson(),
  }))
  let lowL = 0,
    lowR = 0,
    boom = 0
  for (let i = Math.floor(4.1 * rate); i < 5.0 * rate; i++) {
    const t = i / rate - 4.1,
      fade = Math.min(1, (0.9 - t) * 30)
    boom += (38 + 150 * Math.exp(-16 * t)) / rate
    lowL += (0.04 + 0.6 * Math.exp(-9 * t)) * (noise() - lowL)
    lowR += (0.04 + 0.6 * Math.exp(-9 * t)) * (noise() - lowR)
    let a = 0.8 * Math.sin(TAU * boom) * Math.exp(-4.5 * t),
      b = a
    a += 1.1 * lowL * Math.exp(-4 * t)
    b += 1.1 * lowR * Math.exp(-4 * t)
    for (const d of debris) {
      const s = t + 4.1 - d.at
      if (s < 0 || s > 0.12) continue
      const x = d.a * d.f(noise() * Math.exp(-45 * s), d.hz * (1 + 3 * s), 7)
      a += x * (1 - d.pan)
      b += x * (1 + d.pan)
    }
    l[i] += 0.85 * Math.tanh(1.2 * a) * fade
    r[i] += 0.85 * Math.tanh(1.2 * b) * fade
  }
  // Modem: answer tone with phase flips, two-way FSK, then scrambled QPSK at 2400 baud on 1800 Hz.
  let ca = 0,
    cb = 0,
    bit = 0,
    pa = 0,
    pb = 0,
    I = 1,
    Q = 1,
    x1 = 0,
    y1 = 0,
    shift = 0x1ffff
  const scramble = () => {
    const b = ((shift >> 16) ^ (shift >> 13)) & 1
    shift = ((shift << 1) | b) & 0x1ffff
    return b
  }
  for (let i = Math.floor(5 * rate); i < 7.4 * rate; i++) {
    const t = i / rate - 5,
      edge = Math.min(1, t * 300, (2.4 - t) * 300)
    let a = 0,
      b = 0
    if (t < 0.7) {
      const flip = Math.floor(t / 0.2) & 1 ? -1 : 1,
        x = 0.3 * flip * Math.sin(TAU * 2100 * t) * (1 + 0.2 * Math.sin(TAU * 15 * t))
      a = b = x
    } else if (t < 1.4) {
      bit += 300 / rate
      if (bit >= 1) {
        bit -= 1
        pa = scramble()
        pb = scramble()
      }
      ca += (pa ? 1270 : 1070) / rate
      cb += (pb ? 2225 : 2025) / rate
      a = 0.27 * Math.sin(TAU * ca) + 0.1 * Math.sin(TAU * cb)
      b = 0.27 * Math.sin(TAU * cb) + 0.1 * Math.sin(TAU * ca)
    } else {
      bit += 2400 / rate
      if (bit >= 1) {
        bit -= 1
        I = scramble() ? 1 : -1
        Q = scramble() ? 1 : -1
      }
      const c = 1 - Math.exp((-TAU * 1300) / rate)
      x1 += c * (I - x1)
      y1 += c * (Q - y1)
      const p = TAU * 1800 * t
      a = 0.3 * (x1 * Math.cos(p) - y1 * Math.sin(p)) + 0.03 * noise()
      b = 0.3 * (x1 * Math.cos(p + 0.6) - y1 * Math.sin(p + 0.6)) + 0.03 * noise()
    }
    l[i] += a * edge
    r[i] += b * edge
  }
  let peak = 0
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]))
  const g = 0.7 / peak
  for (let i = 0; i < n; i++) {
    l[i] *= g
    r[i] *= g
  }
  return { l, r, stop: Math.ceil(7.4 * rate) }
}

const TAU = 2 * Math.PI,
  { sin, exp, tanh, min, max, floor, abs, PI } = Math

// Small parts that every sound shares.
function kit(rate, seed) {
  const rnd = random(seed),
    noise = () => 2 * rnd() - 1
  const svf = () => {
    let a = 0,
      b = 0
    const o = { lp: 0, bp: 0, hp: 0 }
    return (x, hz, q = 0.7) => {
      const g = Math.tan((PI * min(max(hz, 5), rate * 0.45)) / rate),
        k = 1 / q,
        d = 1 / (1 + g * (g + k)),
        v = d * (a + g * (x - b)),
        w = b + g * v
      a = 2 * v - a
      b = 2 * w - b
      o.lp = w
      o.bp = k * v
      o.hp = x - k * v - w
      return o
    }
  }
  const pole = hz => {
    let y = 0
    const c = 1 - exp((-TAU * hz) / rate)
    return x => (y += c * (x - y))
  }
  // Band-limited saw and pulse, so that aliasing in a result belongs to the plugin and not to the probe.
  const blep = (t, d) => {
    if (t < d) {
      const u = t / d
      return u + u - u * u - 1
    }
    if (t <= 1 - d) return 0
    const u = (t - 1) / d
    return u * u + u + u + 1
  }
  const saw =
    (p = 0) =>
    hz => {
      const d = hz / rate
      p += d
      p -= floor(p)
      return 2 * p - 1 - blep(p, d)
    }
  const pulse =
    (p = 0) =>
    (hz, w = 0.5) => {
      const d = hz / rate
      p += d
      p -= floor(p)
      let q = p + 1 - w
      q -= floor(q)
      return (p < w ? 1 : -1) + blep(p, d) - blep(q, d)
    }
  const osc =
    (p = 0) =>
    hz => {
      p += hz / rate
      p -= floor(p)
      return sin(TAU * p)
    }
  const pink = () => {
    let a = 0,
      b = 0,
      c = 0
    return () => {
      const w = noise()
      a = 0.99765 * a + w * 0.099046
      b = 0.963 * b + w * 0.2965164
      c = 0.57 * c + w * 1.0526913
      return (a + b + c + w * 0.1848) * 0.22
    }
  }
  return { rate, rnd, noise, svf, pole, saw, pulse, osc, pink }
}
const midi = k => 440 * 2 ** ((k - 69) / 12)

// Each entry: [family, seconds of sound, maker]. The maker gets the kit and returns t => x or t => [l, r].
const defs = {
  // body: farts, squirts and other wet things
  rumbler: [
    'body',
    2.4,
    k => {
      const f = [k.svf(), k.svf(), k.svf()]
      let p = 0,
        j = 1
      return t => {
        p += ((27 + 9 * sin(TAU * 1.3 * t)) * j) / k.rate
        if (p >= 1) {
          p -= 1
          j = 1 + 0.35 * k.noise()
        }
        const x = exp(-7 * p) - 0.3 * exp(-2 * p) + 0.05 * k.noise()
        return tanh(2.2 * (1.4 * f[0](x, 70, 3).bp + f[1](x, 180, 4).bp + 0.4 * f[2](x, 420, 5).bp))
      }
    },
  ],
  squeaker: [
    'body',
    1.6,
    k => {
      const f = [k.svf(), k.svf()]
      let p = 0
      return t => {
        const u = t / 1.6
        p += (310 * 2 ** (1.6 * u + 0.25 * sin(TAU * 17 * t) + 0.12 * k.noise())) / k.rate
        p -= floor(p)
        const x = p < 0.16 + 0.1 * sin(TAU * 7 * t) ? 1 : -0.2
        return 0.8 * f[0](x, 900 + 1700 * u, 5).bp + 0.5 * f[1](x, 3100, 7).bp
      }
    },
  ],
  sputter: [
    'body',
    2.2,
    k => {
      const f = [k.svf(), k.svf()]
      let left = 0,
        a = 0,
        e = 0,
        hz = 200
      return () => {
        if (--left < 0) {
          left = (0.012 + 0.11 * k.rnd() ** 2) * k.rate
          a = 0.3 + 0.7 * k.rnd()
          e = 1
          hz = 90 + 500 * k.rnd()
        }
        e *= exp(-1 / (0.011 * k.rate))
        const x = a * e * (0.7 + 0.5 * k.noise())
        return tanh(3 * (f[0](x, hz, 4).bp + 0.6 * f[1](x, hz * 3.1, 5).bp))
      }
    },
  ],
  squelch: [
    'body',
    2,
    k => {
      const f = k.svf(),
        g = k.svf()
      return t => {
        const e = (t * 2.7) % 1,
          x = k.noise() * exp(-5 * e) * min(1, e * 30)
        const c = 260 + 2600 * abs(sin(PI * e)) ** 2
        return 1.5 * f(x, c, 9).bp + 0.7 * g(x, c * 2.3, 12).bp
      }
    },
  ],
  shart: [
    'body',
    1.9,
    k => {
      const f = [k.svf(), k.svf(), k.svf()]
      let p = 0
      return t => {
        const blow = t < 0.6 ? 0 : t < 1.2 ? exp(-3 * (t - 0.6)) : 0
        p += ((52 + 40 * min(1, t)) * (1 + 0.3 * k.noise() * 0.2)) / k.rate
        p -= floor(p)
        const a = t < 0.6 ? exp(-8 * p) : 0
        const w = k.noise()
        const l = f[0](a + 0.1 * w, 160, 4).bp + blow * f[1](w, 500 + 5200 * (t - 0.6), 1.6).bp * 1.6,
          r = l * 0.7 + blow * f[2](k.noise(), 900, 2).bp
        return [tanh(2 * l), tanh(2 * r)]
      }
    },
  ],
  flush: [
    'body',
    3.4,
    k => {
      const f = [k.svf(), k.svf(), k.svf(), k.svf()],
        g = k.pink()
      return t => {
        const u = t / 3.4,
          x = g() * min(1, t * 5) * (u < 0.75 ? 1 : exp(-14 * (u - 0.75)))
        const gulp = u > 0.68 ? sin(TAU * (90 + 60 * sin(TAU * 7 * t)) * t) * exp(-9 * (u - 0.68)) * 0.4 : 0
        const s = sin(TAU * 1.6 * t)
        return [
          f[0](x, 420 + 300 * s, 2).bp * 2 + f[1](x, 2400 - 1500 * u, 1.3).bp + gulp,
          f[2](x, 420 - 300 * s, 2).bp * 2 + f[3](x, 2100 - 1200 * u, 1.3).bp + gulp,
        ]
      }
    },
  ],
  mudpot: [
    'body',
    2.6,
    k => {
      let left = 0,
        a = 0,
        age = 0,
        hz = 100
      return () => {
        if (--left < 0) {
          left = (0.05 + 0.3 * k.rnd()) * k.rate
          age = 0
          a = 0.4 + 0.5 * k.rnd()
          hz = 70 + 160 * k.rnd()
        }
        const s = age++ / k.rate
        return a * sin(TAU * hz * (s + 2.6 * s * s)) * exp(-15 * s) * min(1, s * 400)
      }
    },
  ],
  // slap: impacts from the Jog bank and beyond
  bleep: [
    'slap',
    1.5,
    () => t => {
      const g = ((t * 4) % 1) / 4
      return 0.48 * sin(TAU * 1139 * t) * sin(PI * min(1, g * 11)) ** 2
    },
  ],
  blam: [
    'slap',
    1.5,
    k => t => {
      const g = ((t * 2) % 1) / 2
      return exp(-g * 26) * (0.41 * k.noise() + 0.47 * sin(TAU * 129 * g))
    },
  ],
  kapow: [
    'slap',
    1.5,
    k => t => {
      const g = ((t * 2) % 1) / 2
      return exp(-g * 22) * (0.34 * k.noise() + 0.5 * sin(48 * (1 - exp(-g * 72))))
    },
  ],
  zipzap: [
    'slap',
    1.6,
    k => {
      const o = k.osc()
      return t => 0.47 * o(35 * 2 ** (4.3 + 4.3 * sin((TAU * t) / 0.8)))
    },
  ],
  faceslap: [
    'slap',
    1.5,
    k => {
      const f = k.svf()
      return t => {
        const g = ((t * 3) % 1) / 3
        return exp(-g * 90) * (0.6 * f(k.noise(), 900, 0.7).hp + 0.3 * sin(TAU * 840 * g))
      }
    },
  ],
  mudslap: [
    'slap',
    1.5,
    k => {
      const f = k.pole(500)
      return t => {
        const g = ((t * 3) % 1) / 3
        return exp(-g * 29) * (1.5 * f(k.noise()) + 0.45 * sin(TAU * 98 * g))
      }
    },
  ],
  glassbreak: [
    'slap',
    1.8,
    k => {
      const m = Array.from({ length: 26 }, () => [
        1800 * 2 ** (3 * k.rnd()),
        0.02 + 0.25 * k.rnd() ** 2,
        0.18 * k.rnd(),
        k.noise(),
      ])
      return t => {
        let l = 0.5 * k.noise() * exp(-60 * t),
          r = l
        for (const [hz, a, d, p] of m) {
          const s = t - a
          if (s < 0) continue
          const x = d * sin(TAU * hz * s) * exp(-(9 + hz / 900) * s)
          l += x * (1 - p)
          r += x * (1 + p)
        }
        return [l, r]
      }
    },
  ],
  // drum: one of each plus a break
  kick: [
    'drum',
    2,
    k => t => {
      const g = ((t * 2) % 1) / 2
      return 0.85 * sin(TAU * (48 * g + 7.5 * (1 - exp(-32 * g)))) * exp(-7 * g) + 0.3 * k.noise() * exp(-420 * g)
    },
  ],
  sub808: [
    'drum',
    2.4,
    () => t => {
      const g = t % 1.2
      return 0.85 * sin(TAU * (41 * g + 2.2 * (1 - exp(-20 * g)))) * exp(-2.3 * g) * min(1, g * 600)
    },
  ],
  snare: [
    'drum',
    2,
    k => {
      const f = k.svf()
      return t => {
        const g = ((t * 2) % 1) / 2
        return (
          0.45 * (sin(TAU * 186 * g) + 0.6 * sin(TAU * 331 * g)) * exp(-19 * g) +
          0.55 * f(k.noise(), 1500, 0.8).hp * exp(-13 * g)
        )
      }
    },
  ],
  clap: [
    'drum',
    2,
    k => {
      const f = k.svf()
      return t => {
        const g = ((t * 2) % 1) / 2
        let e = 0
        for (const a of [0, 0.011, 0.022]) if (g >= a) e = max(e, exp(-150 * (g - a)))
        if (g > 0.031) e = max(e, 0.7 * exp(-14 * (g - 0.031)))
        return 1.4 * f(k.noise(), 1150, 1.6).bp * e
      }
    },
  ],
  hats: [
    'drum',
    2,
    k => {
      const o = [2.31, 3.16, 4.42, 5.13, 6.71, 8.09].map(() => k.pulse()),
        f = k.svf()
      return t => {
        const s = floor(t * 8),
          g = t - s / 8
        let x = 0
        o.forEach((q, i) => {
          x += q((1230 * [2.31, 3.16, 4.42, 5.13, 6.71, 8.09][i]) / 2.31)
        })
        return 0.16 * f(x + 1.2 * k.noise(), 7200, 0.8).hp * exp(-(s % 4 === 3 ? 7 : 46) * g)
      }
    },
  ],
  cymbal: [
    'drum',
    2.6,
    k => {
      const m = Array.from({ length: 34 }, () => [340 * 2 ** (5.2 * k.rnd()), k.rnd() * 6, k.noise()]),
        f = k.svf()
      return t => {
        let l = 0,
          r = 0
        for (const [hz, p, a] of m) {
          const x = sin(TAU * hz * t + p) * exp(-(1 + hz / 5200) * t)
          l += x * (1 - 0.6 * a)
          r += x * (1 + 0.6 * a)
        }
        const n = 0.35 * f(k.noise(), 5200, 0.7).hp * exp(-2.2 * t)
        return [0.055 * l + n, 0.055 * r + n * 0.9]
      }
    },
  ],
  toms: [
    'drum',
    2,
    k => t => {
      const s = floor(t * 4),
        g = t - s / 4,
        hz = [165, 128, 98, 74][s % 4]
      return 0.7 * sin(TAU * (hz * g + 1.2 * (1 - exp(-26 * g)))) * exp(-9 * g) + 0.2 * k.noise() * exp(-160 * g)
    },
  ],
  rimshot: [
    'drum',
    1.5,
    k => t => {
      const g = ((t * 3) % 1) / 3
      return (0.5 * sin(TAU * 1720 * g) + 0.4 * sin(TAU * 480 * g) + 0.2 * k.noise()) * exp(-120 * g)
    },
  ],
  breakbeat: [
    'drum',
    3.43,
    k => {
      const f = k.svf(),
        h = k.svf(),
        step = 60 / 140 / 4,
        K = [0, 2, 10, 11, 16, 18, 26, 27],
        S = [4, 7, 9, 12, 15, 20, 23, 25, 28]
      const last = (list, t) => {
        let a = 9
        for (const s of list) if (t >= s * step) a = t - s * step
        return a
      }
      return t => {
        const a = last(K, t),
          b = last(S, t),
          c = t % (2 * step),
          w = k.noise()
        const room = 0.05 * f(w, 700, 0.8).bp
        return tanh(
          1.2 *
            (0.7 * sin(TAU * (55 * a + 3 * (1 - exp(-30 * a)))) * exp(-9 * a) +
              (0.33 * sin(TAU * 201 * b) + 0.45 * w) * exp(-17 * b) +
              0.22 * h(w, 6800, 0.8).hp * exp(-38 * c) +
              room),
        )
      }
    },
  ],
  // tone: pitched instruments
  subbass: [
    'tone',
    2,
    k => {
      const o = k.osc()
      return t =>
        0.7 * o(midi([28, 28, 31, 33][floor(t * 2) % 4])) * min(1, ((t * 2) % 1) * 40, (1 - ((t * 2) % 1)) * 40)
    },
  ],
  acid: [
    'tone',
    2.4,
    k => {
      const o = k.saw(),
        f = k.svf(),
        g = k.svf()
      return t => {
        const s = floor(t * 8),
          e = t * 8 - s,
          x = o(midi([33, 33, 45, 36, 33, 48, 40, 31][s % 8])),
          c = 170 + 3200 * exp(-4.2 * e) * (0.5 + 0.5 * sin((TAU * t) / 2.4))
        return tanh(1.3 * g(f(x, c, 6).lp, c, 0.8).lp) * 0.7 * min(1, (1 - e) * 20)
      }
    },
  ],
  supersaw: [
    'tone',
    2.2,
    k => {
      const v = [57, 61, 64, 69].flatMap(n =>
        [-0.11, -0.06, 0, 0.05, 0.1].map((d, i) => [k.saw(k.rnd()), midi(n + d), (i - 2) / 2.4]),
      )
      return t => {
        let l = 0,
          r = 0
        for (const [o, hz, p] of v) {
          const x = o(hz)
          l += x * (1 - p)
          r += x * (1 + p)
        }
        const e = 0.05 * min(1, t * 20, (2.2 - t) * 10)
        return [l * e, r * e]
      }
    },
  ],
  organ: [
    'tone',
    2,
    () => t => {
      let x = 0
      for (const n of [48, 60, 64, 67])
        for (const [h, a] of [
          [0.5, 0.8],
          [1, 1],
          [1.5, 0.6],
          [2, 0.6],
          [3, 0.3],
          [4, 0.35],
          [6, 0.2],
          [8, 0.25],
        ])
          x += a * sin(TAU * midi(n) * h * t)
      return 0.055 * x * min(1, t * 90, (2 - t) * 90)
    },
  ],
  piano: [
    'tone',
    2.6,
    k => {
      const ns = [
          [0, 48],
          [0, 55],
          [0, 64],
          [1.2, 43],
          [1.2, 59],
          [1.2, 67],
        ],
        ph = Array.from({ length: 90 }, () => k.rnd() * 6)
      return t => {
        let l = 0,
          r = 0
        ns.forEach(([at, n], j) => {
          const s = t - at
          if (s < 0) return
          const f = midi(n)
          for (let h = 1; h <= 14; h++) {
            const hz = f * h * Math.sqrt(1 + 0.0004 * h * h)
            if (hz > k.rate * 0.42) break
            const x = (sin(TAU * hz * s + ph[j * 14 + h]) * exp(-(0.9 + 0.55 * h) * s)) / h ** 1.1
            const p = (n - 55) / 40
            l += x * (1 - p)
            r += x * (1 + p)
          }
          const c = 0.25 * k.noise() * exp(-190 * s)
          l += c
          r += c
        })
        return [0.2 * l * min(1, t * 900), 0.2 * r * min(1, t * 900)]
      }
    },
  ],
  rhodes: [
    'tone',
    2.4,
    () => t => {
      let x = 0
      for (const [at, n] of [
        [0, 50],
        [0, 57],
        [0, 65],
        [1.2, 55],
        [1.2, 62],
        [1.2, 71],
      ]) {
        const s = t - at
        if (s < 0) continue
        const f = midi(n)
        x +=
          sin(TAU * f * s + 1.7 * exp(-3 * s) * sin(TAU * f * s) + 0.5 * exp(-24 * s) * sin(TAU * f * 14 * s)) *
          exp(-1.6 * s) *
          min(1, s * 700)
      }
      const p = 0.3 * sin(TAU * 4.6 * t)
      return [0.2 * x * (1 + p), 0.2 * x * (1 - p)]
    },
  ],
  bell: [
    'tone',
    2.6,
    () => t => {
      let l = 0,
        r = 0
      ;[
        [0.5, 1, 0.5],
        [1, 0.8, 0.9],
        [1.19, 0.7, 1.3],
        [1.5, 0.5, 1.7],
        [2, 0.7, 1.9],
        [2.74, 0.45, 3],
        [3, 0.3, 3.4],
        [4.07, 0.25, 4.6],
        [5.43, 0.2, 7],
      ].forEach(([h, a, d], i) => {
        const x = a * sin(TAU * 440 * h * t) * exp(-d * t)
        if (i & 1) {
          l += x
          r += 0.6 * x
        } else {
          l += 0.6 * x
          r += x
        }
      })
      return [0.24 * l, 0.24 * r]
    },
  ],
  pluck: [
    'tone',
    2.4,
    k => {
      const line = new Float64Array(8192)
      let at = 0,
        n = 0,
        y = 0,
        last = -1
      return t => {
        const s = floor(t * 4)
        if (s !== last) {
          last = s
          n = k.rate / midi([52, 59, 64, 67, 71, 67, 64, 59][s % 8])
          for (let i = 0; i < n + 2; i++) line[(at - i + 8192) % 8192] = k.noise()
        }
        const p = at - n + 8192,
          a = floor(p),
          f = p - a,
          x = line[a % 8192] * (1 - f) + line[(a + 1) % 8192] * f
        y += 0.62 * (x - y)
        at = (at + 1) % 8192
        line[at] = 0.996 * y
        return 0.6 * y
      }
    },
  ],
  guitarstab: [
    'tone',
    2,
    k => {
      const o = [40, 47, 52].map(n => [k.saw(k.rnd()), midi(n)]),
        f = k.svf(),
        g = k.svf()
      return t => {
        const e = (t * 2) % 1
        let x = 0
        for (const [q, hz] of o) x += q(hz)
        return 0.5 * f(g(tanh(4 * x) * exp(-(e > 0.4 ? 40 : 1.5) * (e > 0.4 ? e - 0.4 : e)), 95, 0.7).hp, 4300, 0.9).lp
      }
    },
  ],
  strings: [
    'tone',
    2.6,
    k => {
      const v = [48, 55, 60, 64, 72].flatMap((n, i) =>
          [0, 1].map(j => [k.saw(k.rnd()), midi(n), 4.8 + 0.5 * k.rnd(), k.rnd() * 6, ((i - 2) / 3) * (j ? 1 : -1)]),
        ),
        a = k.svf(),
        b = k.svf()
      return t => {
        let l = 0,
          r = 0
        for (const [o, hz, w, p, q] of v) {
          const x = o(hz * (1 + 0.005 * sin(TAU * w * t + p)))
          l += x * (1 - q)
          r += x * (1 + q)
        }
        const e = 0.09 * sin((PI * t) / 2.6)
        return [e * a(l, 3200, 0.7).lp, e * b(r, 3200, 0.7).lp]
      }
    },
  ],
  brass: [
    'tone',
    2,
    k => {
      const o = [46, 53, 58, 62].map(n => [k.saw(k.rnd()), midi(n)]),
        f = k.svf()
      return t => {
        const e = (t * 1.5) % 1,
          a = min(1, e * 14) * min(1, (1 - e) * 8)
        let x = 0
        for (const [q, hz] of o) x += q(hz * (1 - 0.02 * exp(-30 * e)))
        return 0.26 * f(x, 300 + 3600 * a * (0.6 + 0.4 * exp(-5 * e)), 0.9).lp * a
      }
    },
  ],
  flute: [
    'tone',
    2,
    k => {
      const o = k.osc(),
        p = k.osc(),
        f = k.svf()
      return t => {
        const hz = midi([72, 76, 79, 84][floor(t * 2) % 4]) * (1 + 0.006 * sin(TAU * 5.2 * t))
        return 0.42 * o(hz) + 0.08 * p(2 * hz) + 0.18 * f(k.noise(), hz * 1.9, 2.5).bp
      }
    },
  ],
  fmgrowl: [
    'tone',
    2.2,
    () => t => {
      const f = 55
      return (
        0.55 * sin(TAU * f * t + (4 + 3.6 * sin(TAU * 3 * t)) * sin(TAU * f * 2.01 * t + 1.4 * sin(TAU * f * 0.5 * t)))
      )
    },
  ],
  wavetable: [
    'tone',
    2.2,
    () => t => {
      let x = 0
      const u = t / 2.2
      for (let h = 1; h <= 48; h++) x += sin(TAU * 82.4 * h * t) * exp(-((h - 1 - 40 * u) ** 2) / 26)
      return 0.3 * x + 0.3 * sin(TAU * 82.4 * t)
    },
  ],
  // voice: throat, sibilance, crowd
  vowels: [
    'voice',
    2.5,
    k => {
      const F = [
          [730, 1090, 2440],
          [270, 2290, 3010],
          [300, 870, 2240],
          [530, 1840, 2480],
          [570, 840, 2410],
        ],
        o = k.pulse(),
        f = [k.svf(), k.svf(), k.svf()]
      return t => {
        const s = min(4, floor(t * 2)),
          e = t * 2 - s,
          a = F[s],
          b = F[min(4, s + 1)],
          u = max(0, e * 4 - 3),
          x = o(118 * (1 + 0.012 * sin(TAU * 5 * t) - 0.05 * e), 0.12)
        let y = 0
        for (let i = 0; i < 3; i++) y += [1, 0.6, 0.35][i] * f[i](x, a[i] + (b[i] - a[i]) * u, 9).bp
        return 1.3 * y * min(1, e * 15, (1 - e) * 15)
      }
    },
  ],
  speech: [
    'voice',
    2.6,
    k => {
      const o = k.pulse(),
        f = [k.svf(), k.svf(), k.svf(), k.svf()],
        syl = [
          [0, 's'],
          [0.13, 'e'],
          [0.3, 'k'],
          [0.36, 'a'],
          [0.6, 's'],
          [0.74, 'u'],
          [0.95, 't'],
          [1, 'i'],
          [1.2, 'sh'],
          [1.36, 'o'],
          [1.6, 'p'],
          [1.65, 'a'],
          [1.9, 'f'],
          [2.02, 'e'],
          [2.2, 's'],
        ],
        V = {
          e: [530, 1840, 2480],
          a: [730, 1090, 2440],
          u: [300, 870, 2240],
          i: [270, 2290, 3010],
          o: [570, 840, 2410],
        }
      return t => {
        let c = 's',
          g = 0
        for (const [a, s] of syl)
          if (t >= a) {
            c = s
            g = t - a
          }
        const n = k.noise()
        if (V[c]) {
          const x = o(140 - 22 * t + 9 * sin(TAU * 1.1 * t), 0.14)
          return (
            1.2 *
            min(1, g * 40) *
            (f[0](x, V[c][0], 8).bp + 0.6 * f[1](x, V[c][1], 9).bp + 0.3 * f[2](x, V[c][2], 9).bp)
          )
        }
        if (c === 's' || c === 'sh' || c === 'f')
          return (
            (c === 'f' ? 0.2 : 0.55) *
            f[3](n, c === 's' ? 7400 : c === 'sh' ? 3100 : 5000, c === 'f' ? 0.5 : 1.8).bp *
            min(1, g * 60)
          )
        return n * 0.6 * exp(-g * 130) * (c === 'p' ? 0.6 : 1)
      }
    },
  ],
  esses: [
    'voice',
    1.6,
    k => {
      const f = k.svf()
      return t => {
        const e = (t * 4) % 1
        return 0.7 * f(k.noise(), 6900 + 1300 * sin(TAU * t), 1.4).bp * sin(PI * e)
      }
    },
  ],
  plosives: [
    'voice',
    1.6,
    k => {
      const f = k.svf()
      return t => {
        const g = ((t * 4) % 1) / 4
        return (
          0.8 * sin(TAU * (34 * g + 0.6 * (1 - exp(-50 * g)))) * exp(-26 * g) +
          0.5 * f(k.noise(), 1400, 0.8).bp * exp(-140 * g)
        )
      }
    },
  ],
  choir: [
    'voice',
    2.8,
    k => {
      const v = [55, 59, 62, 67, 71].flatMap(n =>
          [0, 1, 2].map(() => [
            k.saw(k.rnd()),
            midi(n) * (1 + 0.004 * k.noise()),
            4.6 + k.rnd(),
            k.rnd() * 6,
            k.noise() * 0.8,
          ]),
        ),
        a = [0, 1, 2, 3].map(() => k.svf())
      return t => {
        let l = 0,
          r = 0
        for (const [o, hz, w, p, q] of v) {
          const x = o(hz * (1 + 0.006 * sin(TAU * w * t + p)))
          l += x * (1 - q)
          r += x * (1 + q)
        }
        const e = 0.11 * sin((PI * t) / 2.8)
        return [
          e * (a[0](l, 640, 5).bp + 0.6 * a[1](l, 1080, 6).bp),
          e * (a[2](r, 640, 5).bp + 0.6 * a[3](r, 1080, 6).bp),
        ]
      }
    },
  ],
  crowd: [
    'voice',
    2.6,
    k => {
      const v = Array.from({ length: 16 }, () => [
        k.pulse(k.rnd()),
        100 + 160 * k.rnd(),
        k.svf(),
        500 + 1500 * k.rnd(),
        2 + 4 * k.rnd(),
        k.rnd() * 6,
        k.noise(),
      ])
      return t => {
        let l = 0,
          r = 0
        for (const [o, hz, f, c, w, p, q] of v) {
          const x =
            f(o(hz * (1 + 0.1 * sin(TAU * w * 0.4 * t + p)), 0.15), c * (1 + 0.3 * sin(TAU * w * t)), 5).bp *
            max(0, sin(TAU * w * t + p))
          l += x * (1 - q)
          r += x * (1 + q)
        }
        return [0.2 * l + 0.02 * k.noise(), 0.2 * r + 0.02 * k.noise()]
      }
    },
  ],
  // machine: modems, engines, faults
  modem: [
    'machine',
    2.4,
    k => {
      let b = 0,
        bit = 0,
        p = 0
      return t => {
        if (t < 0.6) return 0.32 * (floor(t / 0.15) & 1 ? -1 : 1) * sin(TAU * 2100 * t)
        b += (t < 1.4 ? 300 : 1200) / k.rate
        if (b >= 1) {
          b -= 1
          bit = k.rnd() > 0.5 ? 1 : 0
        }
        p += (t < 1.4 ? (bit ? 1270 : 1070) : bit ? 1300 : 2100) / k.rate
        return 0.36 * sin(TAU * p) + (t > 1.9 ? 0.12 * k.noise() : 0)
      }
    },
  ],
  dialtone: [
    'machine',
    1.6,
    () => t => {
      const D = [
          [697, 1209],
          [770, 1336],
          [852, 1477],
          [941, 1336],
        ],
        s = floor(t * 5),
        e = t * 5 - s,
        [a, b] = D[s % 4]
      return t < 0.2
        ? 0.2 * (sin(TAU * 350 * t) + sin(TAU * 440 * t))
        : e < 0.6
          ? 0.27 * (sin(TAU * a * t) + sin(TAU * b * t))
          : 0
    },
  ],
  engine: [
    'machine',
    2.6,
    k => {
      const f = [k.svf(), k.svf()]
      let p = 0
      return t => {
        p += (22 + 60 * sin((PI * t) / 2.6) ** 2) / k.rate
        const q = p % 1,
          e = [1, 0.7, 0.9, 0.6][floor(p) % 4] * exp(-9 * q)
        return tanh(2.4 * (f[0](e + 0.12 * k.noise() * e, 130, 2).bp + 0.7 * f[1](e, 560, 3).bp)) * 0.8
      }
    },
  ],
  siren: [
    'machine',
    2.4,
    k => {
      const o = k.pulse()
      return t => 0.3 * o(620 + 420 * sin(TAU * 0.8 * t), 0.4)
    },
  ],
  hum: [
    'machine',
    1.6,
    () => t =>
      0.5 * sin(TAU * 60 * t) + 0.16 * sin(TAU * 120 * t + 1) + 0.1 * sin(TAU * 180 * t) + 0.04 * sin(TAU * 420 * t),
  ],
  geiger: [
    'machine',
    2,
    k => {
      let e = 0
      return t => {
        if (k.rnd() < (8 + 90 * (t / 2) ** 2) / k.rate) e = k.rnd() > 0.5 ? 0.8 : -0.8
        e *= exp(-1 / (0.0006 * k.rate))
        return e
      }
    },
  ],
  bitcrush: [
    'machine',
    1.6,
    k => {
      let h = 0,
        p = 1
      return t => {
        p += 5200 / k.rate
        if (p >= 1) {
          p -= 1
          h = Math.round(6 * (0.6 * sin(TAU * 311 * t) + 0.3 * sin(TAU * 87 * t))) / 6
        }
        return 0.7 * h
      }
    },
  ],
  dropout: [
    'machine',
    1.8,
    k => {
      let on = 1,
        left = 0
      return t => {
        if (--left < 0) {
          on = on ? 0 : 1
          left = (on ? 0.08 : 0.012) * (0.5 + k.rnd()) * k.rate
        }
        return on * 0.5 * sin(TAU * 330 * t)
      }
    },
  ],
  vuvuzela: [
    'machine',
    2,
    k => {
      const o = k.osc(),
        f = k.pole(600)
      return t => {
        const w = k.noise(),
          hz = 233 + 3 * sin(11 * t) + 8 * f(w),
          s = o(hz)
        return 0.34 * tanh(3 * s) + 0.1 * sin(8 * PI * hz * t) + 0.04 * w
      }
    },
  ],
  // nature
  rain: [
    'nature',
    2.4,
    k => {
      const f = k.svf(),
        g = k.svf()
      let a = 0,
        b = 0
      return () => {
        if (k.rnd() < 70 / k.rate) {
          a = 0.6 * k.rnd()
          k.rnd() // keeps the later drops where they were
        }
        if (k.rnd() < 70 / k.rate) b = 0.6 * k.rnd()
        a *= 1 - 260 / k.rate
        b *= 1 - 260 / k.rate
        const n = k.noise(),
          m = k.noise()
        return [0.1 * f(n, 3800, 0.6).bp * 2 + a * n * 0.6, 0.2 * g(m, 3400, 0.6).bp + b * m * 0.6]
      }
    },
  ],
  waterfall: [
    'nature',
    2.6,
    k => {
      const a = k.pink(),
        b = k.pink(),
        f = k.svf(),
        g = k.svf()
      return t => {
        const w = 1 + 0.25 * sin(TAU * 0.9 * t) * sin(TAU * 0.37 * t)
        return [0.7 * w * a() + 0.35 * f(k.noise(), 700, 0.7).bp, 0.7 * w * b() + 0.35 * g(k.noise(), 620, 0.7).bp]
      }
    },
  ],
  thunder: [
    'nature',
    2.8,
    k => {
      const f = k.svf(),
        g = k.svf()
      return t => {
        const e = exp(-1.5 * t) * (0.6 + 0.4 * sin(TAU * 3.1 * t) * sin(TAU * 1.7 * t)) + 0.9 * exp(-30 * t),
          n = k.noise()
        return [
          tanh(5 * e * f(n, 90 + 2400 * exp(-9 * t), 0.7).lp),
          tanh(5 * e * g(0.7 * n + 0.3 * k.noise(), 80 + 1900 * exp(-8 * t), 0.7).lp),
        ]
      }
    },
  ],
  wind: [
    'nature',
    2.6,
    k => {
      const f = k.svf(),
        g = k.svf()
      return t => {
        const n = k.noise(),
          c = 420 + 330 * sin(TAU * 0.6 * t) + 120 * sin(TAU * 1.9 * t)
        return [1.1 * f(n, c, 7).bp, 1.1 * g(n, c * 1.13, 7).bp]
      }
    },
  ],
  birds: [
    'nature',
    2,
    k => {
      const o = k.osc()
      return t => {
        const e = (t * 5) % 1,
          s = floor(t * 5)
        return e < 0.55
          ? 0.42 * o(2600 + 700 * (s % 3) + 1500 * sin(TAU * (2 + (s % 2)) * e)) * sin((PI * e) / 0.55)
          : 0
      }
    },
  ],
  crickets: [
    'nature',
    1.8,
    () => t => {
      const c = (t * 2.4) % 1
      const a = c < 0.6 ? max(0, sin(TAU * 34 * t)) : 0
      return [0.34 * a * sin(TAU * 4350 * t), 0.24 * a * sin(TAU * 4490 * t)]
    },
  ],
  // mix: everything at once
  fullmix: [
    'mix',
    3.43,
    k => {
      const b = defs.breakbeat[2](k),
        s = k.saw(),
        f = k.svf(),
        v = [60, 63, 67, 70].flatMap(n => [-0.06, 0.06].map(d => [k.saw(k.rnd()), midi(n + d), d * 9])),
        g = k.svf(),
        h = k.svf()
      return t => {
        const step = floor(((t * 140) / 60) * 2),
          bass = f(s(midi([36, 36, 34, 39][floor(step / 2) % 4])), 420, 1).lp
        let l = 0,
          r = 0
        for (const [o, hz, p] of v) {
          const x = o(hz)
          l += x * (1 - p)
          r += x * (1 + p)
        }
        const x = 0.55 * b(t) + 0.42 * bass
        return [x + 0.05 * g(l, 2600, 0.8).lp, x + 0.05 * h(r, 2600, 0.8).lp]
      }
    },
  ],
  hotmaster: [
    'mix',
    3.43,
    k => {
      const m = defs.fullmix[2](k)
      return t => {
        const [a, b] = m(t)
        return [0.98 * tanh(3.2 * a), 0.98 * tanh(3.2 * b)]
      }
    },
  ],
  quietmix: [
    'mix',
    3.43,
    k => {
      const m = defs.fullmix[2](k)
      return t => {
        const [a, b] = m(t)
        return [0.03 * a, 0.03 * b]
      }
    },
  ],
  // test: known shapes for the deeper readings
  pinknoise: [
    'test',
    2.4,
    k => {
      const a = k.pink(),
        b = k.pink()
      return () => [0.6 * a(), 0.6 * b()]
    },
  ],
  whitenoise: ['test', 1.6, k => () => 0.3 * k.noise()],
  step: ['test', 1.2, () => t => (t > 0.2 && t < 0.7 ? 0.5 : 0)],
  lowsquare: [
    'test',
    1.6,
    k => {
      const o = k.pulse()
      return () => 0.5 * o(43)
    },
  ],
  intersample: [
    'test',
    1.2,
    // Two samples up, two down: the curve between them reaches 3 dB higher.
    () => {
      let i = 0
      return () => (++i % 4 < 2 ? 0.98 : -0.98)
    },
  ],
  bursts: ['test', 2.4, () => t => (t % 0.6 < 0.2 ? 0.89 : 0.05) * sin(TAU * 1000 * t)],
  whisper: ['test', 1.6, () => t => 0.001 * sin(TAU * 997 * t)],
  dcwobble: ['test', 1.6, () => t => 0.25 + 0.3 * sin(TAU * 220 * t)],
  widephase: ['test', 1.6, () => t => [0.4 * sin(TAU * 440 * t), 0.4 * Math.cos(TAU * 440 * t)]],
  antiphase: [
    'test',
    1.6,
    () => t => {
      const x = 0.35 * sin(TAU * 110 * t) + 0.2 * sin(TAU * 2750 * t)
      return [x, -x]
    },
  ],
}
export const bank = Object.fromEntries(Object.entries(defs).map(([n, [family, seconds]]) => [n, { family, seconds }]))
bank.fart = { family: 'body', seconds: 7.4 }
export const names = Object.keys(bank)

export function render(name, { rate, seed = 1973, tail = 0.8, level = 1 }) {
  if (name === 'fart') {
    const x = fart({ rate, seed })
    if (level !== 1) for (const c of [x.l, x.r]) for (let i = 0; i < c.length; i++) c[i] *= level
    return x
  }
  const d = defs[name]
  if (!d) throw Error(`No sound called ${name}`)
  const [family, seconds, make] = d,
    stop = Math.round(seconds * rate),
    n = Math.ceil((stop + tail * rate) / block) * block
  const l = new Float32Array(n),
    r = new Float32Array(n),
    play = make(kit(rate, seed + name.length * 7919)),
    raw = family === 'test'
  for (let i = 0; i < stop; i++) {
    const t = i / rate,
      e = raw ? 1 : min(1, (seconds - t) * 200),
      x = play(t)
    if (typeof x === 'number') l[i] = r[i] = x * e * level
    else {
      l[i] = x[0] * e * level
      r[i] = x[1] * e * level
    }
  }
  // Every sound peaks at 0.8 so results compare. The test family, hotmaster and quietmix keep their own level.
  if (!raw && name !== 'hotmaster' && name !== 'quietmix') {
    let p = 1e-9
    for (let i = 0; i < stop; i++) p = max(p, abs(l[i]), abs(r[i]))
    const g = (0.8 * level) / p
    for (let i = 0; i < stop; i++) {
      l[i] *= g
      r[i] *= g
    }
  }
  return { l, r, stop }
}
