/**
 * The sound of PUMPHOUSE, a fast compressor that can listen to another channel.
 *
 * Two inputs arrive in step: the strip, and the key that decides how far to turn it
 * down. Only the strip is heard. The key passes a gain and three filters first, so
 * that a kick can be picked out of a whole drum kit.
 *
 * The detectors and amplifiers of its two circuits follow Glue's 1176 (Grab) and 3630
 * (Pump) voices in src/sim/glue-cell.ts. What is new here is the drawn recovery, Hold,
 * Auto, the lookahead, and an amplifier at twice the sample rate. Glue bends the wave at
 * the plain rate, where the overtones of a hi-hat fold back into the sound.
 * tests/sdk-music-pumphouse.test.mjs compares both.
 *
 * All functions are sent to the audio thread as text. They may only use what they are
 * given. Nothing here makes an object while it plays.
 */
import type { Patch } from '@waterfallmusic/sdk/constellation/types'

/** What the dials mean. Times and frequencies turn in equal ratios, so their dials run
 * from 0 to 100 and are translated here, for the sound and for the picture alike. */
export function pumpScales() {
  return {
    /** 0.02 to 30 ms, the time in which 95 % of a dip is reached. */
    attack: (dial: number) => 0.02 * 1500 ** (dial / 100),
    /** 10 to 1000 ms, from the end of Hold until nothing is left of the dip. */
    release: (dial: number) => 10 * 100 ** (dial / 100),
    /** 20 Hz to 20 kHz. The ends switch the two cuts off. */
    hertz: (dial: number) => 20 * 1000 ** (dial / 100),
    /** The power that bends the recovery. Above 1 it leaves quickly and then trails off,
     * below 1 it stays down and then swoops back up. */
    power: (bend: number) => 3 ** (-bend / 100),
  }
}
export type PumpScales = ReturnType<typeof pumpScales>

/** Frames of lookahead for the four positions of the dial, near 1, 5 and 10 ms. A device
 * states its delay without knowing the sample rate, so these are frames and not times. */
export const aheadFrames = [0, 48, 240, 480] as const
/** Half the length of the filter that doubles the rate. The way up and the way down
 * are each late by this many frames of the double rate, so together by this many plain ones. */
export const tapsPerSide = 23

/** A filter that keeps the lower half of the double rate. Every other tap is zero apart
 * from the middle one, so only the odd ones are kept: 12 pairs around the centre.
 * The window is a Kaiser one. Beta 6.5 trades a wider edge, near 19 to 29 kHz at 48 kHz,
 * for images that stay far below the sound. */
export function halfTaps(side: number) {
  const beta = 6.5
  const bessel = (x: number) => {
    let sum = 1
    let term = 1
    for (let k = 1; k < 24; k++) {
      term *= (x / (2 * k)) ** 2
      sum += term
    }
    return sum
  }
  const taps = Array.from({ length: (side + 1) / 2 }, (_, i) => {
    const n = 2 * i + 1
    return (
      ((Math.sin((Math.PI * n) / 2) / (Math.PI * n)) * bessel(beta * Math.sqrt(1 - (n / (side + 1)) ** 2))) /
      bessel(beta)
    )
  })
  // Both halves together pass a steady level exactly: 0.5 in the middle, 0.25 on each side.
  const scale = 0.25 / taps.reduce((sum, tap) => sum + tap, 0)
  return taps.map(tap => tap * scale)
}

/** Low cut, bell and high cut of the key as five numbers each: b0, b1, b2, a1, a2 with
 * a0 = 1. A filter that is off passes everything. The picture draws from the same numbers. */
export function keyFilters(rate: number, p: Patch, scales: PumpScales) {
  const through = [1, 0, 0, 0, 0]
  const at = (dial: number) => {
    const w = (2 * Math.PI * Math.min(scales.hertz(dial), 0.45 * rate)) / rate
    return { cos: Math.cos(w), sin: Math.sin(w) }
  }
  function cut(dial: number, high: boolean) {
    const { cos, sin } = at(dial)
    // 1/√2 is the flattest two-pole slope, 12 dB per octave.
    const alpha = sin / Math.SQRT2
    const a0 = 1 + alpha
    const edge = (high ? 1 + cos : 1 - cos) / 2
    return [edge / a0, ((high ? -2 : 2) * edge) / a0, edge / a0, (-2 * cos) / a0, (1 - alpha) / a0]
  }
  function bell() {
    const { cos, sin } = at(p.bell!)
    const amount = 10 ** (p.bellGain! / 40)
    const alpha = sin / (2 * p.bellWidth!)
    const a0 = 1 + alpha / amount
    return [
      (1 + alpha * amount) / a0,
      (-2 * cos) / a0,
      (1 - alpha * amount) / a0,
      (-2 * cos) / a0,
      (1 - alpha / amount) / a0,
    ]
  }
  return [
    p.keyLow! > 0 ? cut(p.keyLow!, true) : through,
    p.bellGain ? bell() : through,
    p.keyHigh! < 100 ? cut(p.keyHigh!, false) : through,
  ]
}

