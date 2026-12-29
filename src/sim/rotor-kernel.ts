import { crossover } from '@waterfallsim/studio/audio/crossover'
import { delayLine } from '@waterfallsim/studio/audio/delay-line'
import type { RotorFrame } from '@waterfallsim/studio/scene/rotor-design'

export const rotorReadings = 4
export function rotorFactory() {
  return `(rate,s)=>(${rotorKernel.toString()})(rate,s,${crossover.toString()},${delayLine.toString()})`
}

// Each ear keeps its own input, including any stereo image already in the
// recording. Opposite mic angles also give a mono input a moving stereo image.
export function rotorKernel(rate: number, first: RotorFrame, split: typeof crossover, line: typeof delayLine) {
  const meter = new Float32Array(4)
  const tau = 2 * Math.PI, dt = 1 / rate, ms = rate / 1000
  const corner = Math.tan(Math.PI * 800 / rate)
  const g = corner / (1 + corner)
  const glide = 1 - Math.exp(-dt / .018)
  const cabinet = 1 - Math.exp(-tau * 6900 * dt)
  function ear() {
    const low = split(), high = split(true)
    const drum = line(4 * ms, 1), horn = line(4 * ms, 1)
    let tone = 0
    return (x: number, bass: number, top: number, delay: number) => {
      // Soft preamp with unity small-signal gain. Roll off the upper edge
      // before the split. Invert the second-order high pass for a flat sum.
      const hot = x * drive
      tone += cabinet * (x / Math.sqrt(1 + hot * hot) - tone)
      drum.push(low(tone, g))
      horn.push(-high(tone, g))
      // The near mic hears each opening earlier and louder. The two radii
      // are 10 and 16 cm, or about .29 and .47 ms of sound travel.
      return drum.read(ms * (delay - .29 * bass)) * (1 + .21 * bass)
        + horn.read(ms * (delay - .47 * top)) * (1 + .46 * top)
    }
  }
  const left = ear(), right = ear()
  let hornTarget = 0, drumTarget = 0, hornStep = 0, drumStep = 0
  let driveTarget = 0, driftTarget = 0, mixTarget = 0, nearTarget = 0, sideTarget = 0
  function update(s: RotorFrame) {
    const mode = Math.round(s.audioRotorSpeed)
    hornTarget = !mode ? 0 : mode === 1 ? s.audioRotorHornSlow : s.audioRotorHornFast
    drumTarget = !mode || s.audioRotorHold >= .5 ? 0 : mode === 1 ? s.audioRotorDrumSlow : s.audioRotorDrumFast
    hornStep = 1 - Math.exp(-3 * dt / s.audioRotorRamp)
    drumStep = 1 - Math.exp(-dt / s.audioRotorRamp)
    driveTarget = 10 ** (s.audioRotorDrive / 20) - 1
    driftTarget = s.audioRotorDrift / 100
    mixTarget = s.audioRotorBypass >= .5 ? 0 : s.audioRotorMix / 100
    const angle = s.audioRotorSpread * Math.PI / 200
    nearTarget = Math.cos(angle)
    sideTarget = Math.sin(angle)
  }
  update(first)
  let horn = hornTarget, drum = drumTarget, a = 0, b = 2.1, wow = 0, wander = 0
  let mix = mixTarget, drive = driveTarget, drift = driftTarget, near = nearTarget, side = sideTarget
  function process(_time: number, l: Float32Array | undefined, r: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array) {
    for (let i = 0; i < outL.length; i++) {
      horn += (hornTarget - horn) * hornStep
      drum += (drumTarget - drum) * drumStep
      if (!hornTarget && horn < .001) horn = 0
      if (!drumTarget && drum < .001) drum = 0
      a += tau * dt * horn / 60
      b -= tau * dt * drum / 60
      if (a >= tau) a -= tau
      if (b < 0) b += tau
      near += (nearTarget - near) * glide
      side += (sideTarget - side) * glide
      drive += (driveTarget - drive) * glide
      drift += (driftTarget - drift) * glide
      mix += (mixTarget - mix) * glide
      wow += tau * .53 * dt
      wander += tau * .193 * dt
      if (wow >= tau) wow -= tau
      if (wander >= tau) wander -= tau
      const delay = 2 + drift * (.56 * Math.sin(wow) + .34 * Math.sin(wander))
      // Ease toward equal mic paths as either motor parks, at any angle.
      const h = Math.min(1, horn / 12), d = Math.min(1, drum / 12)
      const hx = h * side * Math.sin(a), hy = h * near * Math.cos(a)
      const dx = d * side * Math.sin(b), dy = d * near * Math.cos(b)
      const x = l?.[i] ?? 0, y = r?.[i] ?? x
      outL[i] = x + mix * (left(x, dy - dx, hy - hx, delay) - x)
      outR[i] = y + mix * (right(y, dy + dx, hy + hx, delay) - y)
    }
    meter[0] = a
    meter[1] = b
    meter[2] = horn
    meter[3] = drum
  }
  return { meter, update, process }
}
