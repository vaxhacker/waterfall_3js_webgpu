import { calibratedTreble, network, solveLadder, type Arm, type Matrix } from '@waterfallsim/studio/scene/vintage-network'
import { boards, type Electronics } from '@waterfallsim/studio/scene/vintage-circuit'
import { vintageUnits, type Vintage } from '@waterfallsim/studio/scene/vintage-design'
import { calibratedBass } from '@waterfallsim/studio/scene/vintage-bass'

export type Section = [number, number, number, number, number]
export interface Plan {
  circuit?: [Electronics, Electronics]
  midGains?: readonly [number, number]
  oversample?: 2 | 4
  matrix?: Matrix
  sections: Section[]
  makeup: number
  color: number
  pre: boolean
  drive: number
  trim: number
}

const factor = (v: Vintage) => (v.values.oversample === 4 ? 4 : 2)
const oversampled = (v: Vintage) => v.values.color === 5 || (v.id === 'classicEx' && !!v.values.sat)
const amp = (dB: number) => 10 ** (dB / 20)

// Fit the measured mid bell at its actual frequency, not the position of
// the reference knob. The three widths share the same gain-dependent law.
const midWidths = [0.18859333, 0.39807856, 0.70371736]
function consoleMid(hz: number, gain: number, width: number, rate: number): Section {
  if (Math.abs(gain) < 1e-7) return [1, 0, 0, 0, 0]
  const peak = gain * (1.10997505 + gain * (0.000357383 - 0.0000139761 * gain))
  const q = midWidths[width]! * Math.exp(0.03989022 * Math.abs(gain) + 0.000391929 * gain)
  const a = amp(peak / 2)
  // The measured shoulders follow a 96 kHz frequency scale. At a lower
  // rate match the top of the audible range as well as the peak. A plain
  // bilinear bell would force unity at Nyquist, narrowing the upper flank.
  const edge = Math.min(20000, rate * 0.47)
  const ratio = Math.tan(Math.PI * edge / 96000) / Math.tan(Math.PI * hz / 96000)
  const real = (1 - ratio * ratio) ** 2
  const top = rate >= 96000 ? 1 : Math.sqrt((real + (ratio * a / q) ** 2) / (real + (ratio / (a * q)) ** 2))
  return matchedBell(hz, a, q, top, rate)
}

function matchedBell(hz: number, a: number, q: number, top: number, rate: number): Section {
  const center = Math.tan(Math.PI * Math.min(0.475, hz / rate))
  const x = center * center
  // Solve the constant and damping terms for unity at DC, the exact peak
  // and a horizontal tangent at the center. Both poles remain damped.
  const power = a ** 4
  const base = x * Math.sqrt(Math.max(0, (power - top * top) / (power - 1)))
  const pole = center / (a * q)
  const zero = Math.sqrt(power * pole * pole + 2 * base * (top - power) + 2 * x * (power - top * top))
  const d = 1 + pole + base
  return [(top + zero + base) / d, 2 * (base - top) / d, (top - zero + base) / d,
    2 * (base - 1) / d, (1 - pole + base) / d]
}