/** The level of those filters at one frequency, in dB. */
export function filterLevel(filters: readonly (readonly number[])[], hertz: number, rate: number) {
  const w = (2 * Math.PI * hertz) / rate
  const power = (a: number, b: number, c: number) =>
    (a + b * Math.cos(w) + c * Math.cos(2 * w)) ** 2 + (b * Math.sin(w) + c * Math.sin(2 * w)) ** 2
  let db = 0
  for (const [b0, b1, b2, a1, a2] of filters)
    db += 10 * Math.log10(Math.max(1e-12, power(b0!, b1!, b2!) / power(1, a1!, a2!)))
  return db
}

/** Numbers in one slice of the meter: the loudest key, input and output as amplitudes,
 * and the deepest dip in dB. */
export const sliceSize = 4
/** Frames in one slice. 5.3 ms at 48 kHz is short enough to show the attack of a kick. */
export const sliceFrames = 256

export interface PumpReport {
  /** Slices since the last report, oldest first. */
  slices: Float32Array
  /** Where the threshold stands now, in dBFS. Auto moves it. */
  threshold: number
  /** How long the recovery takes now, in ms. Auto moves it too. */
  release: number
}

export function pumpKernel(
  rate: number,
  scales: PumpScales,
  filters: typeof keyFilters,
  taps: readonly number[],
  ahead: readonly number[],
  size = 4,
  span = 256,
) {
  const db = Math.LN10 / 20
  /** The share of a gap that closes in one frame, for a time constant in ms. */
  const ease = (ms: number) => -Math.expm1(-1000 / (rate * ms))
  const side = 2 * taps.length - 1

  // ── The key ─────────────────────────────────────────────────────────────
  let coefficients = [0, 1, 2].map(() => [1, 0, 0, 0, 0])
  // Two memories for each of three filters, for each ear.
  const held1 = new Float64Array(6)
  const held2 = new Float64Array(6)
  function filter(x: number, ear: number) {
    for (let i = 0; i < 3; i++) {
      const c = coefficients[i]!
      const n = 2 * i + ear
      const y = c[0]! * x + held1[n]!
      held1[n] = c[1]! * x - c[3]! * y + held2[n]!
      held2[n] = c[2]! * x - c[4]! * y
      x = y
    }
    return x
  }

  // ── The detector and the dip ────────────────────────────────────────────
  // All dips are positive numbers of dB.
  const swiftFall = 1 - ease(1.1)
  const slowFall = 1 - ease(12)
  const power2 = ease(2)
  const build = ease(185)
  const relax = ease(690)
  const gainGlide = ease(6)
  let crest = 0
  let power = 0
  let sustained = 0
  let dip = 0
  /** The dip when the recovery began, how far it has come (0 to 1), and frames left to hold. */
  let top = 0
  let along = 1
  let wait = 0

  let p: Patch | undefined
  let external = false
  let listening = false
  let pumping = true
  let slope = 0
  let knee = 0
  let depth = 0
  let rise = 1
  let holdFrames = 0
  let bend = 1
  let threshold = -24
  let releaseMs = 120
  let floor = 0
  let keyGoal = 1
  let keyGain = 1
  let outGoal = 1
  let outGain = 1
  let drive = 0
  let driveGoal = 0
  let started = false

  // Auto keeps the loudest recent key and the time between hits.
  let loudest = 0
  let armed = true
  // The first hit of a song has none before it to measure from.
  let sinceHit = Infinity
  let gap = 0
  const remember = 1 - ease(3000)

  function configure(next: Patch) {
    p = next
    coefficients = filters(rate, next, scales)
    pumping = next.circuit! >= 0.5
    slope = 1 - 1 / next.ratio!
    // Both circuits turn a corner harder than the dial says, as in Glue.
    knee = next.knee! * (pumping ? 0.35 : 1)
    depth = next.depth!
    // The dial names the time for 95 %, which is three time constants.
    rise = ease(scales.attack(next.attack!) / 3)
    holdFrames = Math.round((next.hold! * rate) / 1000)
    bend = scales.power(next.bend!)
    keyGoal = 10 ** (next.keyGain! / 20)
    outGoal = 10 ** (next.output! / 20)
    // How far each amplifier is pushed at full Color.
    driveGoal = (next.color! / 100) * (pumping ? 0.95 : 1.7)
    if (!started) {
      keyGain = keyGoal
      outGain = outGoal
      drive = driveGoal
      started = true
    }
  }

  /** Once per block: where the threshold and the recovery stand. */
  function settle() {
    const s = p!
    if (s.auto! >= 0.5) {
      // Put the threshold just so far under the loudest hit that it reaches Depth. Below
      // -60 dBFS there is only noise, and that must not pump.
      const wanted = 20 * Math.log10(Math.max(1e-6, loudest)) - depth / Math.max(0.05, slope) - knee / 2
      threshold = Math.max(-60, Math.min(0, wanted))
      // Be back shortly before the next hit. Until two hits have been heard the dial counts.
      releaseMs = gap
        ? Math.max(40, Math.min(1000, (800 * gap) / rate - s.hold! - scales.attack(s.attack!)))
        : scales.release(s.release!)
    } else {
      threshold = s.threshold!
      releaseMs = scales.release(s.release!)
    }
    floor = 10 ** ((threshold - knee / 2) / 20)
  }

  function follow(key: number) {
    crest = Math.max(crest * (pumping ? slowFall : swiftFall), key)
    let sensed = crest
    if (pumping) {
      // A third of it hears the power, which leans on the body of a kick behind its click.
      power += power2 * (key * key - power)
      sensed += 0.32 * (Math.sqrt(Math.max(0, power)) - sensed)
    }
    loudest = sensed > loudest ? loudest + (sensed - loudest) * 0.02 : loudest * remember

    let target = 0
    if (sensed > floor) {
      const over = Math.log(sensed) / db - threshold
      const excess = knee > 0 && over < knee / 2 ? (over + knee / 2) ** 2 / (2 * knee) : over
      target = Math.min(depth, slope * excess)
    }
    // A hit counts when the dip it asks for passes half of Depth, and the next one only
    // after it has been below a quarter.
    sinceHit++
    if (armed && target > depth / 2 && depth > 0) {
      armed = false
      // Within 100 ms it is still the same hit, whose wave has only gone through zero.
      if (sinceHit > 0.1 * rate) {
        if (sinceHit < 2.5 * rate) gap = gap ? gap + (sinceHit - gap) / 2 : sinceHit
        sinceHit = 0
      }
    } else if (target < depth / 4) armed = true

    if (target >= dip) {
      dip += (target - dip) * rise
      top = dip
      along = 0
      wait = holdFrames
    } else if (wait > 0) wait--
    else if (along < 1) {
      // The pumping circuit lets go more slowly after a single hit than in a dense passage.
      // Auto has measured the time there is, so nothing stretches it.
      const scale = pumping && p!.auto! < 0.5 ? 1.7 - 0.9 * sustained : 1
      along = Math.min(1, along + 1000 / (rate * releaseMs * scale))
      dip = Math.max(target, top * (1 - along) ** bend)
    } else dip = target
    const load = Math.min(1, target / 1.5)
    sustained += (load - sustained) * (load > sustained ? build : relax)
    return dip > 0 ? Math.exp(-db * dip) : 1
  }

  // ── The way through ─────────────────────────────────────────────────────
  // Two rings hold the strip for the lookahead, two the turned down sound for the filters.
  const mask = 1023
  const rings = [0, 1, 2, 3].map(() => new Float64Array(mask + 1))
  let at = 0
  function amplifier() {
    // What only the bent part needs: the input at the plain rate, its curve at the double
    // rate, and the slow average that a coupling capacitor takes away.
    const before = new Float64Array(64)
    const bent = new Float64Array(128)
    let n = 0
    let offset = 0
    function curve(x: number, amount: number) {
      const z = x * amount
      const y = x / Math.sqrt(1 + z * z)
      return pumping
        ? y * (1 - (0.28 * Math.abs(z)) / (1 + Math.abs(z))) - x
        : y * (1 + 0.19 * amount * y) - x
    }
    const drain = ease(25)
    /** Only the difference to the straight wire goes through the filters, so at Color 0
     * the sound is untouched. It is late by `side` frames. */
    return (x: number, amount: number) => {
      before[n & 63] = x
      // Halfway between two samples, at the double rate
      let middle = 0
      for (let i = 0; i < taps.length; i++)
        middle +=
          2 * taps[i]! * (before[(n - taps.length + 1 + i) & 63]! + before[(n - taps.length - i) & 63]!)
      // The sample that belongs beside it, as the filter's centre tap passes it
      const whole = before[(n - taps.length + 1) & 63]!
      bent[(2 * n) & 127] = curve(middle, amount)
      bent[(2 * n + 1) & 127] = curve(whole, amount)
      const centre = 2 * n + 1 - side - 1
      let y = 0.5 * bent[centre & 127]!
      for (let i = 0; i < taps.length; i++)
        y += taps[i]! * (bent[(centre + 2 * i + 1) & 127]! + bent[(centre - 2 * i - 1) & 127]!)
      n++
      offset += drain * (y - offset)
      return y - offset
    }
  }
  const amplifiers = [amplifier(), amplifier()]

  // ── The meter ───────────────────────────────────────────────────────────
  // Half a second of slices. A picture that asks less often misses the oldest.
  const room = 96
  const log = new Float32Array(room * size)
  let logged = 0
  let counted = 0
  let seenKey = 0
  let seenIn = 0
  let seenOut = 0
  let seenDip = 0
  function note(key: number, input: number, output: number) {
    if (key > seenKey) seenKey = key
    if (input > seenIn) seenIn = input
    if (output > seenOut) seenOut = output
    if (dip > seenDip) seenDip = dip
    if (++counted < span) return
    if (logged === room) {
      log.copyWithin(0, size)
      logged--
    }
    log.set([seenKey, seenIn, seenOut, seenDip], logged++ * size)
    counted = 0
    seenKey = seenIn = seenOut = seenDip = 0
  }
  function report(): PumpReport {
    const slices = log.slice(0, logged * size)
    logged = 0
    return { slices, threshold, release: releaseMs }
  }

  // Frames since anything came in. After the longest delay and a settled dip there is
  // nothing left to work out, and an idle strip must cost nothing.
  let quiet = Infinity

  function render(
    inL: Float32Array | undefined,
    inR: Float32Array | undefined,
    keyL: Float32Array | undefined,
    keyR: Float32Array | undefined,
    outL: Float32Array,
    outR: Float32Array,
  ) {
    const frames = outL.length
    if (!p) {
      outL.fill(0)
      outR.fill(0)
      return
    }
    const fromL = external ? keyL : inL
    const fromR = external ? (keyR ?? keyL) : (inR ?? inL)
    if (!inL && !fromL && quiet > mask + side && dip === 0 && crest < 1e-6) {
      outL.fill(0)
      outR.fill(0)
      for (let i = 0; i < frames; i++) note(0, 0, 0)
      sinceHit += frames
      return
    }
    settle()
    const lag = ahead[Math.round(p.ahead!)] ?? 0
    // One broken sample anywhere in the block breaks this sum.
    let sum = 0
    for (let i = 0; i < frames; i++) {
      const l = inL?.[i] ?? 0
      const r = inR ? inR[i]! : l
      keyGain += (keyGoal - keyGain) * gainGlide
      outGain += (outGoal - outGain) * gainGlide
      drive += (driveGoal - drive) * gainGlide
      const kl = filter((fromL?.[i] ?? 0) * keyGain, 0)
      const kr = filter((fromR?.[i] ?? 0) * keyGain, 1)
      const key = Math.max(Math.abs(kl), Math.abs(kr))
      quiet = l || r || key > 1e-9 ? 0 : quiet + 1
      const gain = follow(key)

      // The gain is ahead of the sound by the lookahead. Then both take the same way.
      rings[0]![at & mask] = l
      rings[1]![at & mask] = r
      const a = rings[0]![(at - lag) & mask]! * gain
      const b = rings[1]![(at - lag) & mask]! * gain
      // The straight wire waits for the filters of the bent part.
      rings[2]![at & mask] = a
      rings[3]![at & mask] = b
      let x = rings[2]![(at - side) & mask]!
      let y = rings[3]![(at - side) & mask]!
      if (drive > 1e-5) {
        x += amplifiers[0]!(a, drive)
        y += amplifiers[1]!(b, drive)
      }
      x *= outGain
      y *= outGain
      if (listening) {
        x = kl
        y = kr
      }
      sum += x + y
      at++
      outL[i] = x
      outR[i] = y
      note(key, Math.max(Math.abs(l), Math.abs(r)), Math.max(Math.abs(x), Math.abs(y)))
    }
    if (!Number.isFinite(dip + crest + power + sum + held1[4]! + held1[5]!)) {
      // It must not hold the strip down for good.
      dip = crest = power = sustained = top = loudest = 0
      along = 1
      held1.fill(0)
      held2.fill(0)
      for (const ring of rings) ring.fill(0)
      amplifiers[0] = amplifier()
      amplifiers[1] = amplifier()
      outL.fill(0)
      outR.fill(0)
    }
    if (dip < 1e-5 && along >= 1) dip = 0
  }

  return {
    configure,
    render,
    report,
    /** Whether another channel is the key. A silent channel then stays silent. */
    listenTo(other: boolean) {
      external = other
    },
    /** Put the key itself on the output, after its gain and filters. */
    audition(on: boolean) {
      listening = on
    },
  }
}
export type PumpKernel = ReturnType<typeof pumpKernel>
