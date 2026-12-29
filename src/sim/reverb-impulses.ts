import type { Space } from '@waterfallsim/studio/scene/reverb-design'

// Yield between blocks on slower devices. A new room can be prepared
// without stalling the audio scheduler or the foreground animation.
const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

// A delay with coefficient zero becomes a plain propagation line. Nonzero
// coefficients turn the same buffer into a lossless Schroeder all-pass.
function line(rate: number, seconds: number, coefficient = 0) {
  const memory = new Float32Array(Math.max(1, Math.round(rate * seconds)))
  let read = 0
  return (sample: number) => {
    // With delay D and coefficient a the impulse starts at −a, then gives
    // (1−a²)·a^(k−1) at frames kD for k ≥ 1. Squaring and summing gives 1. The
    // energy-weighted mean arrival is still D. At 48 kHz the 4.3 ms section gives
    // 206 frames even with .74 coming through immediately in opposite polarity.
    const output = memory[read]! - coefficient * sample
    memory[read] = sample + coefficient * output
    read = (read + 1) % memory.length
    return output
  }
}

// A stereo algorithmic plate, excited once and convolved at playback. Four
// input diffusers scatter a strike into two unequal, cross-coupled tanks.
// Loss increases with frequency. Separate pickups sample both return paths.
async function plate(rate: number, left: Float32Array, right: Float32Array, damping: number) {
  const enterA = line(rate, 0.0043, 0.74),
    enterB = line(rate, 0.0031, 0.72)
  const enterC = line(rate, 0.0091, 0.63),
    enterD = line(rate, 0.0127, 0.61)
  const scatterL = line(rate, 0.0219, -0.68),
    scatterR = line(rate, 0.0281, -0.66)
  const tankL = line(rate, 0.1271),
    tankR = line(rate, 0.1417)
  const smearL = line(rate, 0.0433, 0.56),
    smearR = line(rate, 0.0571, 0.58)
  const returnL = line(rate, 0.0967),
    returnR = line(rate, 0.0817)
  // The tank and return delays total .2238 s on the left and .2234 s on the right.
  // For a tail of T seconds, applying this multiplier T/.223 times gives 10⁻³ (−60
  // dB). Diffusion and the treble loss also shape the actual decay.
  const loss = 10 ** ((-3 * 0.223 * rate) / left.length)
  let l = 0,
    r = 0,
    dullL = 0,
    dullR = 0
  let until = performance.now() + 4
  for (let i = 0; i < left.length; i++) {
    if (i % 16384 === 0 && performance.now() >= until) {
      await nextTask()
      until = performance.now() + 4
    }
    const hit = enterD(enterC(enterB(enterA(i === 0 ? 1 : 0))))
    const a = scatterL(hit + r * loss)
    const b = scatterR(hit + l * loss)
    dullL += (tankL(a) - dullL) * (1 - damping)
    dullR += (tankR(b) - dullR) * (1 - damping)
    const lateL = smearL(dullL),
      lateR = smearR(dullR)
    l = returnL(lateL)
    r = returnR(lateR)
    left[i] = 0.51 * a + 0.69 * dullR + lateL - 0.47 * r
    right[i] = 0.51 * b + 0.69 * dullL + lateR - 0.47 * l
  }
}