// The high boost and attenuation share a response. The quiet 48 kHz
// measurements used 10.1 kHz and 6.99 kHz. Scale the two corners for
// other taps. Shelf boost and peak cut retain the physical network.
function passiveSections(id: string, p: Vintage['values'], rate: number) {
  const sections = id === 'programEx' && p.calibration && p.recover && p.bassIn
    ? calibratedBass(p.lift!, p.dip!, p.bass!, p.shift!, rate)
    : []
  if (!calibratedTreble(id, p)) return sections
  const peak = p.peakMode ? p.peak! : 0
  const cut = p.shelfMode ? p.shelf! : 0
  const width = p.width! / 10
  const drive = peak / 7
  if (peak > 0) {
    const gain = drive ** 2.4 * (8.88 - 6.25 * width + 2.47 * width ** 2)
      + drive * cut * (0.56 - 0.108 * cut + 0.0115 * cut ** 2)
    const q = (0.395 + 0.19 * (1 - width) ** 3) * (7 / peak) ** 0.75
      * (1 + (cut / 10) ** 2 * (0.18 + 0.44 * (1 - width)))
    const corner = p.air! * 1.016
    const top = Math.max(0, Math.min(0.9, 0.37 + 0.6 * width - 0.24 * width ** 2 - 0.019 * cut))
    sections.push(matchedBell(corner, amp(gain / 2), q, amp(gain * top), rate))
  }
  if (cut > 0) {
    const depth = -((cut / 10) ** 2) * (10 + 1.6 * drive)
    const corner = p.roll! / 7000 * (830 + 410 * (10 / cut - 1))
    const x = Math.tan(Math.PI * Math.min(0.475, corner / rate))
    const high = amp(depth)
    sections.push([(x + high) / (1 + x), (x - high) / (1 + x), 0, (x - 1) / (1 + x), 0])
  }
  return sections
}
export function vintagePlan(v: Vintage, rate: number) {
  const { id, values: p } = v
  const midGains: Plan['midGains'] = id === 'console' && p.calibration ? [p.b!, p.c!] : undefined
  if (!oversampled(v)) {
    const plan = linearPlan(v, rate)
    if (midGains) plan.midGains = midGains
    return plan
  }
  const sim = p.color === 5
  const board = boards[id]!
  const passive = vintageUnits.find((u) => u.id === id)?.family === 'Passive network'
  const over = factor(v) * rate
  function ear(sign: number): Electronics {
    const spread = sim ? (sign * p.spread!) / 100 : 0,
      wear = sim ? p.wear! / 100 : 0
    const q = { ...p }
    // Fixed tolerances. Each frequency-setting RC pair has a different
    // offset which does not depend on which bands are switched in.
    let part = 0
    for (const k of Object.keys(q).sort()) {
      if (k.endsWith('Hz') || k === 'pivot' || k === 'focus' || (id === 'master' && k.endsWith('Q')))
        q[k] = p[k]! * (1 + 0.035 * spread * Math.sin(++part * 12.7) - 0.055 * wear)
    }
    return {
      board,
      bias: (p.bias ?? 0) / 100,
      core: p.core! / 100,
      wear,
      spread,
      drive: sim ? amp(p.drive!) : 1,
      pre: !!p.pre,
      ...(id === 'programEx' ? { socket: { model: p.tube!, cathode: p.cathode! / 100, sag: p.sag! / 100 } } : {}),
      ...(id === 'classicEx' ? { line: { sim, trim: amp(p.trim!), saturate: !!p.sat } } : {}),
      ...(passive ? { ladder: network(id, p, over) } : {}),
      sections: passive ? passiveSections(id, p, over) : linearPlan({ ...v, values: q }, over, p.aHz).sections,
    }
  }
  const left = ear(1)
  const plan: Plan = {
    color: 5,
    oversample: factor(v),
    drive: left.drive,
    pre: left.pre,
    trim: left.line ? 1 : amp(p.trim!),
    makeup: 1,
    sections: [],
    circuit: [left, p.spread ? ear(-1) : left],
  }
  if (midGains) plan.midGains = midGains
  return plan
}

