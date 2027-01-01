import type { triode } from '@waterfallsim/studio/audio/triode'
import type { delayLine } from '@waterfallsim/studio/audio/delay-line'
import type { crossover } from '@waterfallsim/studio/audio/crossover'
import type { softRail } from '@waterfallsim/studio/audio/headroom'
import type { halfBand } from '@waterfallsim/studio/scene/half-band'
import type { ColorFrame, colorKernel } from '@waterfallsim/studio/scene/color-kernel'
import type { flightSteps } from '@waterfallsim/studio/scene/flight-design'

/** One stereo insert. Higher-rate nonlinear paths and their clean residual
 * share the same interpolation and decimation phase. The follower, moving
 * filter, compressor and delay network then run at the host rate. */
export function flightKernel(
  rate: number, first: ColorFrame, original: typeof colorKernel, valve: typeof triode, delay: typeof delayLine,
  split: typeof crossover, rail: typeof softRail, half: typeof halfBand, narrow: Float64Array, wide: Float64Array,
  divisions: readonly number[], levels: typeof flightSteps, readings: number,
) {
  const frames = 128, over = rate < 88200 ? 4 : 2, fast = over * rate
  const tau = Math.PI * 2, age = (ms: number) => -Math.expm1(-1000 / (ms * rate))
  const smooth = age(6), amount = -Math.expm1(-1 / (.006 * fast))
  const pole = (hz: number) => -Math.expm1(-tau * hz / rate)
  const hp = -Math.expm1(-tau * 1950 / fast)
  const top = pole(160), bottom = pole(42), dc = pole(13), rumble = pole(110)
  const attackComp = age(5), releaseComp = age(158)
  const meter = new Float32Array(readings)
  const fade = Math.max(1, Math.round(rate * .012))
  const hold = new Float64Array(16)
  const blank = new Float32Array(frames)
  const scratch = new Float64Array(frames * 2)
  const raw = new Float64Array(frames * over), plain = new Float64Array(frames * over)
  const gains = new Float64Array(frames)
  const left = new Float32Array(frames), right = new Float32Array(frames)
  let settings = first
  let speed = 0, origin = 0, attack = 0, release = 0, shuffle = 0, press = 0
  let base = 0, target = 0, resonance = 0, depth = 0, travel = 0, sweep = 0, follow = 0
  let flange = 0, lift = 0, echo = 0, feedback = 0, tone = 0, mix = 0
  let drive = 1, lo = 0, hi = 0, lowOpen = 0, highOpen = 0, valveOn = false
  let clock = 0, scale = 1, fold = 0, crush = 0, excite = 0
  let env = 0, level = 0, side = 0, gate = 1, cold = true
  const taps = new Float64Array(2)
  const bank = (hz: number) => {
    const g = Math.tan(Math.PI * Math.min(.46, hz / fast))
    return g / (1 + g)
  }

  function ear() {
    const stage = valve(fast)
    const lowCut = split(true), highCut = split()
    const input = half(narrow), twice = half(wide)
    const residual = half(narrow), clean = half(wide)
    const dry = new Float64Array(frames), wet = new Float64Array(frames)
    const comb = delay(rate * .012, 1), loop = delay(rate * 5, fade)
    let low = 0, color = 0, phase = 1, held = 0
    let highPass = 0, lowPass = 0, lower = 0, upper = 0
    let gain = 1, mech = 0, bright = 0, grit = 0, bodyWeight = 0
    let a = 0, b = 0, sub = 0, bass = 0, off = 0, dark = 0, roll = 0

    function paint(channel: Float32Array | undefined, start: number, count: number) {
      if (over === 4) {
        input.up(channel ?? blank, channel ? start : 0, count, scratch)
        twice.up(scratch, 0, 2 * count, raw)
      } else twice.up(channel ?? blank, channel ? start : 0, count, raw)
      if (cold) {
        gain = drive
        highPass = lo
        lowPass = hi
        lower = lowOpen
        upper = highOpen
        mech = fold
        bright = excite
        grit = crush
        bodyWeight = +valveOn
      }
      for (let i = 0; i < count * over; i++) {
        gain += (drive - gain) * amount
        highPass += (lo - highPass) * amount
        lowPass += (hi - lowPass) * amount
        lower += (lowOpen - lower) * amount
        upper += (highOpen - upper) * amount
        mech += (fold - mech) * amount
        bright += (excite - bright) * amount
        grit += (crush - grit) * amount
        const x = raw[i]!
        const low = lowCut(x, highPass)
        const hpBand = lower === 1 ? x : low + lower * (x - low)
        const high = highCut(hpBand, lowPass)
        const band = upper === 1 ? hpBand : high + upper * (hpBand - high)
        plain[i] = x - gains[Math.floor(i / over)]! * band
        // The parallel circuit sees the band before the digital clock.
        const body = stage.tick(band)
        const u = band * gain * 1.8
        const folded = 1 - Math.abs(u + 1 - 4 * Math.floor((u + 1) / 4) - 2)
        const air = exciteHighs(band, gain)
        if (phase >= 1) {
          phase--
          held = Math.round(Math.max(-scale, Math.min(scale - 1, band * gain * scale))) / scale
        }
        phase += clock
        bodyWeight += (+valveOn - bodyWeight) * amount
        const main = Math.max(bodyWeight, 1 - mech - grit)
        const added = (mech * folded / Math.sqrt(1.8) + bright * air / Math.sqrt(1.2) + grit * held) / Math.sqrt(gain)
        raw[i] = (body * main + added) / (main + mech + grit)
      }
      if (over === 4) {
        twice.down(raw, 2 * count, scratch, 0)
        input.down(scratch, count, wet, 0)
        clean.down(plain, 2 * count, scratch, 0)
        residual.down(scratch, count, dry, 0)
      } else {
        twice.down(raw, count, wet, 0)
        clean.down(plain, count, dry, 0)
      }
    }
    function exciteHighs(x: number, gain: number) {
      low += hp * (x - low)
      const v = (x - low) * 1.2 * gain
      const harmonics = v / (1 + Math.abs(v)) + .32 * v * v / (1 + v * v)
      color += hp * (harmonics - color)
      return harmonics - color
    }
    function filter(i: number, g: number, h: number, angle: number) {
      const mid = (a + g * (wet[i]! - b)) * h
      let y = b + g * mid
      a = 2 * mid - a
      b = 2 * y - b
      const tap = comb.read(rate * (.0036 + .00295 * Math.sin(angle)))
      comb.push(y + tap * flange * .49)
      y = (y + tap * flange) / (1 + .46 * flange)
      bass += top * (y - bass)
      sub += bottom * (bass - sub)
      y += 2.4 * lift * (bass - sub)
      off += dc * (y - off)
      return y - off
    }
    function repeat(wait: number) {
      dark += tone * (loop.tap(wait) - dark)
      roll += rumble * (dark - roll)
      return dark - roll
    }
    return { stage, dry, wet, paint, filter, repeat, send: loop.push }
  }

  // Use the same smoothing time on every continuous path. A scene can
  // replace the entire table while a note or a return is still ringing.
  const aim = { depth, travel, sweep, follow, flange, lift, press, echo, feedback, tone, resonance }
  function glide(k: number) {
    depth += (aim.depth - depth) * k
    travel += (aim.travel - travel) * k
    sweep += (aim.sweep - sweep) * k
    follow += (aim.follow - follow) * k
    flange += (aim.flange - flange) * k
    lift += (aim.lift - lift) * k
    press += (aim.press - press) * k
    echo += (aim.echo - echo) * k
    feedback += (aim.feedback - feedback) * k
    tone += (aim.tone - tone) * k
    resonance += (aim.resonance - resonance) * k
  }

  function studio() {
    const l = ear(), r = ear()
    cold = true
    env = level = side = 0
    function tune(s: ColorFrame) {
      const beat = 60 / Math.max(24, s.audioTempo)
      speed = 4 / beat
      origin = s.phase ?? 0
      attack = age(s.audioFlightAttack!)
      release = age(s.audioFlightRelease!)
      shuffle = .01 * s.audioFlightShuffle!
      target = Math.log(s.audioFlightCutoff!)
      aim.resonance = 1.48 - .015 * s.audioFlightResonance!
      aim.depth = .01 * s.audioFlightDepth!
      aim.travel = .01 * s.audioFlightPan!
      aim.sweep = .01 * s.audioFlightSweep!
      aim.follow = .01 * s.audioFlightFollow!
      aim.flange = .01 * s.audioFlightFlange!
      aim.lift = .01 * s.audioFlightBass!
      aim.press = .01 * s.audioFlightPress!
      aim.echo = .01 * s.audioFlightEcho!
      aim.feedback = .01 * s.audioFlightFeedback!
      aim.tone = pole(s.audioFlightTone!)
      lo = bank(Math.max(10, s.audioFlightLow!))
      hi = bank(s.audioFlightHigh!)
      lowOpen = +(s.audioFlightLow! === 0)
      highOpen = +(s.audioFlightHigh! >= 20000)
      drive = 10 ** (s.audioFlightDrive! / 20)
      fold = .01 * s.audioFlightFold!
      excite = .01 * s.audioFlightExcite!
      crush = .01 * s.audioFlightCrush!
      clock = Math.min(.98, 24000 * .10 ** crush / fast)
      scale = 2 ** Math.round(13 - 9 * crush)
      valveOn = s.audioFlightValve! >= .5
      const bias = .01 * s.audioFlightCathode!, sag = .01 * s.audioFlightSag!
      l.stage.set(s.audioFlightValve!, s.audioFlightGrid!, bias, sag)
      r.stage.set(s.audioFlightValve!, s.audioFlightGrid!, bias, sag)
      const mask = Math.round(s.audioFlightPattern!)
      for (let i = 0; i < 16; i++) hold[i] = mask & (1 << i) ? .01 * s[levels[i]!]! : 0
      taps[0] = rate * beat * divisions[Math.round(s.audioFlightLeft!)]!
      taps[1] = rate * beat * divisions[Math.round(s.audioFlightRight!)]!
      if (cold) {
        glide(1)
        base = target
        mix = .01 * s.audioFlightMix!
      }
    }
    function run(t: number, x: Float32Array | undefined, y: Float32Array | undefined, start: number, count: number) {
      for (let i = 0; i < count; i++) {
        mix += (.01 * settings.audioFlightMix! - mix) * smooth
        gains[i] = mix
      }
      // Keep the integer clock across render quanta. Summing two time
      // fractions can put a step edge on opposite sides of a comparison.
      const at = Math.round(t * rate) + start
      l.paint(x, start, count)
      r.paint(y ?? x, start, count)
      for (let i = 0; i < count; i++) {
        glide(smooth)
        const beat = origin + (at + i) * speed / rate, pair = Math.floor(beat / 2)
        const j = (pair * 2 + +(beat - pair * 2 + 1e-10 >= 1 + shuffle)) & 15
        const wanted = hold[j]!
        if (cold) gate = wanted
        cold = false
        gate += (wanted - gate) * (wanted > gate ? attack : release)
        const pulse = Math.max(Math.abs(l.wet[i]!), Math.abs(r.wet[i]!))
        env += (pulse - env) * (pulse > env ? attack : release)
        const angle = Math.PI * beat / 8
        side += attack * (travel * (.6 * Math.sin(angle) + .4 * (2 * gate - 1)) - side)
        base += (target - base) * smooth
        const motion = 3 * sweep * (gate - .5) + follow * (3 * env / (.13 + env) - .6)
        const cutoff = Math.max(55, Math.min(.435 * rate, Math.exp(base + Math.LN2 * motion)))
        const g = Math.tan(Math.PI * cutoff / rate), h = 1 / (1 + g * (g + resonance))
        const a = l.filter(i, g, h, angle / 2), b = r.filter(i, g, h, angle / 2 + Math.PI / 3)
        const loud = Math.max(Math.abs(a), Math.abs(b))
        level += (loud - level) * (loud > level ? attackComp : releaseComp)
        const excess = 20 * Math.log10(level + 1e-12) + 6 + 21 * press
        const loss = press * .86 * (excess < -3 ? 0 : excess > 3 ? excess : (excess + 3) ** 2 / 12)
        const mult = 10 ** ((4 * press - loss) / 20) * (1 - depth * (1 - gate))
        const vl = a * mult * Math.sqrt(Math.max(0, 1 - side)), vr = b * mult * Math.sqrt(Math.max(0, 1 + side))
        const backL = l.repeat(taps[0]!), backR = r.repeat(taps[1]!)
        l.send(rail(vl + feedback * (.47 * backL + .53 * backR)))
        r.send(rail(vr + feedback * (.47 * backR + .53 * backL)))
        left[i] = rail(l.dry[i]! + gains[i]! * (vl + echo * backL))
        right[i] = rail(r.dry[i]! + gains[i]! * (vr + echo * backR))
        meter[0] = j
        meter[1] = gate
        meter[2] = cutoff
        meter[3] = loss
      }
    }
    const panel = new Float32Array(4)
    return { tune, run,
      get valves() { return l.stage.active ? l.stage.probe(r.stage.meter, panel) : undefined },
      faults: () => l.stage.meter.faults + r.stage.meter.faults,
    }
  }


  // Keep the previous algorithm available verbatim. Only the selected
  // circuit and any short changeover need to run. Build on a control message
  // so the sample loop never allocates a delay or a filter.
  let selected = first.audioFlightBank! >= .5, fadeIn = +selected
  let vintage: ReturnType<typeof studio> | undefined
  let prior: ReturnType<typeof original> | undefined
  const points = (readings - 8) / 2
  const skip = Math.max(1, Math.round(rate / 16000))
  let sample = 0, write = 0, valid = 0
  function update(s: ColorFrame) {
    settings = s
    selected = s.audioFlightBank! >= .5
    if (selected) vintage ??= studio()
    else prior ??= original(rate, s, 'TURBULENCE')
    vintage?.tune(s)
    prior?.update(s)
  }
  update(first)

  function process(time: number, x: Float32Array | undefined, y: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array) {
    if (prior) {
      prior.process(time, x, y, outL, outR)
      meter[0] = prior.meter[0]!
      meter[1] = +(!!(Math.round(settings.audioFlightPattern!) & (1 << meter[0]!)))
      meter[2] = settings.audioFlightCutoff!
      meter[3] = 0
    }
    for (let start = 0; start < outL.length; start += frames) {
      const count = Math.min(frames, outL.length - start)
      if (vintage) vintage.run(time, x, y, start, count)
      for (let i = 0; i < count; i++) {
        const k = start + i
        if (vintage) {
          fadeIn = selected ? Math.min(1, fadeIn + 1 / fade) : Math.max(0, fadeIn - 1 / fade)
          outL[k] = fadeIn === 1 ? left[i]! : outL[k]! + fadeIn * (left[i]! - outL[k]!)
          outR[k] = fadeIn === 1 ? right[i]! : outR[k]! + fadeIn * (right[i]! - outR[k]!)
        }
        // Raw signed samples before and after processing. A UI read copies
        // the ring on demand. The audio thread never opens a meter timer.
        if (++sample === skip) {
          sample = 0
          const a = x?.[k] ?? 0
          meter[8 + write] = (a + (y?.[k] ?? a)) * .5
          meter[8 + points + write] = .5 * (outL[k]! + outR[k]!)
          if (++write === points) write = 0
          valid = Math.min(points, valid + 1)
        }
      }
    }
    meter[4] = write
    meter[5] = valid
    meter[6] = vintage?.faults() ?? 0
    meter[7] = fadeIn
    if (selected && fadeIn === 1) prior = undefined
    if (!selected && !fadeIn) vintage = undefined
  }
  return { update, process, meter, get valves() { return selected ? vintage?.valves : undefined } }
}