// Repeatable noise and scattering for each pickup. Selecting the same space
// again should recall its character, including when a cache entry was evicted.
async function texture(space: Space, rate: number, data: Float32Array, ear: number) {
  const { model, taps = [], damping = 0.5 } = space
  let seed = 2863 + 9931 * ear
  const noise = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }
  const field = space.group === 'Outdoors'
  const start = (taps[0] ?? 0) / 1000
  let until = performance.now() + 4
  let low = 0
  for (let i = Math.round(rate * start); i < data.length; i++) {
    if (i % 16384 === 0 && performance.now() >= until) {
      await nextTask()
      until = performance.now() + 4
    }
    const t = i / rate,
      u = i / data.length
    const z = noise()
    low += (z - low) * (1 - damping)
    let shape = 0
    if (field) {
      const density = model === 'forest' ? 0.031 : model === 'lake' ? 0.002 : 0.009
      shape = density * Math.exp(-6 * u) * Math.min(1, (t - start) * 12)
    } else if (model === 'gate') {
      shape = Math.min(1, t * 120, (1 - u) * 27) * (1 - 0.36 * u)
    } else if (model === 'reverse') {
      shape = u ** 2.4 * Math.min(1, (1 - u) * 65)
    } else if (model === 'bloom') {
      shape = (Math.ceil(u * 10) / 10) * Math.min(1, (1 - u) * 2.8) ** 3
    } else if (model === 'hall') {
      shape = (1 - Math.exp(-t * 34)) * Math.exp(-7 * u)
    } else if (model === 'cloud') {
      const v = Math.sin(Math.PI * u)
      shape = v * v * (0.56 + 0.44 * Math.sin(u * 5 * Math.PI + ear * 0.76))
    } else if (model === 'ice') {
      const phase = (t * 3.2 + ear * 0.018) % 1
      // sweep counts cycles. Its derivative in Hz is 3.2·(1950 − 1720·phase),
      // falling from 6240 to 736 over each .3125 s turn. The sin⁴ window closes
      // over the jump back to the top.
      const sweep = 1950 * phase - 860 * phase * phase
      data[i] = Math.sin(2 * Math.PI * sweep) * Math.sin(Math.PI * phase) ** 4 * Math.exp(-5 * u)
      shape = 0.29 * Math.exp(-6 * u)
    } else if (model === 'well') {
      const local = (t + ear * 0.006) % 0.41
      // The derivative of −2.1 exp(−32t) adds 67.2 exp(−32t) Hz. The left tone
      // starts at 158.2 Hz and is within .005 Hz of 91 after .3 s.
      const phase = local * (91 + 2 * ear) - 2.1 * Math.exp(-local * 32)
      data[i] = Math.sin(2 * Math.PI * phase) * Math.sin((local * Math.PI) / 0.41) * Math.exp(-4.5 * u)
      shape = 0.33 * Math.exp(-5 * u)
    } else if (model === 'orbit' || model === 'stairs') {
      shape = 0.003 * Math.exp(-5 * u)
    } else {
      shape = Math.exp(-7 * u)
    }
    data[i] = (data[i]! + low * shape) * Math.min(1, (1 - u) * 60)
  }

  function reflection(at: number, amplitude: number) {
    const i = Math.round(at * rate)
    if (i < data.length) data[i] = data[i]! + amplitude
  }
  for (const [j, ms] of taps.entries()) {
    const near = j % 2 === ear
    const t = (ms + (near ? 0 : 1.2 + j * 1.47)) / 1000
    const level = (model === 'lake' && j === 0 ? 0.22 : 1) * (near ? 0.8 : 0.48) * 0.78 ** j
    reflection(t, level * (j % 3 === 2 ? -1 : 1))
    const count = model === 'forest' ? 58 : 13
    for (let k = 0; k < count; k++) reflection(t + 0.032 * noise() ** 2, level * noise() * 0.23)
  }
  if (model === 'orbit' || model === 'stairs') {
    let time = 0.021
    for (let i = 0; i < 100 && time < data.length / rate; i++) {
      const pan = model === 'orbit' ? Math.sin(i * 1.37) : Math.sin(i * 0.37)
      const level = (0.55 + (ear ? 1 : -1) * pan * 0.45) * Math.exp(-time * 1.38)
      reflection(time + ear * 0.002, level)
      reflection(time + 0.008, -0.37 * level)
      // Both trains start at 21 ms. Orbit adds 23 ms to each successive gap (101,
      // 204, 330 ms). Stairs shrinks the part above 10 ms by 11% each time (221,
      // 400.1, 560.6 ms).
      time += model === 'orbit' ? 0.08 + i * 0.023 : 0.19 * 0.89 ** i + 0.01
    }
  }
}

export async function roomImpulse(space: Space, rate: number) {
  const count = Math.ceil(rate * (space.seconds ?? 2))
  const left = new Float32Array(count),
    right = new Float32Array(count)
  if (space.model === 'plate') await plate(rate, left, right, space.damping ?? 0.3)
  else {
    await texture(space, rate, left, 0)
    await texture(space, rate, right, 1)
  }
  // Equalize total energy without erasing differences between the pickups.
  let energy = 0
  for (let i = 0; i < count; i++) energy += left[i]! ** 2 + right[i]! ** 2
  // Energy scales with gain squared. This makes the sum across both ears 2·.68² =
  // .9248 for a non-silent impulse above the floor. A common gain keeps an early
  // reflection on the side that received it.
  const level = 0.68 * Math.sqrt(2 / Math.max(1e-12, energy))
  for (let i = 0; i < count; i++) {
    left[i] = left[i]! * level
    right[i] = right[i]! * level
  }
  return [left, right] as const
}
