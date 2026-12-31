/**
 * One moving filter, at the host's processing rate (after oversampling).
 * The host supplies tan(π·Hz/rate) so stereo spread, tracking and cutoff
 * glide work identically in every topology. Keep this factory self-contained
 * for AudioWorklet serialization. All memory belongs to one vent of one ear.
 *
 * Model numbers follow the saved circuit menu. The frequency ratios,
 * nonlinearities and peak laws below are voicings, not component tolerances.
 *
 * With `everyStage` the transistor ladder bends where the circuit does, in all
 * four stages and at the feedback, and at full Peak it sings by itself. `cap`
 * then holds its Peak down as soon as the host asks, without the glide of the dial.
 * Otherwise it bends once, at its input, and stops just short of singing.
 */
export function filterCircuit(rate: number, everyStage = false) {
  const fade = 1 / (.005 * rate)
  const slew = -Math.expm1(-1 / (.009 * rate))
  const highpass = -Math.expm1(-2 * Math.PI * 9 / rate)
  const clip = (x: number) => x / Math.sqrt(1 + x * x)
  // A small bank of moving peaks and cuts. Each pair of endpoints gives
  // one resonator a pitch relative to the main vent and a signed gain.
  const start = [.36, .58, .9, 1.43, 2.17, 3.5]
  const end = [.52, .82, 1.14, 1.75, 2.8, 4.2]
  const open = [.55, -.6, .72, -.38, .46, -.52]
  const closed = [-.42, .91, -.64, .7, -.52, .74]

  function voice() {
    let machine = 0, shape = 0, dc = 0
    const one = new Float64Array(7), two = new Float64Array(7)
    function select(id: number, kind: number) {
      machine = id
      shape = kind
      dc = 0
      one.fill(0)
      two.fill(0)
    }

    // Trapezoidal state-variable section. Solve both integrators together,
    // then tap their low and band outputs to place the desired zeros.
    function section(i: number, x: number, g: number, k: number, kind: number, gain = 0) {
      const a = one[i]!, b = two[i]!
      const band = (a + g * (x - b)) / (1 + g * (g + k))
      const low = b + g * band
      one[i] = 2 * band - a
      two[i] = 2 * low - b
      if (kind <= 2) return low
      if (kind <= 4) return Math.sqrt(k) * band
      if (kind <= 6) return x - k * band - low
      return x + (kind === 7 ? -1 : gain) * k * band
    }

    // Four first-order sections under one feedback loop. Equal poles give
    // the transistor ladder. For the diode ladder use the four real poles
    // of the coupled TB-303 core in Stinchcombe's analysis, divided by
    // 2^(1/4) so the resonant peak, not the pole product, tracks the dial.
    function ladder(x: number, g: number, q: number, acid: boolean) {
      const a = acid ? 2.72078 : 1, b = acid ? 1.95541 : 1
      const c = acid ? .87302 : 1, d = acid ? .10765 : 1
      const A = g * a / (1 + g * a), B = g * b / (1 + g * b)
      const C = g * c / (1 + g * c), D = g * d / (1 + g * d)
      const s1 = (1 - A) * one[0]!, s2 = (1 - B) * one[1]!
      const s3 = (1 - C) * one[2]!, s4 = (1 - D) * one[3]!
      // Final tap = stored + A·B·C·D·u. The small-signal loop reaches
      // oscillation at feedback 4 and 17 respectively. Leave a little
      // damping, and give the diode ladder less bass compensation.
      const stored = D * (C * (B * s1 + s2) + s3) + s4
      const k = (acid ? 16.65 : 3.94) * q
      const drive = acid ? 1.7 : 1.15
      const compensation = 1 + (acid ? .23 : .75) * k
      const v = x * compensation - k * stored
      // Solve u = z/(1 + drive·|z|), z = v − k·A·B·C·D·u exactly.
      // Use the smaller root in its rationalized form to avoid cancellation
      // at tiny levels. A one-sample feedback delay detunes the top octave.
      const h = drive * Math.abs(v), f = k * A * B * C * D
      const t = 1 + h + f
      const u = 2 * v / (t + Math.sqrt((1 + h - f) ** 2 + 4 * f))
      const y1 = A * u + s1, y2 = B * y1 + s2, y3 = C * y2 + s3, y4 = D * y3 + s4
      one[0] = 2 * y1 - one[0]!
      one[1] = 2 * y2 - one[1]!
      one[2] = 2 * y3 - one[2]!
      one[3] = 2 * y4 - one[3]!
      if (shape <= 2) return shape === 1 ? y2 : y4
      // The non-LP shapes are additional taps. Differencing successive
      // stages adds a zero at DC each time, even with unequal time constants.
      const p = u - y1, r = y1 - y2, s = y2 - y3, w = y3 - y4
      const hp = p - b / a * r, mid = r - c / b * s, bp = s - d / c * w
      if (shape === 3) return (1 + b / a) * r
      const critical = acid ? 17 : 4
      if (shape === 4) return critical * c * d * bp
      if (shape === 5) return hp
      if (shape === 6) return hp - c / a * mid - d / a * (mid - d / b * bp)
      // The second derivative of y4 is c·d·bp in normalized time.
      // At the dial frequency it is −y4. Restore unity there before
      // subtracting it for a notch or adding it for a bell.
      const center = (critical - k) * c * d * bp / compensation
      return x + (shape === 7 ? -1 : 2 * q) * center
    }

    // How much of a small signal a transistor pair still passes at level u:
    // tanh(u)/u, as a quotient of two parabolas that meets 1/|u| at 3.
    const pass = (u: number) => {
      const square = u * u
      return square < 9 ? (27 + square) / (27 + 9 * square) : 1 / Math.abs(u)
    }

    // The transistor ladder with its five bends (Huovilainen, DAFx 2004). Each
    // tanh becomes a gain, taken from what the stages hold now. What is left is
    // linear in this sample, so the loop is solved at once, without guessing.
    // Against a reference at 768 kHz the peak is right within .1 dB and the
    // third harmonic within 2 dB. One bend gave 5 dB too little peak and a third
    // harmonic up to 31 dB too strong.
    function transistors(x: number, g: number, q: number) {
      const a = one[0]!, b = one[1]!, c = one[2]!, d = one[3]!
      // The loop sings from 4 on. Only the last twentieth of the dial goes there,
      // and 4.3 at the end keeps the note steady. A notch or a bell adds the band
      // to the dry sound, which needs a loop below 4.
      const power = q * q * q * q
      const k = 3.94 * q + (shape > 6 ? 0 : .36 * power * power)
      const v = x * (1 + .75 * k)
      const into = pass(v - k * d), ta = pass(a), tb = pass(b), tc = pass(c), td = pass(d)
      const A = 1 / (1 + g * ta), B = 1 / (1 + g * tb), C = 1 / (1 + g * tc), D = 1 / (1 + g * td)
      // Last stage = stored + through·(what enters the first).
      const stored = (((a * A * g * ta + b) * B * g * tb + c) * C * g * tc + d) * D
      const through = g * into * A * g * ta * B * g * tb * C * g * tc * D
      const y4 = (stored + through * v) / (1 + k * through)
      // The current into each stage. The current out of one enters the next.
      const i0 = into * (v - k * y4)
      const i1 = ta * (a + g * i0) * A, i2 = tb * (b + g * i1) * B
      const i3 = tc * (c + g * i2) * C, i4 = td * y4
      one[0] = a + 2 * g * (i0 - i1)
      one[1] = b + 2 * g * (i1 - i2)
      one[2] = c + 2 * g * (i2 - i3)
      one[3] = d + 2 * g * (i3 - i4)
      if (shape === 2) return y4
      if (shape === 1) return i2 / tb
      // The other shapes are differences of currents. For a steady input all
      // five are equal, so nothing at 0 Hz leaks through however hard it bends.
      const r = i1 - i2, s = i2 - i3, hp = i0 - i1 - r, bp = s - i3 + i4
      if (shape === 3) return 2 * r
      if (shape === 4) return 4 * bp
      if (shape === 5) return hp
      if (shape === 6) return hp - (r - s) - (r - s - bp)
      return x + (shape === 7 ? -1 : 2 * q) * (4 - k) * bp / (1 + .75 * k)
    }

    function tick(x: number, original: number, g: number, q: number, morph: number, cap: number) {
      if (!machine) return original
      if (!shape) return x
      // Notch and Bell never sing and keep their dial.
      if (machine === 3 && everyStage) return transistors(x, g, shape > 6 ? q : Math.min(q, cap))
      if (machine === 3 || machine === 4) return ladder(x, g, q, machine === 4)
      const steep = shape === 2 || shape === 4 || shape === 6
      if (machine === 1) {
        // S950 MF6. At zero Peak the three conjugate pairs give a
        // sixth-order Butterworth low pass. Steep enables the full cascade.
        if (steep) {
          x = section(2, x, g, 1.931852, shape)
          x = section(1, x, g, Math.SQRT2, shape)
        }
        return section(0, x, g, (steep ? .517638 : Math.SQRT2) * (1 - .78 * q), shape, 3 * q)
      }
      if (machine === 2) {
        // Z-Plane. A single 14-pole morph through two original responses.
        // Move pole pairs and transmission zeros together instead of mixing
        // endpoint audio. Steep trades one formant for a second pass.
        for (let i = 0; i < (steep ? 5 : 6); i++) {
          const ratio = start[i]! + morph * (end[i]! - start[i]!)
          const gain = open[i]! + morph * (closed[i]! - open[i]!)
          x = section(i + 1, x, g * ratio, .34 - .22 * q, 8, gain)
        }
        if (steep) x = section(6, x, g, Math.SQRT2, shape)
        // Leave space for coincident formants as the two parallel vents
        // sweep together. Only the resonant paths need this compensation.
        const trim = shape >= 3 && shape <= 4 ? 1 / (1 + .48 * q) : 1
        return trim * section(0, x, g, 1.25 - 1.12 * q, shape, 3 * q)
      }
      // MS-20: the feedback pair limits large excursions. A low-level
      // peak can ring sharply but stronger signals increase the damping.
      // Filterbank adds an overdriven input and audio-rate cutoff FM from
      // the local signal, so the second vent follows the routing switch.
      const fm = machine === 6
      x = fm ? .33 * clip(5 * x) : .57 * clip(2 * x)
      if (fm) g *= 1 + .7 * q * clip(4 * x)
      if (steep) x = section(1, x, g, 1.6, shape)
      const swing = one[0]! * (fm ? 1.65 : 2.8)
      const k = 1.46 - 1.405 * q / (1 + swing * swing)
      const out = section(0, x, g, k, shape, 3 * q)
      if (!fm) return out
      // Audio-rate FM can rectify a symmetrical wave. AC-couple the
      // output so an offset cannot become gain in the following device.
      dc += highpass * (out - dc)
      return out - dc
    }
    return { select, tick, get id() { return machine }, get kind() { return shape } }
  }

  // Reuse two complete voices for topology changes. A second change during
  // a fade waits for the next span after it finishes, avoiding a state reset
  // on an audible path. Ordinary sweeps only ever run one voice.
  let current = voice(), next = voice(), blend = 1, cold = true
  let peak = 0, position = 0
  function prepare(id: number, kind: number, q: number, morph: number) {
    if (cold) {
      current.select(id, kind)
      peak = q
      position = morph
      cold = false
    } else if (blend === 1 && (id !== current.id || (id && kind !== current.kind))) {
      next.select(id, kind)
      blend = 0
    }
  }
  function tick(x: number, reference: number, g: number, q: number, morph: number, cap = 1) {
    peak += slew * (q - peak)
    position += slew * (morph - position)
    const first = current.tick(x, reference, g, peak, position, cap)
    if (blend === 1) return first
    const other = next.tick(x, reference, g, peak, position, cap)
    blend = Math.min(1, blend + fade)
    if (blend === 1) {
      const old = current
      current = next
      next = old
    }
    return first + blend * (other - first)
  }
  return {
    prepare, tick,
    clear() {
      cold = true
      blend = 1
    },
    get needsReference() { return !current.id || (blend < 1 && !next.id) },
    get onlyReference() { return !current.id && blend === 1 },
  }
}