function linearPlan({ id, values: p }: Vintage, rate: number, bassStop = p.aHz): Plan {
  const sections: Section[] = []
  const plan: Plan = { sections, makeup: 1, color: p.color!, pre: !!p.pre, drive: amp(p.drive!), trim: amp(p.trim!) }
  if (vintageUnits.find((u) => u.id === id)?.family === 'Passive network') {
    const circuit = network(id, p, rate)
    plan.sections = passiveSections(id, p, rate)
    plan.matrix = solveLadder(circuit, rate)
    plan.makeup = circuit.makeup
    return plan
  }
  const norm = (b0: number, b1: number, b2: number, a0: number, a1: number, a2: number) =>
    sections.push([b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0])
  const k = (hz: number) => Math.tan(Math.PI * Math.min(0.475, hz / rate))
  function pass(hz: number, high: boolean, slope: number) {
    const x = k(hz),
      s = high ? -1 : 1
    if (slope === 6) {
      const b = high ? 1 : x
      norm(b, s * b, 0, 1 + x, x - 1, 0)
    } else {
      const n = slope / 6,
        b = high ? 1 : x * x
      for (let i = 0; i < n / 2; i++) {
        const width = 2 * x * Math.cos(((2 * i + 1) * Math.PI) / (2 * n))
        norm(b, 2 * s * b, b, 1 + width + x * x, 2 * (x * x - 1), 1 - width + x * x)
      }
    }
  }
  function bell(hz: number, gain: number, q: number) {
    if (!gain) return
    const x = k(hz),
      a = amp(gain / 2),
      y = x / q
    norm(1 + y * a + x * x, 2 * (x * x - 1), 1 - y * a + x * x, 1 + y / a + x * x, 2 * (x * x - 1), 1 - y / a + x * x)
  }
  function shelf(hz: number, gain: number, top: boolean, q = Math.SQRT1_2) {
    if (!gain) return
    const x = k(hz),
      a = amp(gain / 2)
    if (!q) {
      const b = top ? a : 1,
        d = top ? 1 : a
      norm(a * (b + d * x), a * (d * x - b), 0, d + b * x, b * x - d, 0)
    } else {
      const y = (Math.sqrt(a) * x) / q,
        b = top ? a : 1,
        d = top ? 1 : a
      norm(
        a * (b + y + d * x * x),
        2 * a * (d * x * x - b),
        a * (b - y + d * x * x),
        d + y + b * x * x,
        2 * (b * x * x - d),
        d - y + b * x * x,
      )
    }
  }
  if (id === 'classicEx' && !p.eq) return plan
  if (p.hp) pass(p.hpHz!, true, p.slope ?? 12)
  if (p.lp) pass(p.lpHz!, false, p.slope ?? 12)
  const a = p.a!,
    b = p.b!,
    c = p.c!,
    d = p.d!
  const proportional = (g: number) => 1 + Math.abs(g) / 10
  if (id === 'classic' || id === 'classicEx') {
    // On EX the Q dial marks the *maximum* selectivity. The gain pot
    // progressively removes damping either side of its center detent.
    const auto = id === 'classic' ? proportional : (g: number) => 0.35 + 0.65 * Math.abs(g) / 20
    if (p.aIn !== 0) shelf(p.aHz!, a, false, p.aMode ? 1.2 : 0.64)
    if (p.bIn !== 0) bell(p.bHz!, b, (p.bQ ? 3 : 1) * auto(b))
    if (p.cIn !== 0) bell(p.cHz! * (p.ten ? 10 : 1), c, p.q! * (p.auto ? auto(c) : 1))
    if (p.dIn !== 0) shelf(p.dHz!, d, true, p.dMode ? 1.1 : 0.64)
  } else if (id === 'tracking') {
    if (p.aIn) {
      // The contact selects shelf or bell. Part tolerances shift the corner
      // on either side of that contact, never the position of the switch.
      // At 120 Hz even a tiny mismatch used to switch just one ear to bell.
      if (a < 0 && bassStop! <= 120) shelf(p.aHz!, a, false)
      else bell(p.aHz!, a + 0.45, a < 0 ? 1.45 : 0.72)
    }
    if (p.bIn) bell(p.bHz!, b, b < 0 ? 1.7 + Math.abs(b) * 0.25 : 0.83)
    if (p.dIn) {
      if (d < 0) shelf(p.dHz!, d, true, 0.8)
      else bell(p.dHz!, d, 0.68)
      if (p.sharp) bell(p.dHz! * 0.86, 2 + d * 0.08, 2.2)
    }
  } else if (id === 'soft') {
    shelf(p.aHz!, a, false, 0)
    bell(p.bHz!, b, 0.42)
    shelf(p.dHz!, d, true, 0)
  } else if (id === 'tilt') {
    shelf(p.pivot!, -p.tilt!, false, 0)
    shelf(p.pivot!, p.tilt!, true, 0)
    shelf(p.focus! / 2, p.contour! * 0.6, false)
    bell(p.focus!, -p.contour! * 0.4, 0.8)
    shelf(p.focus! * 2, p.contour! * 0.6, true)
  } else if (id === 'module') {
    if (p.aMode) shelf(p.aHz!, a, false, 0.84)
    else bell(p.aHz!, a, 0.86)
    bell(p.bHz!, b, 1.06)
    if (p.dMode) shelf(p.dHz!, d, true, 0.84)
    else bell(p.dHz!, d, 0.86)
  } else if (id === 'master') {
    for (const key of ['a', 'b', 'c', 'd', 'e']) {
      const hz = p[key + 'Hz']!,
        g = (p[key]! * p.scale!) / 100,
        q = p[key + 'Q']!
      if (p[key + 'Mode'] === 0) shelf(hz, g, key === 'e', Math.min(2.5, q))
      else bell(hz, g, q)
    }
  } else {
    for (const key of ['a', 'b', 'c', 'd']) {
      const hz = p[key + 'Hz']!,
        g = p[key]! * (p[key + 'Range'] ? 2 : 1)
      const shape = p[key + 'Mode']
      if (id === 'console' && p.calibration && (key === 'b' || key === 'c')) {
        if (g) sections.push(consoleMid(hz, g, p[key + 'Q']!, rate))
        continue
      }
      if (shape === 0 || shape === 1) shelf(hz, g, key === 'd', shape ? 1.26 : 0.69)
      else if (shape === 2) bell(hz, g, 0.77 * proportional(g))
      else {
        const width = [0.55, 1, 2][p[key + 'Q']!]!
        const focus =
          id === 'bells'
            ? g < 0
              ? 1.7 + Math.abs(g) / 4
              : 0.58 + g / 15
            : id === 'american'
              ? 0.85 + (g * g) / 130
              : proportional(g)
        bell(hz, g, width * focus)
      }
    }
  }
  return plan
}

