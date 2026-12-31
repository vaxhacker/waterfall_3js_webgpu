import type { delayLine } from '@waterfallsim/studio/audio/delay-line'
import type { tapeRate } from '@waterfallsim/studio/audio/tape-rate'
import type { dispersion } from '@waterfallsim/studio/audio/room-diffusion'

/** Three parallel round trips, each with a different coil spacing,
 * suspension loss, reflection polarity and stereo pickup position. */
export function springTank(rate: number, line: typeof delayLine, scatter: typeof dispersion,
  bank?: ReturnType<typeof tapeRate>, outputDelay = 0) {
  // Read early for the drive and the caller's output filter. Put these
  // frames back in the return loop to preserve the round-trip period.
  const advance = (bank?.delay ?? 0) + outputDelay
  const pole = (hz: number) => -Math.expm1(-2 * Math.PI * hz / rate)
  const slew = -Math.expm1(-32 / (.035 * rate))
  const pickupHP = pole(82)
  const output = { l: 0, r: 0 }
  let time = 0, swing = 0, depth = 0, roll = 0, targetRoll = 0
  let drive = 0, targetDrive = 0, pickup = 0, targetPickup = 0
  const paths = [31.6, 37.8, 43.2].map((ms, k) => {
    const period = Math.round(ms * rate * .001), ring = line(period + .002 * rate, 1)
    const spacing = Math.max(2, Math.round(rate / (2 * (4000 + k * 410)))), stages = 39 + k * 8
    const preamp = bank?.channel(), feedback = new Float64Array(advance)
    let at = 0
    const coil = scatter(stages, spacing, .63 + .06 * k)
    const sendHP = pole(125 + k * 55), frequency = (1.9 + .43 * k) * 2 * Math.PI / rate
    const cycles = (period + spacing * stages * .3) / (rate * (1 - .09 * k))
    let decay = 0, loss = 0, delta = 0
    const state = { offset: 0, memory: 0, lf: 0, hf: 0, low: 0, high: 0 }
    function tune(seconds: number) {
      loss = (k === 1 ? 1 : -1) * Math.exp(-Math.log(1000) * cycles / seconds)
    }
    function move(ratio: number) {
      decay += ratio * (loss - decay)
      if (!time) state.offset = depth * Math.sin(k)
      const next = depth * Math.sin((time + 32) * frequency + k)
      delta = (next - state.offset) / 32
    }
    function step(x: number) {
      state.lf += sendHP * (x - state.lf)
      state.hf += drive * (x - state.lf - state.hf)
      const value = coil(ring.read(period - state.offset - advance))
      state.offset += delta
      let reflected = value
      if (advance) {
        reflected = feedback[at]!
        feedback[at] = value
        if (++at === advance) at = 0
      }
      state.memory += roll * (reflected - state.memory)
      if (preamp && bank) {
        preamp.push(state.hf)
        for (let i = 0; i < bank.factor; i++) preamp.store(i, Math.tanh(preamp.sample(i) * 1.65))
        ring.push(preamp.read() / 1.65 + decay * state.memory)
      } else ring.push(Math.tanh(state.hf * 1.65) / 1.65 + decay * state.memory)
      state.low += pickupHP * (value - state.low)
      state.high += pickup * (value - state.low - state.high)
      return state.high
    }
    function clear() {
      preamp?.clear()
      feedback.fill(0)
      at = 0
      ring.clear()
      coil.clear()
      state.memory = state.lf = state.hf = state.low = state.high = 0
    }
    return { tune, move, step, clear }
  })
  function tune(decay: number, dark: number, motion: number) {
    for (const path of paths) path.tune(decay)
    swing = motion * rate * .00033
    targetRoll = pole(4400 - 2200 * dark)
    targetDrive = pole(4400 - 1700 * dark)
    targetPickup = pole(5100 - 2600 * dark)
  }
  function tick(l: number, r: number) {
    if (!(time & 31)) {
      const ratio = time ? slew : 1
      depth += ratio * (swing - depth)
      drive += ratio * (targetDrive - drive)
      pickup += ratio * (targetPickup - pickup)
      roll += ratio * (targetRoll - roll)
      for (let k = 0; k < 3; k++) paths[k]!.move(ratio)
    }
    time++
    const input = .65 * l + .35 * r
    const a = paths[0]!.step(input), b = paths[1]!.step(.65 * r + .35 * l), c = paths[2]!.step(input)
    output.l = .69 * a + .38 * b + .19 * c
    output.r = .14 * a - .49 * b + .67 * c
    return output
  }
  function clear() {
    time = 0
    for (const path of paths) path.clear()
  }
  return { tune, tick, clear }
}
