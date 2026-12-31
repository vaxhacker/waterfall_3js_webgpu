/**
 * The sound of AUDIOWARMER. In order: low and high tone, the drive with a
 * compressor that lets go fast after a hit and slowly after a long loud part,
 * a soft bend that adds harmonics as the level grows, a gain that keeps the
 * loudness of the original, the blend, and a ceiling. The bend and the ceiling
 * run at four times a common sample rate.
 *
 * Loops take their numbers out of the objects first, each with a plus sign. The
 * plus says that it is a number. Without it the browser can lose sight of that
 * once many strips have a warmer, and then makes a small object for every sample.
 */
import type { triode } from '@waterfallsim/studio/audio/triode'
import type { oxide } from '@waterfallsim/studio/audio/oxide'
import type { bandBend } from '@waterfallsim/studio/scene/audiowarmer-bands'
import type { warmStage } from '@waterfallsim/studio/scene/audiowarmer-color'
import type { halfBand } from '@waterfallsim/studio/scene/half-band'
import type { squeeze, WarmFrame } from '@waterfallsim/studio/scene/audiowarmer-catalog'

export function warmKernel(
  rate: number, initial: WarmFrame, curve: typeof squeeze, half: typeof halfBand, narrow: Float64Array, wide: Float64Array,
  stage: typeof warmStage, pair: Float64Array, bend: typeof bandBend, valve: typeof triode, coating: typeof oxide,
) {
  // Levels are worked out once for so many frames, and glide between.
  const span = 16
  const times = rate < 80000 ? 4 : 2, fast = times * rate
  const ease = (seconds: number) => -Math.expm1(-span / (seconds * rate))
  const pole = (hz: number, at: number) => -Math.expm1(-2 * Math.PI * hz / at)
  const handEase = ease(.022), matchEase = ease(.003), window = ease(1.5), needleUp = ease(.03), needleDown = ease(.18)
  const slowUp = ease(.2)
  // A peak memory with a 100 ms time constant keeps individual cycles
  // from restarting the level match. The compressor has its own memory.
  // For the first two low-band attack times, average over about 1 ms
  // and slew the gain in half that time. Then restore the long average.
  const remember = 1 - ease(.1), entryEase = ease(.0005), forgetHit = 1 - ease(.001)
  const entryFrames = Math.round(.018 * rate)
  const recoverFrames = Math.round(.25 * rate), forgetSlowly = 1 - ease(.012)
  let recent = 0, entry = 0, up = 0, down = 0, recovery = 0
  const trackEntries = !!initial.highQualityAudio
  const lowPole = pole(110, rate), highPole = pole(5000, rate), weigh = pole(120, rate)
  const weighFast = pole(120, fast), settlePole = pole(6, fast)
  // Lows, middles, highs and the whole. Lows need a slower grip, or they distort.
  const grips = [ease(.009), ease(.003), ease(.0012), ease(.0025)] as const
  // Never change the topology between adjacent samples. During a switch,
  // render the two circuits at the same input and blend for 12 ms. New
  // requests during a fade coalesce to the most recent model.
  const fadeSamples = Math.round(.012 * fast)
  // The channels render in turn and have their own history.
  const colored = new Float64Array(span * times), incoming = new Float64Array(span * times)
  let model = 0, to = 0, requested = 0, faded = 0

  // The corners of the three bands. Two filters each, in a form that adds up to the whole again.
  const cross: [number, number] = [0, 0], nextCross: [number, number] = [0, 0]
  const threshold = new Float64Array(4), nextThreshold = new Float64Array(4)
  const makeBend = () => bend(rate, times, span, half, narrow, wide)
  function earParts() {
    const stock = coating(fast)
    return { stock, colour: stage(fast, pair, stock), tube: valve(fast), bends: [makeBend(), makeBend(), makeBend()] }
  }
  // The desk is upstream of the existing output color and limiter. Each
  // channel has its own feedback, transformer flux and slew history.
  let desk = 0, hp = 0, bleed = 0, floor = 0
  const ampSpeed = pole(55, fast), reset = pole(12, fast)
  const bite = Math.tan(Math.PI * 2700 / fast)

  // Original HD bends the way between two samples and not just the samples. Such a
  // stage answers with the mean of two, half a sample late and cos(πf/fast) down.
  // Warmth, Console and the color are three of them. Every one always takes its
  // mean, also while it has nothing to bend, so that no switch moves the sound in time.
  const hd = 5
  /** The mean of neighbors, `passes` times, and with `lift` the treble that all
   * three stages cost. `open` goes from 0, which changes nothing, to 1. */
  function follow(z: Float64Array, sound: Float64Array, count: number, passes: number, lift: boolean, open: number, dOpen: number) {
    // Nothing old may come back at the start of a change.
    if (!open) z.fill(sound[0]!, passes ? 0 : 3, lift ? 7 : 3)
    const steady = open === 1 && !dOpen
    let a = z[0]!, b = z[1]!, c = z[2]!, d = z[3]!, e = z[4]!, f = z[5]!, g = z[6]!
    for (let i = 0; i < count; i++) {
      const x = sound[i]!
      let y = x
      if (passes) {
        y = .5 * (x + a)
        a = x
      }
      if (passes === 3) {
        const once = .5 * (y + b)
        b = y
        y = .5 * (once + c)
        c = once
      }
      if (lift) {
        // With v = sin²(w/2) the loss is (1 − v)^1.5. These five weights are
        // 1 + 1.5v + 2.5v², which makes up for it within .05 dB up to 20 kHz.
        const now = y
        y = 2.6875 * e - d - f + .15625 * (now + g)
        g = f
        f = e
        e = d
        d = now
      }
      sound[i] = steady ? y : x + (open + i * dOpen) * (y - x)
    }
    z[0] = a
    z[1] = b
    z[2] = c
    z[3] = d
    z[4] = e
    z[5] = f
    z[6] = g
  }
  /** The knee of the first desk, and the area under it. */
  function area(x: number) {
    const a = Math.abs(x)
    if (a <= .32) return .5 * x * x
    const t = (a - .32) / .12
    return .0512 + .32 * (a - .32) + .0144 * (t + Math.log1p(Math.exp(-2 * t)) - Math.LN2)
  }
  function consoleChannel(seed: number) {
    let machine = 0, blend = 0, base = 0, leak = 0, dc = 0, hum = 0
    let iron = 0, magnet = 0, last = 0, band = 0, bottom = 0, edge = 0, under = 0
    const step = 1 / (.005 * fast), discharge = pole(40, rate)
    function clear() {
      base = leak = dc = hum = iron = magnet = last = band = bottom = 0
      machine = desk
      blend = +!!machine
    }
    function input(x: number, opposite: number) {
      if (!desk && !machine) return x
      // At zero cutoff the pole would freeze. Discharge the estimate over
      // about 4 ms so bypass releases the low end without a discontinuity.
      if (hp) base += hp * (x - base)
      else if (base) base = Math.abs(base) < 1e-10 ? 0 : base * (1 - discharge)
      leak += .25 * (opposite - leak)
      if (floor) {
        seed ^= seed << 13
        seed ^= seed >>> 17
        seed ^= seed << 5
        hum += .44 * (seed / 2147483648 - hum)
      }
      return x + blend * (bleed * leak - base + floor * hum * Math.min(1, Math.abs(x) * 800))
    }
    // Original HD also hands over both ends of the way that has x in its middle. They
    // come in an array, because two more numbers here would be two more objects a sample.
    function tick(x: number, tone: number, ends?: Float64Array) {
      if (machine !== desk) {
        blend = Math.max(0, blend - step)
        if (!blend) { clear(); blend = 0 }
      } else if (machine) blend = Math.min(1, blend + step)
      if (!machine) return x
      let y = x
      if (machine === 1) {
        // Compact IC summing amp. A narrow soft knee meets hard rails.
        if (ends && Math.abs(ends[1]! - ends[0]!) > 1e-5) {
          // The mean of the knee over the way. Under a step of 1e-5 the difference
          // of two areas is the less exact one. Both are within 2e-11 there.
          const from = ends[0]!, till = ends[1]!, start = from === edge ? under : area(from)
          edge = till
          under = area(till)
          y = (under - start) / (till - from)
        } else {
          const a = Math.abs(x)
          y = a <= .32 ? x : Math.sign(x) * (.32 + .12 * Math.tanh((a - .32) / .12))
        }
      } else if (machine === 2) {
        // Smooth input pair, mild high frequency slew limiting.
        const a = Math.tanh(1.1 * x) / 1.1
        y = last + Math.max(-.13, Math.min(.13, a - last))
      } else if (machine === 3) {
        const a = x / Math.sqrt(1 + 2.4 * x * x)
        y = a * (1 + .12 * a) - .09 * (a - last)
      } else if (machine === 4) {
        // The transformer sees the long excursions at low frequencies.
        iron += ampSpeed * (x - iron)
        magnet += ampSpeed * (Math.tanh(3.8 * iron) - magnet)
        const a = Math.tanh(1.7 * x + .38 * (iron - magnet / 3.8)) / 1.7
        y = a * (1 + .26 * a)
      } else if (machine === 5) {
        const a = x + .19 * (x - last)
        y = a / Math.sqrt(1 + .88 * a * a)
      } else {
        // Discrete stage with a presence band that narrows with boost.
        const k = 1 / (.7 + Math.min(3, Math.abs(tone) * 2.5))
        const v = (band + bite * (x - bottom)) / (1 + bite * (bite + k))
        band = 2 * v - band
        bottom += 2 * bite * v
        const a = x + k * v * (.18 + .25 * tone)
        y = Math.tanh(1.45 * a) / 1.45
      }
      last = y
      dc += reset * (y - x - dc)
      return x + blend * (y - x - dc)
    }
    return { clear, input, tick, get idle() { return !desk && !machine } }
  }
  const ears = [0, 1].map(id => ({
    line: consoleChannel(0x194a2b1 ^ (id * 0x72ef1)),
    low: 0, high: 0, weight: 0, weightWet: 0, rest: 0, ...earParts(),
    split: new Float64Array(6), turn: new Float64Array(2),
    ways: Array.from({ length: 4 }, () => new Float64Array(7)), ends: new Float64Array(2),
    tone: new Float64Array(span), plain: new Float64Array(span),
    lows: new Float64Array(span), middles: new Float64Array(span), highs: new Float64Array(span),
    wet: new Float64Array(times * span), dry: new Float64Array(times * span), middle: new Float64Array(2 * span),
    wetNarrow: half(narrow), wetWide: half(wide), dryNarrow: half(narrow), dryWide: half(wide),
  }))
  const levels = { knee: 24, push: 1, low: 0, high: 0, three: 0, output: 1, mix: 1, ceiling: 1, volume: 1 }
  const goals = { ...levels }, was = { ...levels }
  // For lows, middles, highs and the whole: what holds after a hit, what holds after a long loud part, and the gain.
  const quickHold = new Float64Array(4), longHold = new Float64Array(4), gain = new Float64Array(4).fill(1), gainWas = new Float64Array(4).fill(1)
  // The loudest sample of each in this span, and how far it is held back in dB
  const peaks = new Float64Array(4), backs = new Float64Array(4), aims = new Float64Array(4).fill(1)
  const quickRelease = new Float64Array(4), longRelease = new Float64Array(4)
  // Loudness of the original, now and over the last second or two, and of the warm sound, the gain that makes them equal and the usual level in dB,
  // then the two needles and the share of harmonics. In one object, which is written in place.
  const calm = { power: 0, dry: 0, wet: 0, fair: 0, sent: 0, match: 1, usual: -30, needle: -60, held: 0, heat: 0 }
  const now = { ...calm }
  let quiet = true, begun = false, lasting = 1, carried = 1
  let splitLive = false, dryLive = false
  // Level into the heat in dB, the most that is held back in dB, the same for each band, harmonics 0 to 1, loudest out, match in dB
  const meter = new Float32Array(8)

  function take(s: WarmFrame) {
    desk = Math.round(s.audioWarmMachine ?? 0)
    hp = pole(s.audioWarmHP ?? 0, rate)
    bleed = (s.audioWarmBleed ?? 0) * .00035
    floor = ((s.audioWarmNoise ?? 0) * .01) ** 2 * .0012
    const id = Math.round(s.audioWarmModel ?? 0)
    requested = id >= 0 && id <= hd ? id : 0
    if (quiet) model = to = requested
    goals.push = 10 ** (s.audioWarmDrive / 20)
    goals.low = 10 ** (s.audioWarmLow / 20) - 1
    goals.high = 10 ** (s.audioWarmHigh / 20) - 1
    goals.three = s.audioWarmBands >= .5 ? 1 : 0
    goals.output = 10 ** (s.audioWarmOutput / 20)
    goals.mix = s.audioWarmMix / 100
    goals.ceiling = 10 ** (s.audioWarmCeiling / 20)
    goals.volume = s.loudness ?? 1
    goals.knee = s.audioWarmKnee ?? 24
    nextCross[0] = Math.tan(Math.PI * (s.audioWarmLowHz ?? 170) / rate)
    nextCross[1] = Math.tan(Math.PI * Math.min(.44 * rate, s.audioWarmHighHz ?? 2800) / rate)
    nextThreshold[0] = s.audioWarmLowLimit ?? 0
    nextThreshold[1] = s.audioWarmMidLimit ?? 0
    nextThreshold[2] = s.audioWarmHighLimit ?? 0
    if (quiet) {
      cross[0] = nextCross[0]
      cross[1] = nextCross[1]
      threshold.set(nextThreshold)
      levels.knee = goals.knee
    }
    const speed = s.audioWarmSpeed / 100, release = s.audioWarmRelease ?? 1
    for (let band = 0; band < 4; band++) {
      const scale = band === 0 ? s.audioWarmLowRelease : band === 1 ? s.audioWarmMidRelease : band === 2 ? s.audioWarmHighRelease : 1
      const length = release * (scale ?? 1)
      quickRelease[band] = ease(.3 * .1 ** speed * length)
      longRelease[band] = ease(2.6 * .13 ** speed * length)
    }
    for (const ear of ears) {
      ear.bends[0]!.set(s.audioWarmLowBend ?? 0, quiet)
      ear.bends[1]!.set(s.audioWarmMidBend ?? 0, quiet)
      ear.bends[2]!.set(s.audioWarmHighBend ?? 0, quiet)
      ear.tube.set(s.audioWarmValve ?? 0, s.audioWarmGrid ?? 12, (s.audioWarmCathode ?? 100) / 100, (s.audioWarmSag ?? 60) / 100)
      ear.stock.set(s.audioWarmStock ?? 0, (s.audioWarmBias ?? 0) / 100, (s.audioWarmFlux ?? 40) / 100)
    }
  }
  take(initial)
  Object.assign(levels, goals)

  const decibels = (x: number) => 20 * Math.log10(Math.max(1e-6, x))

  /** Split a tuned ear into three bands that add up to the whole again, only turned in phase. */
  function split(ear: typeof ears[number], frames: number) {
    const { tone, lows, middles, highs, split: z } = ear
    // A split adds up to 2·down + 2·band − x, an all-pass response. It preserves
    // amplitude but rotates phase. Sending the low branch through the same upper
    // corner as the middle and high branches gives the sum both rotations.
    const g = cross[0], h = cross[1], g1 = 1 / (1 + g * (g + 2)), h1 = 1 / (1 + h * (h + 2))
    let a = z[0]!, b = z[1]!, c = z[2]!, d = z[3]!, e = z[4]!, f = z[5]!
    for (let i = 0; i < frames; i++) {
      const x = tone[i]!
      let band = (a + g * (x - b)) * g1, down = b + g * band
      a = 2 * band - a
      b = 2 * down - b
      const above = 2 * band + down - x // the high part, turned over so that both add up
      const below = down
      // The lows take the same turn at the upper corner as what is split there.
      band = (c + h * (below - d)) * h1
      down = d + h * band
      c = 2 * band - c
      d = 2 * down - d
      lows[i] = 2 * down + 2 * band - below
      band = (e + h * (above - f)) * h1
      down = f + h * band
      e = 2 * band - e
      f = 2 * down - f
      middles[i] = down
      highs[i] = 2 * band + down - above
    }
    z[0] = a
    z[1] = b
    z[2] = c
    z[3] = d
    z[4] = e
    z[5] = f
  }

  /** The original, turned in phase like the three bands, so that a blend of both has no holes. */
  function turned(ear: typeof ears[number], input: Float32Array | undefined, start: number, frames: number) {
    const { plain, turn } = ear
    // At frequency f put u = tan(πf/rate). Each corner c in cross turns phase by
    // −2 atan(u/c). At u² = cross[0]·cross[1] the angles add to −π. At 48 kHz
    // that's 693.37 Hz. A 50/50 mix of the unity-gain band sum and an unturned
    // sine nearly nulls there. These two first-order sections match the dry phase.
    const g = cross[0] / (1 + cross[0]), h = cross[1] / (1 + cross[1])
    const slope = (levels.three - was.three) / frames
    let a = turn[0]!, b = turn[1]!, share = +was.three
    for (let i = 0; i < frames; i++) {
      const x = input ? input[start + i]! : 0
      let step = (x - a) * g, low = step + a
      a = low + step
      const once = 2 * low - x
      step = (once - b) * h
      low = step + b
      b = low + step
      share += slope
      plain[i] = x + share * (2 * low - once - x)
    }
    turn[0] = a
    turn[1] = b
    return plain
  }

  /** Work out the gain of one band from its loudest sample. */
  function hold(band: number) {
    const target = curve(decibels(peaks[band]! * levels.push) - threshold[band]!, levels.knee)
    const quickFall = quickRelease[band]!, longFall = longRelease[band]!
    const quick = quickHold[band]!, long = longHold[band]!
    quickHold[band] = quick + (target - quick) * (target > quick ? grips[band]! : quickFall)
    longHold[band] = long + (.8 * target - long) * (.8 * target > long ? slowUp : longFall)
    // Both memories store positive gain reduction in dB. Use the stronger of the fast
    // peak response and the slower sustained response. Adding them would compress a
    // long note twice.
    const back = Math.max(quickHold[band]!, longHold[band]!)
    gain[band] = levels.push * 10 ** (-back / 20)
    backs[band] = back
    // Where the gain is heading while the grip closes on a new peak
    aims[band] = target > back ? levels.push * 10 ** (-target / 20) : gain[band]!
  }
  /** What Heat does to the power of this sound once the grip has closed on it,
   * and how much of the power now is left by then. The soft bend holds a peak
   * down as well, so both gains go through it first. */
  function foresee() {
    let plain = 0, heard = 0, aim = 0
    for (let band = levels.three > .5 ? 0 : 3, last = levels.three > .5 ? 3 : 4; band < last; band++) {
      const peak = 2.25 * peaks[band]! * peaks[band]!
      plain += peak
      heard += peak * gain[band]! * gain[band]!
      aim += peak * aims[band]! * aims[band]!
    }
    if (plain < 1e-12) return
    lasting = aim * (1 + heard) / (heard * (1 + aim))
    carried = aim / (plain * (1 + aim))
  }

  // The averages of Original HD shrink with the other two. After a change of
  // model it goes on from their ratio.
  function forgetBy(part: number) {
    now.dry *= part
    now.wet *= part
    now.fair *= part
    now.sent *= part
  }
  // The 1.5 s average includes the quiet passage that Heat lifted.
  // After a 12 dB step, give that history just one span's weight,
  // scaling both powers together so the current ratio doesn't jump.
  function matchPower(peak: number, energy: number, frames: number) {
    // Confirm the rise for 1.5 ms to ignore isolated spikes. Allow
    // 6 ms for a bass zero crossing, half that for a >20 dB drop.
    const rising = now.dry > 1e-10 && peak > Math.max(.001, 4 * recent)
    up = rising ? up + frames : 0
    down = peak < .25 * recent ? down + (peak < .1 * recent ? 2 : 1) * frames : 0
    if (up >= .0015 * rate || down >= .006 * rate) {
      forgetBy(window)
      // Track the compressor's release for a quarter second on the
      // way back down, or the loud gain lifts the next quiet phrase.
      recovery = down ? recoverFrames : 0
      entry = entryFrames
      recent = peak
      up = down = 0
    } else {
      if (!rising) recent = Math.max(peak, recent * remember)
      entry = Math.max(0, entry - frames)
      recovery = Math.max(0, recovery - frames)
    }
    if (!entry && !recovery) return now.power
    const decay = entry ? forgetHit : forgetSlowly
    forgetBy(decay)
    // In the short window, the interpolator's two frames of lag
    // account for about one eighth of a 16-frame span.
    return .125 * now.power + .875 * energy
  }

  function clear() {
    for (const ear of ears) {
      ear.low = ear.high = ear.weight = ear.weightWet = ear.rest = 0
      ear.line.clear()
      ear.colour.clear()
      ear.tube.clear()
      for (const band of ear.bends) band.clear()
      ear.split.fill(0)
      ear.turn.fill(0)
      for (const way of ear.ways) way.fill(0)
      for (const way of [ear.wetNarrow, ear.wetWide, ear.dryNarrow, ear.dryWide]) way.clear()
    }
    now.power = recent = entry = up = down = recovery = 0
    splitLive = dryLive = false
    quiet = true
    model = to = requested
    begun = false
  }
  function forget() {
    clear()
    quickHold.fill(0)
    longHold.fill(0)
    Object.assign(now, calm)
  }

  function process(
    _time: number, left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array,
  ) {
    const frames = outL.length
    let loud = 0
    if (left) {
      const r = right ?? left
      for (let i = 0; i < frames; i++) loud = Math.max(loud, Math.abs(left[i]!), Math.abs(r[i]!))
    }
    if (quiet && !(loud > 1e-9)) {
      outL.fill(0)
      outR.fill(0)
      // Let go as if the time had been played, so that nothing jumps when sound returns.
      const spans = frames / span
      for (let band = 0; band < 4; band++) {
        quickHold[band] = quickHold[band]! * (1 - quickRelease[band]!) ** spans
        longHold[band] = longHold[band]! * (1 - longRelease[band]!) ** spans
      }
      now.needle = Math.max(-60, now.needle - .6)
      now.held *= .96
      now.heat *= .96
      meter[0] = now.needle
      meter[1] = now.held
      meter[2] = meter[3] = meter[4] = 0
      meter[5] = now.heat
      meter[6] = 0
      Object.assign(levels, goals)
      return
    }
    // Input and bleed run before the oversampled colour stage advances
    // its selectors. Latch the desk chosen during silence on frame zero.
    if (quiet) for (const ear of ears) ear.line.clear()
    quiet = false
    let sum = 0, out = 0
    for (let start = 0; start < frames; start += span) {
      const some = Math.min(span, frames - start), many = times * some
      // The volume in front of Master is taken off ahead of the heat and put back behind it.
      const raiseWas = 1 / levels.volume
      let outputWas = levels.output * now.match * levels.volume
      was.push = levels.push
      was.mix = levels.mix
      was.three = levels.three
      was.ceiling = levels.ceiling
      levels.knee += (goals.knee - levels.knee) * handEase
      for (let i = 0; i < 2; i++) cross[i] = cross[i]! + (nextCross[i]! - cross[i]!) * handEase
      for (let i = 0; i < 3; i++) threshold[i] = threshold[i]! + (nextThreshold[i]! - threshold[i]!) * handEase
      levels.push += (goals.push - levels.push) * handEase
      levels.low += (goals.low - levels.low) * handEase
      levels.high += (goals.high - levels.high) * handEase
      levels.output += (goals.output - levels.output) * handEase
      levels.mix += (goals.mix - levels.mix) * handEase
      levels.ceiling += (goals.ceiling - levels.ceiling) * handEase
      levels.three += (goals.three - levels.three) * handEase
      levels.volume += (goals.volume - levels.volume) * handEase
      if (Math.abs(levels.three - goals.three) < 1e-4) levels.three = goals.three
      if (Math.abs(levels.mix - goals.mix) < 1e-4) levels.mix = goals.mix
      const single = was.three < 1 || levels.three < 1, triple = was.three > 0 || levels.three > 0

      // Let both sides of each fade run to the stop. Then discard the
      // samples held by that branch once. A sounding right ear keeps
      // this strip awake even if the left has been silent for minutes.
      // Reopening Three or turning Mix down mustn't bring an old left
      // transient back with it. The active path keeps its own history.
      const blended = was.mix < 1 || levels.mix < 1
      if (splitLive && !triple) {
        for (const ear of ears) {
          ear.split.fill(0)
          for (const band of ear.bends) band.clear()
        }
      }
      if (dryLive && !blended) {
        for (const ear of ears) {
          ear.turn.fill(0)
          ear.dryNarrow.clear()
          ear.dryWide.clear()
          ear.ways[2]!.fill(0)
        }
      }
      splitLive = triple
      dryLive = blended

      // Tone, and the loudness of the original
      let power = 0, whole = 0
      const dRaise = (1 / levels.volume - raiseWas) / some
      const lowTone = +levels.low, highTone = +levels.high
      peaks.fill(0)
      for (let n = 0; n < 2; n++) {
        const ear = ears[n]!, input = n ? right ?? left : left, { tone } = ear
        let low = +ear.low, high = +ear.high, weight = +ear.weight, raise = raiseWas
        for (let i = 0; i < some; i++) {
          raise += dRaise
          const direct = input ? input[start + i]! * raise : 0
          const other = n ? left : right ?? left
          const x = ear.line.input(direct, bleed && other ? other[start + i]! * raise : 0)
          weight += weigh * (x - weight)
          power += (x - weight) * (x - weight)
          low += lowPole * (x - low)
          const y = x + lowTone * low
          high += highPole * (y - high)
          tone[i] = y + highTone * (y - high)
          const size = Math.abs(tone[i]!)
          if (size > whole) whole = size
        }
        ear.low = low
        ear.high = high
        ear.weight = weight
        if (triple) {
          split(ear, some)
          const { lows, middles, highs } = ear
          let a = peaks[0]!, b = peaks[1]!, c = peaks[2]!
          for (let i = 0; i < some; i++) {
            a = Math.max(a, Math.abs(lows[i]!))
            b = Math.max(b, Math.abs(middles[i]!))
            c = Math.max(c, Math.abs(highs[i]!))
          }
          peaks[0] = a
          peaks[1] = b
          peaks[2] = c
        }
      }
      peaks[3] = whole

      // The grip on each band
      gainWas.set(gain)
      if (single) hold(3)
      if (triple) for (let band = 0; band < 3; band++) hold(band)
      const back = levels.three > .5 ? Math.max(backs[0]!, backs[1]!, backs[2]!) : backs[3]!
      if (!begun) {
        begun = true
        gainWas.set(gain)
      }
      const level = decibels(whole * levels.push)
      now.needle += (Math.max(-60, level) - now.needle) * (level > now.needle ? needleUp : needleDown)
      now.held += (back - now.held) * (back > now.held ? needleUp : needleDown)

      // Loudness: what goes out is measured below, before this gain. The measure is slow, but
      // the gain follows it at once, or the first loud sound after a quiet part would be
      // swallowed. A turn of the drive changes the measure by what it will do, not after the window.
      if (whole > .0003) now.usual += (decibels(whole) - now.usual) * window
      if (levels.push !== was.push) {
        const hot = decibels(levels.push), before = decibels(was.push)
        const change = 10 ** ((hot - curve(now.usual + hot, levels.knee) - before + curve(now.usual + before, levels.knee)) / 10)
        now.wet *= change
        now.fair /= change
      }

      if (model === to && model !== requested) {
        to = requested
        faded = 0
        for (const ear of ears) ear.colour.clear(to)
      }
      const switching = model !== to
      // How far Original HD is in, as a straight line over this span
      const cleanWas = +(model === hd), cleanTo = +(to === hd)
      const clean = cleanWas + (cleanTo - cleanWas) * Math.min(1, faded / fadeSamples)
      const dClean = switching ? (cleanWas + (cleanTo - cleanWas) * Math.min(1, (faded + many) / fadeSamples) - clean) / many : 0
      const smooth = clean > 0 || dClean > 0

      // Heat lifts quiet sound far more than loud sound. An average of what goes out
      // still hears the quiet part long after a loud one has begun, and holds it 9 to
      // 13 dB down. Saved songs have that. Original HD averages the change instead, by how
      // loud the original is, and measures only what the forecast leaves open.
      foresee()
      now.fair += (power / some / carried - now.fair) * window
      // `fair` holds this span and the one before. `dry` holds neither yet, and beside
      // it a loud note after near silence would jump out by up to 12 dB.
      const before = now.dry + (now.power - now.dry) * window, same = before + (power / some - before) * window
      const guess = 1 / gain[levels.three > .5 ? 1 : 3]!
      const wanted = now.wet > 1e-12 ? Math.sqrt(now.dry / now.wet) : guess
      if (now.dry > 0) {
        let aim = wanted
        if (smooth && now.sent > 0) aim += clean * (Math.sqrt(now.fair / same * Math.min(4, Math.max(.25, now.dry / now.sent))) - wanted)
        now.match += (Math.min(4, Math.max(.01, aim)) - now.match) * (entry > 0 ? entryEase : matchEase)
      }
      else {
        now.match = guess
        // Start both ends of the first ramp with compensated gain.
        outputWas = levels.output * guess * levels.volume
      }
      const outputNow = levels.output * now.match * levels.volume
      let bent = 0, straight = 0, wetSum = 0
      for (let n = 0; n < 2; n++) {
        const ear = ears[n]!, { tone, wet, dry, middle, lows, middles, highs } = ear
        // Together again, still at the rate of the sound
        const step = 1 / some, threeWas = +was.three, change = levels.three - threeWas
        for (let i = 0; i < some; i++) {
          const at = (i + 1) * step, three = threeWas + change * at
          let y = 0
          if (single) y = (1 - three) * tone[i]! * (gainWas[3]! + (gain[3]! - gainWas[3]!) * at)
          if (triple) {
            y += three * (lows[i]! * (gainWas[0]! + (gain[0]! - gainWas[0]!) * at) +
              middles[i]! * (gainWas[1]! + (gain[1]! - gainWas[1]!) * at) + highs[i]! * (gainWas[2]! + (gain[2]! - gainWas[2]!) * at))
          }
          tone[i] = y
        }
        if (times === 4) {
          ear.wetNarrow.up(tone, 0, some, middle)
          ear.wetWide.up(middle, 0, 2 * some, wet)
        } else ear.wetWide.up(tone, 0, some, wet)
        if (smooth) follow(ear.ways[0]!, wet, many, 1, !triple, clean, dClean)
        // Add the individual bands' nonlinear residuals at the internal rate.
        if (triple) {
          ear.bends[0]!.add(lows, wet, some, gainWas[0]!, gain[0]!, threeWas, change, clean, dClean)
          ear.bends[1]!.add(middles, wet, some, gainWas[1]!, gain[1]!, threeWas, change, clean, dClean)
          ear.bends[2]!.add(highs, wet, some, gainWas[2]!, gain[2]!, threeWas, change, clean, dClean)
          if (smooth) follow(ear.ways[0]!, wet, many, 0, true, clean, dClean)
        }
        if (ear.tube.active) {
          for (let i = 0; i < many; i++) wet[i] = ear.tube.tick(wet[i]!)
        }
        const input = n ? right ?? left : left
        if (blended) {
          const plain = turned(ear, input, start, some)
          if (times === 4) {
            ear.dryNarrow.up(plain, 0, some, middle)
            ear.dryWide.up(middle, 0, 2 * some, dry)
          } else ear.dryWide.up(plain, 0, some, dry)
          if (smooth) follow(ear.ways[2]!, dry, many, 3, true, clean, dClean)
        }

        let rest = +ear.rest, weightWet = +ear.weightWet
        let volume = outputWas, mix = +was.mix, ceiling = +was.ceiling
        const dVolume = (outputNow - outputWas) / many, dMix = (levels.mix - was.mix) / many
        const dCeiling = (levels.ceiling - was.ceiling) / many
        // Without a desk there is nothing to do, except for the mean.
        if (ear.line.idle) {
          if (smooth) follow(ear.ways[1]!, wet, many, 1, false, clean, dClean)
        } else if (smooth) {
          const way = ear.ways[1]!, { ends } = ear
          let last = clean ? way[0]! : wet[0]!
          for (let i = 0; i < many; i++) {
            const x = wet[i]!, open = clean + i * dClean, from = open === 1 ? last : x + open * (last - x)
            last = x
            ends[0] = from
            ends[1] = x
            wet[i] = ear.line.tick(.5 * (x + from), highTone, ends)
          }
          way[0] = last
        } else for (let i = 0; i < many; i++) wet[i] = ear.line.tick(wet[i]!, highTone)
        ear.colour.render(model, wet, colored, many)
        if (switching) ear.colour.render(to, wet, incoming, many)
        // What the needle compares the color with comes just as late.
        if (smooth) follow(ear.ways[3]!, wet, many, 1, false, clean, dClean)
        for (let i = 0; i < many; i++) {
          const x = wet[i]!
          let y = colored[i]!
          if (switching) {
            const fraction = Math.min(1, (faded + i + 1) / fadeSamples)
            y += fraction * (incoming[i]! - y)
          }
          bent += Math.abs(y - x)
          straight += Math.abs(x)
          weightWet += weighFast * (y - weightWet)
          wetSum += (y - weightWet) * (y - weightWet)
          volume += dVolume
          mix += dMix
          ceiling += dCeiling
          y *= volume
          if (blended) y = dry[i]! + mix * (y - dry[i]!)
          // The bend leans to one side. What is left of that behind the ceiling is taken off ahead of it.
          y -= rest
          // Straight up to 2 dB below the ceiling, then a soft way to it
          const knee = .8 * ceiling, over = Math.abs(y) - knee
          if (over > 0) {
            const t = over / (ceiling - knee)
            y = Math.sign(y) * (knee + (ceiling - knee) * t / Math.sqrt(1 + t * t))
          }
          rest += settlePole * y
          wet[i] = y
        }
        ear.rest = rest
        ear.weightWet = weightWet

        const output = n ? outR : outL
        if (times === 4) {
          ear.wetWide.down(wet, 2 * some, middle, 0)
          ear.wetNarrow.down(middle, some, output, start)
        } else ear.wetWide.down(wet, some, output, start)
        // Coming back down can lift a peak by a hair. The ceiling holds all the same.
        const top = Math.min(was.ceiling, levels.ceiling)
        for (let i = start; i < start + some; i++) {
          const y = output[i]!, size = Math.abs(y)
          if (size > top) output[i] = Math.sign(y) * top
          sum += size
          if (size > out) out = Math.min(size, top)
        }
      }
      if (switching) {
        faded += many
        if (faded >= fadeSamples) model = to
      }
      // The warm sound comes a few samples late, so it is compared with the original of one span ago.
      // Original HD follows an entry by itself, from averages that have to stay whole.
      if (smooth) entry = up = down = recovery = 0
      const dry = trackEntries && !smooth ? matchPower(whole, power / some, some) : now.power
      now.dry += (dry - now.dry) * window
      now.power = power / some
      now.wet += (wetSum / many - now.wet) * window
      if (now.dry > 0) {
        // Lined up in the same way, or the first span of that note counts hundreds of
        // times and the note stays 6 dB down.
        now.sent += (now.fair / same * wetSum / many * lasting - now.sent) * window
      }
      now.heat += ((straight > 1e-7 ? bent / straight : 0) - now.heat) * needleDown
    }
    if (!(sum < 1e9)) {
      forget()
      outL.fill(0)
      outR.fill(0)
      out = 0
    } else if (loud <= 1e-9 && out <= 1e-9) clear()
    meter[0] = now.needle
    meter[1] = now.held
    for (let band = 0; band < 3; band++) meter[2 + band] = backs[levels.three < .5 ? 3 : band]!
    meter[5] = now.heat
    meter[6] = Math.max(out, meter[6]! * .96)
    meter[7] = decibels(now.match)
  }
  const panel = new Float32Array(4)
  return {
    process, update: take, meter,
    get valves() {
      const left = ears[0]!.tube
      return !quiet && left.active ? left.probe(ears[1]!.tube.meter, panel) : undefined
    },
  }
}