// Independent steady-state solution for the display. Evaluate each arm at
// s = j 2 fs tan(pi f/fs) and accumulate voltage and current from the load.
export function vintageResponse(v: Vintage, rate: number, frequencies: number[]) {
  if (oversampled(v)) rate *= factor(v)
  const passive = vintageUnits.find((u) => u.id === v.id)?.family === 'Passive network'
  const circuit = passive ? network(v.id, v.values, rate) : undefined
  const ladder = circuit?.steps.reverse()
  const plan = circuit
    ? { trim: amp(v.values.trim!), makeup: circuit.makeup, sections: passiveSections(v.id, v.values, rate) }
    : linearPlan(v, rate)
  // Reuse each complex pair for the whole curve. Rebuilding the diagram on a
  // drag used to allocate two arrays per ladder section per frequency.
  const shunt = { re: 0, im: 0 },
    series = { re: 0, im: 0 }
  function admittance(arms: Arm[], s: number, out: typeof shunt) {
    let g = 0,
      h = 0
    for (const { r, l, c } of arms) {
      const x = (l ? s * l : 0) - (c ? 1 / (s * c) : 0)
      const z = r * r + x * x
      g += r / z
      h -= x / z
    }
    out.re = g
    out.im = h
  }
  return frequencies.map((f) => {
    const w = Math.PI * 2 * Math.min(0.49, f / rate)
    let re = plan.trim * plan.makeup,
      im = 0
    function divide(a: number, b: number) {
      const z = a * a + b * b,
        x = (re * a + im * b) / z
      im = (im * a - re * b) / z
      re = x
    }
    if (ladder) {
      const s = 2 * rate * Math.tan(w / 2)
      let vr = 1,
        vi = 0,
        ir = 0,
        ii = 0
      for (const { feed, ground } of ladder) {
        admittance(ground, s, shunt)
        admittance(feed, s, series)
        const { re: a, im: b } = shunt,
          { re: c, im: d } = series
        ir += vr * a - vi * b
        ii += vr * b + vi * a
        vr += (ir * c + ii * d) / (c * c + d * d)
        vi += (ii * c - ir * d) / (c * c + d * d)
      }
      divide(vr, vi)
    }
    if (plan.sections.length) {
      const co = Math.cos(w),
        si = -Math.sin(w),
        c2 = Math.cos(2 * w),
        s2 = -Math.sin(2 * w)
      for (const [b0, b1, b2, a1, a2] of plan.sections) {
        const a = b0 + b1 * co + b2 * c2,
          b = b1 * si + b2 * s2
        const x = re * a - im * b
        im = re * b + im * a
        re = x
        divide(1 + a1 * co + a2 * c2, a1 * si + a2 * s2)
      }
    }
    return { re, im, db: 20 * Math.log10(Math.max(1e-9, Math.hypot(re, im))) }
  })
}
