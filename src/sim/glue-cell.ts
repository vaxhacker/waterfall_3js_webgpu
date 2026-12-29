import type { GlueDesign } from '@waterfallsim/studio/scene/glue-design'
import type { glueAttack, glueRelease } from '@waterfallsim/studio/scene/glue-models'

/**
 * One stereo control voltage and two separate audio paths. There are only
 * two cells per insert, even under rapid automation. One plays while the
 * other is available for a change of circuit. Nothing here allocates in
 * the sample loop, reads a wall clock or depends on the browser DOM.
 *
 * The models describe circuit families. The constants are deliberately
 * audible approximations, not component values taken from a particular box.
 * Pass both time maps in explicitly because AudioWorklet has its own scope.
 */
export function glueCell(rate: number, attackTime: typeof glueAttack, releaseTime: typeof glueRelease) {
  const db = Math.LN10 / 20
  // One time constant closes 1 − exp(−1) of the remaining gap. At 48 kHz,
  // a 10 ms attack reaches 3.79 dB of a 6 dB step after 480 samples.
  // expm1 keeps small updates accurate even at very long release times.
  const coefficient = (ms: number) => -Math.expm1(-1000 / (rate * ms))
  const build = coefficient(185), relax = coefficient(690)
  const light = coefficient(2.8), charge = coefficient(240)
  const rectify = coefficient(1.6), average = coefficient(8), consoleCharge = coefficient(90)
  const biasUp = coefficient(24), biasDown = coefficient(320)
  const iron = coefficient(1.8), dc = coefficient(24)

  // 'held' stores the circuit's short envelope, 'memory' the slow charge.
  // Both are positive dB of attenuation. 'level' is a linear amplitude,
  // except inside the Opto power integrator where we explicitly square it.
  let held = 0, memory = 0, sustained = 0, level = 0, crest = 0, bias = 0
  let attack = 0, release = 0, fast = 0, slow = 0, peakFall = 0
  let threshold = 0, slope = 0, knee = 0, half = 0, auto = 0, feedback = 0
  let drive = 0, skew = 0

  // Hardware voices share the same two cells, keyed detector, control
  // smoothing and recall fade. Neither selector adds a serial compressor.
  const reservoir = coefficient(1000), coupling = coefficient(25)
  let circuit = 0, rms = 0, sense = 0, ratio = 1
  function configure(s: GlueDesign) {
    const id = cell.model
    const ms = releaseTime(id, s.audioGlueRelease)
    threshold = s.audioGlueThreshold
    auto = s.audioGlueAuto / 100
    // For fixed feedback fraction f, a steady signal E dB over threshold
    // asks for g = k (E - f g). Solve for k so g/E still equals 1 - 1/R.
    // Apply the inverse loop gain to the attack increment too. Even at
    // 20:1 the one-sample feedback path cannot overshoot a constant target.
    feedback = id === 2 ? .65 : id === 6 ? .48 : 0
    const wanted = 1 - 1 / s.audioGlueRatio
    const inverse = 1 - feedback * wanted
    slope = wanted / inverse
    attack = coefficient(attackTime(id, s.audioGlueAttack)) * inverse
    release = coefficient(ms)
    // In Auto, brief hits clear sooner than a whole passage. The optical
    // cell and paired valves have a second, independently discharging path.
    fast = coefficient((id === 2 ? .55 : id === 6 ? .42 : .28) * ms)
    slow = coefficient((id === 1 ? 18 : id === 4 ? 5 : id === 2 ? 1.6 : 3) * ms)
    peakFall = 1 - coefficient(id === 2 ? 1.3 : id === 3 ? 4 : id === 4 ? 6 : 12)
    // Keep zero a genuinely hard knee. A low ratio on the console gives a
    // wider transition. The single-ended tube uses a rounder entrance.
    knee = s.audioGlueKnee * (id === 3 ? .55 + 1.6 / s.audioGlueRatio : id === 5 ? 1.6 : id === 2 ? .5 : 1)
    circuit = Math.max(0, id - 6)
    if (circuit) {
      ratio = s.audioGlueRatio
      rms = coefficient(circuit === 1 ? 7 : circuit === 2 ? 2 : circuit === 3 ? 12 : 4)
      sense = circuit === 1 ? 1 : circuit === 2 ? .32 : circuit === 3 ? .7
        : circuit === 5 ? .46 : circuit === 6 ? .18 : 0
      if (circuit === 4 || circuit === 6) peakFall = 1 - coefficient(1.1)
      knee *= circuit === 1 ? 1.6 : circuit === 2 ? .35 : circuit === 6 ? 1 / Math.sqrt(ratio) : 1
      drive = circuit === 6 ? 2.4 : circuit === 4 ? 1.7 : .95
    }
    half = knee * .5
  }

  function detect(sample: number, self: boolean, limit: number) {
    // The stereo link has already taken max(abs(L),abs(R)). An external
    // scalar is already an envelope, so never add a peak hold to that key.
    // Only the program channels can reach the waveshapers below.
    const id = cell.model
    crest = self ? Math.max(crest * peakFall, sample) : sample
    let sensed = crest
    switch (id) {
      case 1:
        // Light follows excitation power. A lone sample cannot illuminate
        // the cell as strongly as a held tone with the same peak.
        level += (sample * sample - level) * light
        sensed = Math.sqrt(Math.max(0, level))
        break
      case 4:
        // A fast peak path catches the front of a note while a full-wave
        // rectifier provides the steadier grid voltage behind it.
        level += (sample - level) * rectify
        sensed = .58 * crest + .42 * level
        break
      case 5:
        level += (sample - level) * average
        sensed = level
        break
      case 6:
        // The rectifier cap charges through the bridge more quickly than
        // it drains through its load. This also rounds very short peaks.
        level += (sample - level) * (sample > level ? rectify : average)
        sensed = level
        break
    }
    // A spare cell can have served a hardware detector before it returns
    // to Clean or Opto. Never feed its old RMS law into the new detector.
    if (circuit && sense) {
      level += rms * (sample * sample - level)
      sensed += sense * (Math.sqrt(Math.max(0, level)) - sensed)
    }
    cell.input = sensed
    // Above the knee, feeding part of the previous control voltage back in
    // dB is equivalent to detecting a partially attenuated copy of the key.
    const over = Math.log(Math.max(1e-8, sensed)) / db - threshold - feedback * cell.reduction
    // The parabola meets the straight segments with slopes zero and one.
    // At threshold the excess is W/8. An 8 dB knee on Clean at 4 to 1
    // therefore asks for 0.75 dB of reduction at that point.
    // When knee = 0 one of the first two branches always wins.
    let excess = over <= -half ? 0 : over >= half ? over : (over + half) ** 2 / (2 * knee)
    // A remote-cutoff pair changes transconductance with bias. Small
    // overshoots see a fraction of the dial ratio. Deep ones approach it.
    if (id === 4) excess *= (4 + excess) / (12 + excess)
    if (circuit) {
      // 1176 hears the attenuated signal. Correct the loop gain in dB
      // so a steady tone still sees the selected ratio. A remote key is
      // independent of the program and must not enter this feedback path.
      const linked = self && circuit === 4
      const target = Math.min(limit, linked ? Math.max(0, (ratio - 1) * (excess - held)) : slope * excess)
      const load = Math.min(1, target / 1.5)
      sustained += (load - sustained) * (load > sustained ? build : relax)
      let recovery = release + auto * (fast + (slow - fast) * sustained - release)
      let rise = attack
      if (circuit === 1) rise = Math.min(1, attack * (1 + Math.max(0, excess - held) * .19))
      if (circuit === 2) recovery = release * (1.7 - .9 * sustained)
      if (circuit === 3) rise = attack + (1 - attack) * Math.min(.3, Math.max(0, sample - sensed) * .45)
      if (circuit === 5) {
        memory += (target - memory) * (target > memory ? build : reservoir)
        recovery = release + auto * (fast + (slow - fast) * Math.min(1, memory / Math.max(.1, held)) - release)
      }
      if (circuit === 6) recovery *= .65 + .75 * held / (held + 4)
      if (linked) rise = Math.min(rise, 1 / ratio)
      held += (target - held) * (target > held ? rise : recovery)
      cell.reduction = held = Math.min(held, limit)
      return Math.exp(-db * held)
    }
    const target = Math.min(limit, slope * excess)
    if (id === 3) {
      // Console Auto uses two parallel release capacitors. Fast peaks
      // mainly charge the first. A train of hits fills the second too.
      // Mix their control voltages in dB, with a single shared gain for
      // both speakers. Auto at zero restores the nominal release exactly.
      const open = release + auto * (fast - release)
      held += (target - held) * (target > held ? attack : open)
      memory += (target - memory) * (target > memory ? consoleCharge : slow)
      held = Math.min(held, limit)
      memory = Math.min(memory, limit)
      cell.reduction = held + .65 * auto * Math.max(0, memory - held)
    } else if (id === 1 || id === 4) {
      // Slow storage takes time to fill. An opto cell retains roughly half
      // the loss after a long note. In the valve pair the reservoir charges
      // faster and holds less. Auto zero disconnects this second path.
      held += (target - held) * (target > held ? attack : release)
      held = Math.min(held, limit)
      memory += (target - memory) * (target > memory ? (id === 1 ? charge : biasUp) : slow)
      memory = Math.min(memory, limit)
      cell.reduction = Math.max(held, memory * auto * (id === 1 ? .52 : .38))
    } else {
      // This is also the original Clean recurrence. Keep its arithmetic in
      // this order so old saved mixes render exactly as they did before.
      const load = Math.min(1, target / (id === 2 ? 6 : id === 6 ? 4 : 1.5))
      sustained += (load - sustained) * (load > sustained ? build : relax)
      const recovery = release + auto * (fast + (slow - fast) * sustained - release)
      held += (target - held) * (target > held ? attack : recovery)
      cell.reduction = held = Math.min(held, limit)
    }
    return Math.exp(-db * cell.reduction)
  }

  // A loaded valve changes gain with grid bias and load. Normalize the
  // slope of each curve at its resting point below. The positive-part law
  // gives a real cutoff on the negative swing before the coupling cap.
  function valve(grid: number, load: number) {
    const v = Math.max(0, grid)
    const current = v * Math.sqrt(v)
    return current / (1 + load * current)
  }

  // Only the nonlinear residue is integrated. The linear term passes on
  // the original sample so a dry parallel path needs no fractional delay.
  // Every small-signal slope is one before subtracting the linear part.
  function residue(x: number, amount: number) {
    if (amount < 1e-6) return 0
    const z = x * amount
    if (circuit) {
      const bent = x / Math.sqrt(1 + z * z)
      if (circuit === 1) return bent - x
      if (circuit === 2) return bent * (1 - .28 * Math.abs(z) / (1 + Math.abs(z))) - x
      if (circuit === 3) return x / Math.sqrt(1 + .25 * z * z) - x
      if (circuit === 4) return bent * (1 + .19 * amount * bent) - x
      if (circuit === 5) return Math.tanh(z) / amount - x
      return bent * (1 + .32 * amount * bent - .13 * (amount * bent) ** 2) - x
    }
    switch (cell.model) {
      case 2: {
        // A voltage-dependent channel resistance adds a square-law term.
        // Pinch-off bends more sharply than the gentle optical output amp.
        const v = z + skew * z * z / Math.sqrt(1 + z * z)
        const square = v * v
        return v / (amount * Math.sqrt(Math.sqrt(1 + square * square))) - x
      }
      case 3:
        // Near-balanced VCA. The remaining third harmonic varies with
        // control voltage but changing polarity cannot change the gain.
        return x * (1 / Math.sqrt(1 + z * z) - 1)
      case 4: {
        // Push-pull cancels the resting currents and even harmonics.
        // Two opposite slopes of 1.5 / (1 + load)^2 add at the origin.
        const pair = valve(1 + z, .35) - valve(1 - z, .35)
        return pair * (1.35 * 1.35 / 3) / amount - x
      }
      case 5: {
        // A single-ended stage retains even harmonics. Its quiescent
        // current and slope both move with the smoothed bias.
        const scale = 1 + skew
        return (valve(1 + z, skew) - 1 / scale) * (scale * scale / 1.5) / amount - x
      }
      case 6:
        // Opposed junction currents vary approximately as sinh(voltage).
        // Inverting that relation gives a soft, symmetric voltage drop.
        return Math.asinh(z) / amount - x
      default: {
        // Slight asymmetry in the amplifier after the optical attenuator.
        const inv = 1 / Math.sqrt(1 + z * z)
        return x * ((1 + .13 * z * inv) * inv - 1)
      }
    }
  }

  function channel() {
    let previous = 0, offset = 0, flux = 0
    function render(x: number, color: number) {
      let amount = drive * color
      if (circuit) {
        // Integrate only nonlinear error so parallel dry stays aligned.
        const bend = .5 * (residue(x, amount) + residue(.5 * (previous + x), amount))
        previous = x
        if (amount < 1e-5) { offset = 0; return x }
        offset += coupling * (bend - offset)
        return x + bend - offset
      }
      if (cell.model === 6) {
        // The iron sees more flux on slow waves. Keep that memory local
        // to one winding so the left channel cannot color a silent right.
        flux += (x - flux) * iron
        amount *= 1 + 1.8 * Math.min(1, Math.abs(flux))
      }
      // Simpson's rule over a linearly reconstructed input interval. The
      // midpoint helps suppress foldback compared with point sampling.
      // Use the SAME control voltage at all three points. Moving a knob
      // must not look like a step in the audio being integrated.
      const bend = (residue(previous, amount) + 4 * residue(.5 * (previous + x), amount) + residue(x, amount)) / 6
      previous = x
      // A coupling capacitor removes rectified DC from the distortion
      // alone. At zero Color there is no leftover offset or filter tail.
      offset += dc * (bend - offset)
      return x + color * (bend - offset)
    }
    return { render, clear() { previous = offset = flux = 0 } }
  }
  const left = channel(), right = channel()

  function process(l: number, r: number, sample: number, self: boolean, limit: number, color: number) {
    const gain = detect(sample, self, limit)
    cell.gain = gain
    if (circuit) {
      cell.left = left.render(l * gain, color)
      cell.right = right.render(r * gain, color)
      return
    }
    if (cell.model === 0) {
      cell.left = l * gain
      cell.right = r * gain
      return
    }
    // Couple the working point to gain reduction. At a fixed input the
    // character changes as the detector recovers. With Ratio at unity the
    // input stage still works, which makes color easy to audition alone.
    const depth = 1 - gain
    switch (cell.model) {
      case 1: drive = .92 + .42 * depth; break
      case 2: drive = 2.2 + 2 * depth; skew = -.085 - .12 * depth; break
      case 3: drive = .42 + .24 * depth; break
      case 4: drive = 1.4 + .95 * depth; break
      case 5: {
        // Single-ended stage. Sustained program level shifts the bias.
        // External keys can compress silence but cannot heat the valve.
        const excitation = Math.min(1, Math.max(Math.abs(l), Math.abs(r)))
        bias += (excitation - bias) * (excitation > bias ? biasUp : biasDown)
        drive = 1.6 + bias + .5 * depth
        skew = .06 + .09 * bias
        break
      }
      case 6: drive = 2.6 + 2 * depth; break
    }
    cell.left = left.render(l, color) * gain
    cell.right = right.render(r, color) * gain
  }

  function reset(model: number, reduction: number) {
    cell.model = model
    cell.reduction = held = reduction
    cell.input = memory = sustained = level = crest = bias = 0
    left.clear()
    right.clear()
  }
  const cell = { model: 0, input: 0, reduction: 0, gain: 1, left: 0, right: 0, reset, configure, detect, process }
  return cell
}
