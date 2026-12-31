export interface LimiterProgramSettings {
  /** Slow RMS threshold relative to the ceiling, 0 disables leveling. */
  levelDb: number
  attackMs: number
  releaseMs: number
  kneeDb: number
  /** Stereo coupling of the main gain in [0, 1]. */
  link: number
  order: number
  /** Transient lift in [0, 1.25] and masking constraint in [0, 1]. */
  enhance: number
  masking: number
  safe: boolean
}

/**
 * Causal program stage. Leave the onset above the ceiling for the subsequent
 * independent lookahead stage. All frequency analysis lives on the sidechain.
 * Self-contained so the same factory can be serialized into an AudioWorklet.
 */
export function createLimiterProgram(rate: number) {
  const db = Math.LN10 / 20
  const time = (ms: number) => -Math.expm1(-1000 / (rate * ms))
  const levelWindow = time(140), levelAttack = time(220), levelRelease = time(1100)
  const memory = time(45), decay = 1 - time(5), evidence = 1 - time(1)
  // Require a full half-cycle at 40 Hz free of new attacks. Use the
  // same 4.8 dB crest test as enhancement, separately for each ear.
  const steady = Math.ceil(.0125 * rate)
  const slew = time(4), open = time(.3), close = time(3)
  let threshold = 0, attack = 0, fast = 0, slow = 0, knee = 0, edge = 1
  let link = 1, order = 0, enhance = 0, masking = 0, safe = 1
  let linkTo = 1, orderTo = 0, enhanceTo = 0, maskingTo = 0, safeTo = 1
  let start = true, analyze = false, average = 0, levelDb = 0, side = 0, total = 0
  // A peak follower bridges bass zero crossings. Blend the quicker
  // release in gradually from a quarter to an eighth of the ceiling.
  const gapDecay = 1 - time(8)
  let gapRelease = 0, sparseRelease = 0
  // A second, linear peak hold must fall for at least 3 ms after a
  // peak reaches one eighth of the ceiling. It bridges bass zero crossings.
  const drop = 1000 / (rate * 6)
  const gapMemory = time(120)
  let gapWindow = 0, gapLevelRelease = 0, gapEdge = 0, linkedPeak = 0
  function configure(s: LimiterProgramSettings, recoverInGaps = false) {
    gapRelease = recoverInGaps ? time(Math.max(8, .08 * s.releaseMs)) : 0
    sparseRelease = recoverInGaps ? time(Math.max(2, .01 * s.releaseMs)) : 0
    threshold = s.levelDb
    gapEdge = gapRelease && threshold < 0 ? .5 * Math.min(.25, Math.exp(threshold * db)) : 0
    if (!gapEdge) linkedPeak = 0
    gapWindow = time(Math.max(8, .04 * s.releaseMs))
    gapLevelRelease = time(Math.max(60, .5 * s.releaseMs))
    attack = time(s.attackMs)
    fast = time(.5 * s.releaseMs)
    slow = time(1.5 * s.releaseMs)
    knee = s.kneeDb
    edge = Math.exp(-.5 * knee * db)
    linkTo = s.link
    orderTo = s.order === 2 ? 1 : 0
    enhanceTo = s.enhance
    analyze ||= enhanceTo > 0
    maskingTo = s.masking
    safeTo = s.safe ? 1 : 0
    if (start) {
      start = false
      link = linkTo
      order = orderTo
      enhance = enhanceTo
      masking = maskingTo
      safe = safeTo
    }
  }

  // Each biquad sees the reference and the *proposed change* separately.
  // Measure power in both filtered signals. A single broadband gain estimate
  // would miss sidebands appearing in previously quiet frequency regions.
  const integrate = time(1.5), forward = time(18)
  function band(hz: number, budget: number) {
    const w = 2 * Math.PI * hz / rate
    const alpha = Math.sin(w) / 2 // constant peak gain, Q = 1
    const b = alpha / (1 + alpha), a = 2 * Math.cos(w) / (1 + alpha), c = (1 - alpha) / (1 + alpha)
    return { a, b, c, budget, x1: 0, x2: 0, e1: 0, e2: 0, power: 0, error: 0 }
  }
  function auditoryProbe() {
    // Broad, overlapping bands. The allowed error fraction is smallest
    // around 3 kHz. These are engineering weights for a relative estimate,
    // without a calibrated sound pressure level or an audibility guarantee.
    const centers = [90, 310, 950, 2800, 5600, 10500, 16500]
    const budgets = [.032, .018, .009, .003, .007, .02, .055]
    const bands = centers.filter(hz => hz < rate * .46).map((hz, i) => band(hz, budgets[i]!))
    let x1 = 0, x2 = 0, e1 = 0, e2 = 0
    return (sample: number, delta: number) => {
      const dx = sample - x2, de = delta - e2
      x2 = x1
      x1 = sample
      e2 = e1
      e1 = delta
      for (let i = 0; i < bands.length; i++) {
        const f = bands[i]!
        const x = f.b * dx + f.a * f.x1 - f.c * f.x2
        const e = f.b * de + f.a * f.e1 - f.c * f.e2
        f.x2 = f.x1
        f.x1 = x
        f.e2 = f.e1
        f.e1 = e
        const power = x * x
        f.power += (power - f.power) * (power > f.power ? integrate : forward)
        f.error += (e * e - f.error) * integrate
      }
      // Forward masking decays over 18 ms. Allow more spreading up in
      // frequency than down. The floor keeps quiet tails well conditioned.
      let ratio = 0
      for (let i = 0; i < bands.length; i++) {
        const f = bands[i]!
        const spread = f.power + .15 * (bands[i - 1]?.power ?? 0) + .04 * (bands[i + 1]?.power ?? 0)
        ratio = Math.max(ratio, f.error / (spread * f.budget + 1e-11))
      }
      return ratio
    }
  }

  function channel() {
    const probe = auditoryProbe()
    let sustained = 0
    let power = 0, peak = 0, prior = 0, first = 0, second = 0, lift = 0, allowance = 1
    let recent = 0, support = 0, density = 0, recentGaps = 0
    function detect(x: number, input: number, other: number) {
      if (gapRelease) recent = Math.max(Math.min(1, Math.abs(input)), recent * gapDecay)
      const square = x * x
      power += (square - power) * memory
      peak = Math.max(square, peak * decay)
      sustained = power >= .25 && peak <= 3 * power ? Math.min(steady, sustained + 1) : 0
      state.steady = sustained === steady
      // Dense material extends recovery. A sparse event has a high peak
      // relative to its recent RMS and can return sooner.
      const standard = fast + (slow - fast) * Math.min(1, 2 * power / (peak + 1e-12))
      let release = gapRelease > standard && recent < .25
        ? standard + Math.min(1, 2 - 8 * recent) * (gapRelease - standard)
        : standard
      if (gapRelease) {
        // Hold independent evidence ahead of the linked leveler. A loud
        // sustained input must keep its existing release, even after it ends.
        support = Math.max(Math.min(1, 8 * Math.abs(input)), support - drop)
        // At full link, alternating hits form one train. At zero
        // link the other channel contributes no activity.
        const local = Math.min(1, 4 * input * input)
        const remote = Math.min(1, 4 * other * other)
        const activity = local + link * Math.max(0, remote - local)
        density += (activity - density) * memory
        // Closely spaced, narrow hits can have little average power. Count
        // quiet gaps while the peak is recent, even when density is high.
        recentGaps *= 1 - gapMemory
        if (support < .5 && recent > .125 && sparseRelease > release) {
          const quiet = Math.min(1, 2 - 4 * support)
          // Fade out the fast path as clipped activity grows from 22% to 30%.
          const sparse = Math.min(1, Math.max(0, 3.75 - 12.5 * density))
          const fade = Math.min(1, 8 * recent - 1)
          recentGaps += gapMemory * (quiet * fade)
          // A single gap after a full peak lasts under 14 ms. Only repeated
          // gaps can occupy more than 11% of the 120 ms average.
          const isolated = Math.min(1, Math.max(0, (.18 - recentGaps) / .07))
          release += quiet * sparse * fade * isolated * (sparseRelease - release)
        }
      }
      const magnitude = Math.abs(x)
      let want = 0
      if (magnitude > edge) {
        const over = Math.log(magnitude) / db
        const distance = over + .5 * knee
        want = distance < knee ? distance * distance / (2 * knee) : over
      }
      // A single new peak can ask the main stage for at most another
      // 0.15 dB. A following sample confirms the rise. The fast catch
      // handles the remainder without ducking the opposite channel.
      const target = Math.min(want, prior + .15)
      prior = Math.max(want, prior * evidence)
      first += (target - first) * (target > first ? attack : release)
      second += (first - second) * (first > second ? attack : release)
      if (first < 1e-9 && second < 1e-9) first = second = 0
      return first + order * (second - first)
    }
    function shape(sample: number, width: number) {
      // Require > 4.8 dB crest above the recent mean power. A settled sine
      // or sustained bed stays at unity. Avoid lifting a quiet noise floor.
      const onset = Math.max(0, 1 - (3 * power + .025) / (peak + 1e-12))
      const target = onset * (.4 * enhance + Math.max(0, enhance - 1) * .5) * (1 - .4 * width)
      lift += (target - lift) * (target > lift ? open : close)
      if (lift < 1e-9) lift = 0
      // Safe confines the lift to the shoulders of the hit. At the peak
      // it adds no overshoot. Both voices still need the final limiter.
      const room = Math.max(0, 1 - peak)
      const candidate = lift * (1 - safe + safe * room * room)
      const ratio = probe(sample, sample * candidate)
      const permitted = ratio > 1 ? 1 / Math.sqrt(ratio) : 1
      allowance = Math.min(permitted, allowance + (1 - allowance) * slew)
      state.exposure = ratio
      return candidate * (1 - masking * (1 - allowance))
    }
    const state = { detect, shape, exposure: 0, steady: false }
    return state
  }

  const left = channel(), right = channel()
  function tick(l: number, r: number, ceiling: number) {
    link += (linkTo - link) * slew
    order += (orderTo - order) * slew
    enhance += (enhanceTo - enhance) * slew
    masking += (maskingTo - masking) * slew
    safe += (safeTo - safe) * slew
    if (!Number.isFinite(l)) l = 0
    if (!Number.isFinite(r)) r = 0
    // Bound only the detector memory. An enormous, valid Float32 impulse
    // must not pin the leveler for the next scene. Audio stays in doubles.
    const scale = 1 / Math.max(1e-8, ceiling)
    const x = Math.max(-32, Math.min(32, l * scale)), y = Math.max(-32, Math.min(32, r * scale))
    const energy = Math.min(4, Math.max(x * x, y * y))
    // The slow leveler can keep pushing the gain down after a sustained
    // passage ends. Shorten its memory only when both channels stay below
    // half the leveler threshold and an eighth of the output ceiling.
    let window = levelWindow, release = levelRelease
    if (gapEdge) {
      linkedPeak = Math.max(Math.min(1, Math.max(Math.abs(x), Math.abs(y))), linkedPeak * gapDecay)
      if (linkedPeak < gapEdge && levelDb > 0) {
        const quiet = Math.min(1, 2 - 2 * linkedPeak / gapEdge)
        if (energy < average) window += quiet * (gapWindow - levelWindow)
        release += quiet * (gapLevelRelease - levelRelease)
      }
    }
    average += (energy - average) * window
    const want = threshold < 0 ? Math.max(0, .5 * Math.log(average + 1e-14) / db - threshold) : 0
    levelDb += (want - levelDb) * (threshold === 0 ? slew : want > levelDb ? levelAttack : release)
    if (levelDb < 1e-9) levelDb = 0
    const gain = levelDb > 0 ? Math.exp(-db * levelDb) : 1
    const a = x * gain, b = y * gain
    const ml = left.detect(a, x, y), mr = right.detect(b, y, x), main = Math.max(ml, mr)
    const gl = main > 0 ? Math.exp(-db * (ml + link * (main - ml))) : 1
    const gr = main > 0 ? Math.exp(-db * (mr + link * (main - mr))) : 1
    side += ((a - b) ** 2 - side) * close
    total += (2 * (a * a + b * b) - total) * close
    const width = side / (total + 1e-12)
    // Pure dynamics instances need no filter banks. Once used, keep
    // following the reference through automation down to zero and back.
    const el = analyze ? left.shape(a * gl, width) : 0
    const er = analyze ? right.shape(b * gr, width) : 0
    result.mainL = gl
    result.mainR = gr
    result.steadyL = left.steady
    result.steadyR = right.steady
    result.left = l * gain * gl * (1 + el)
    result.right = r * gain * gr * (1 + er)
    result.levelDb = levelDb
    result.mainDb = main
    result.enhancementDb = Math.log1p(Math.max(el, er)) / db
    // Worst proposed band error relative to masking power, before restraint.
    const ratio = Math.max(left.exposure, right.exposure)
    result.exposureDb = ratio > 1e-12 ? .5 * Math.log(ratio) / db : -120
  }
  const result = { tick, configure, left: 0, right: 0, mainL: 1, mainR: 1, steadyL: false, steadyR: false,
    levelDb: 0, mainDb: 0, enhancementDb: 0, exposureDb: -120 }
  return result
}
