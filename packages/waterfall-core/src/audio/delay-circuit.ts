import type { oxide } from '@waterfallsim/studio/audio/oxide'
import type { tapeRate } from '@waterfallsim/studio/audio/tape-rate'

/**
 * A record stage and a playback head on a caller-owned delay line. The caller
 * mixes the heads, closes the feedback loop and advances its clock. Each
 * channel owns its own state. No scene, worklet or stereo routing assumptions.
 * 'tap' takes head spacing and a common displacement in samples. Adding a
 * shift to spacing would detune the third head three times as much as the first.
 *
 * These approximate the characteristic behaviours of the machines. Converter
 * thresholds, bandwidths and motion depths are voicings in normalized units.
 */
export function delayCircuit(rate: number, side: number, tap: (spacing: number, shift: number) => number,
  coating: typeof oxide, bank?: ReturnType<typeof tapeRate>, light = bank) {
  // The recording is late by one filter pair. Advance all playback heads
  // equally, including both moving pitch windows and every feedback pass.
  const read = bank ? (space: number, shift: number) => tap(space, shift - bank.delay) : tap
  const turn = 2 * Math.PI
  const pole = (hz: number) => -Math.expm1(-turn * hz / rate)
  const slew = -Math.expm1(-1 / (.012 * rate))
  const emphasis = pole(2200), dc = pole(14)
  const filter = pole(10900), dark = pole(5800), bright = pole(9800)
  const width = .0365 * rate
  const factor = bank?.factor ?? 1
  const ferric = coating(rate * factor)
  ferric.set(1, .08, .36)
  const clip = (x: number) => x / Math.sqrt(1 + x * x)
  let depth = 0, pitch = 0, speed = 0
  let aimDepth = 0, aimPitch = 0, aimSpeed = 0

  // Only two small sets of electronics are needed. Both see the same recorded
  // history while changing patch, and the outgoing one stops after the fade.
  function stage() {
    const boostedPath = bank?.channel(), plainPath = light?.channel(), edgeInput = bank?.channel()
    let input = plainPath, times = 1
    let machine = 0, low = 0, bias = 0, charge = 0, output = 0, bandwidth = 0
    let position = .5, phase = 0, shifted = 0
    function select(id: number) {
      machine = id
      low = bias = charge = output = phase = bandwidth = 0
      position = .5
      shifted = +!!pitch
      // Only the three emphasized preamps need more than 2x. Both banks
      // have the same delay so a machine change cannot shift the echoes.
      const boosted = id >= 1 && id <= 3
      input = boosted ? boostedPath : plainPath
      times = (boosted ? bank : light)?.factor ?? 1
      input?.clear()
      edgeInput?.clear()
      if (id === 1) ferric.clear()
    }
    // Keep the bandwidth filters, word lengths and range switching at the
    // original clock. Only the nonlinear record electronics need extra samples.
    function bend(x: number, edge = 0) {
      if (machine === 1) {
        const head = Math.tanh(x)
        return ferric.tick(head, head)
      }
      if (machine === 2) return clip(x - edge * .34 * Math.min(1, Math.abs(x)))
      if (machine === 3) {
        const v = clip(x)
        return v * (1 + .18 * v)
      }
      if (machine === 4) return Math.tanh(x)
      return clip(x)
    }
    function drive(x: number, edge = 0) {
      if (!input) return bend(x, edge)
      input.push(x)
      if (machine === 2) edgeInput!.push(edge)
      for (let i = 0; i < times; i++) {
        input.store(i, bend(input.sample(i), machine === 2 ? edgeInput!.sample(i) : 0))
      }
      return input.read()
    }
    function record(x: number) {
      if (!machine) return drive(x)
      if (machine === 4) return Math.round(drive(x) * 32767) / 32767
      low += emphasis * (x - low)
      const edge = x - low
      if (machine === 1) {
        // RE-201. Record EQ puts bright attacks into the bending part of the
        // preamp first. Use the same ferric minor-loop model as the Tape rack.
        return drive(x + .54 * edge)
      }
      if (machine === 2) {
        // SDE. Let the input stage lose top as its gain runs out. Saturation
        // in the band-limiting stage precedes a range-switched converter.
        charge += filter * (drive(x, edge) - charge)
        const steps = Math.abs(charge) < .125 ? 16384 : 2048
        return Math.round(charge * steps) / steps
      }
      if (machine === 3) {
        // SDD. A hotter, asymmetric preamp, then a 12-bit word with one
        // range bit. AC couple the preamp so its offset cannot regenerate.
        const hot = drive(x + .33 * edge)
        bias += dc * (hot - bias)
        charge += bright * (hot - bias - charge)
        const steps = Math.abs(charge) < .5 ? 4096 : 2048
        return Math.max(-1, Math.min(1, Math.round(charge * steps) / steps))
      }
      // The two chorus voices approximate BBD bandwidth and charge loss on
      // either side of a moving fractional tap. No ultrasonic clock is mixed in.
      const wide = machine === 5
      charge += bandwidth * (x + (wide ? .22 : .46) * edge - charge)
      return wide ? 2 * drive(.5 * charge) : drive(charge)
    }
    function play(space: number) {
      if (!machine || machine === 3) return read(space, 0)
      if (machine === 4) {
        // MicroPitch. A moving lag d(n) reads at 1 - d'(n) samples per frame.
        // Two Hann windows half a turn apart sum to one. Each head jumps
        // back at its own zero. Smoothly remove both when detune hits zero.
        const amount = Math.min(1, Math.abs(pitch) * 10)
        shifted += slew * (amount - shifted)
        if (shifted < 1e-6 && !aimPitch) {
          position = .5
          return read(space, 0)
        }
        position += speed
        position -= Math.floor(position)
        const lag = (position - .5) * width
        const twin = lag + (position < .5 ? .5 : -.5) * width
        const weight = .5 - .5 * Math.cos(turn * position)
        const wet = weight * read(space, lag) + (1 - weight) * read(space, twin)
        if (shifted > .999999) return wet
        return shifted * wet + (1 - shifted) * read(space, 0)
      }
      if (machine < 3) {
        output += (machine === 1 ? dark : filter) * (read(space, 0) - output)
        return output
      }
      // Dimension D spreads a mono signal with opposing slow excursions.
      // CE-2 shares a single triangle clock, preserving mono on mono input.
      const wide = machine === 5
      phase += (wide ? .31 : .83) / rate
      if (phase >= 1) phase--
      const travel = wide ? side * .0015 * Math.sin(turn * phase) : .002 * (1 - 4 * Math.abs(phase - .5))
      const move = rate * depth * travel
      // A fixed bucket count transfers charge more slowly for long delays.
      // Approximate that loss with matched one-pole input and output stages.
      // The pole starts at the nominal anti-imaging limit and falls with
      // clock speed. Clamp at the bottom for intentionally long synced taps.
      const clock = (wide ? .0165 : .007) * rate / Math.max(1, space + move)
      bandwidth = (wide ? bright : dark) * Math.min(1, .38 + .62 * clock)
      const value = read(space, move)
      output += bandwidth * (value - output)
      return output
    }
    return { select, record, play, get id() { return machine } }
  }

  let a = stage(), b = stage(), requested = 0, mix = 0
  const step = 1 / (.012 * rate)
  function tune(id: number, age: number, cents: number, fresh: boolean) {
    requested = id
    aimDepth = age
    aimPitch = cents
    aimSpeed = (1 - 2 ** (side * cents / 1200)) / width
    if (fresh) {
      depth = age
      pitch = cents
      speed = aimSpeed
      mix = 0
      a.select(id)
    }
  }
  // Call play before record on every frame. The same smoothed state and
  // transition weight then apply to both legs of the feedback path.
  function play(space: number) {
    if (!mix && !requested && !a.id) return read(space, 0)
    depth += slew * (aimDepth - depth)
    pitch += slew * (aimPitch - pitch)
    speed += slew * (aimSpeed - speed)
    if (!mix && requested !== a.id) b.select(requested)
    // Finish the current change before taking the latest request. Rapid
    // automation cannot indefinitely restart a fade or allocate more voices.
    if (mix || requested !== a.id) {
      mix += step
      if (mix >= 1) {
        const previous = a
        a = b
        b = previous
        mix = 0
      }
    }
    const value = a.play(space)
    return mix ? value + mix * (b.play(space) - value) : value
  }
  function record(x: number) {
    const value = a.record(x)
    return mix ? value + mix * (b.record(x) - value) : value
  }
  function clear() { tune(requested, aimDepth, aimPitch, true) }
  return { play, record, tune, clear }
}
