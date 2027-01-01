import { delayLine } from '@waterfallsim/studio/audio/delay-line'
import { softRail } from '@waterfallsim/studio/audio/headroom'
import { plateModes, platePickup } from '@waterfallsim/studio/audio/plate-modes'
import { quadValve, valveTable } from '@waterfallsim/studio/audio/quad-valve'
import { gatedTank, gateSeconds } from '@waterfallsim/studio/audio/room-burst'
import { diffusionTank, dispersion } from '@waterfallsim/studio/audio/room-diffusion'
import { springTank } from '@waterfallsim/studio/audio/room-springs'
import { tapeRate } from '@waterfallsim/studio/audio/tape-rate'
import { triode } from '@waterfallsim/studio/audio/triode'
import { variableClock } from '@waterfallsim/studio/audio/variable-clock'
import { volumeStripProcessor } from '@waterfallsim/studio/scene/strip-worklet'
import type { TankFrame } from '@waterfallsim/studio/scene/vintage-room-design'

type InitialFrame = TankFrame & { extraOversampling?: boolean }

/** Wet only. The two sockets share FIR coefficients and have separate charge.
 * A model change uses a new parallel voice, so only one network runs here. */
function tankKernel(
  rate: number, first: InitialFrame & { filter: Float64Array }, line: typeof delayLine,
  converter: typeof variableClock, valve: typeof quadValve, circuit: typeof triode, limit: typeof softRail,
  diffuse: typeof diffusionTank, scatter: typeof dispersion, pickup: typeof platePickup, springs: typeof springTank,
  gate: typeof gatedTank, duration: typeof gateSeconds, oversample: typeof tapeRate, modes: Float64Array,
  music = !!first.extraOversampling,
) {
  const model = Math.round(first.audioTankModel)
  // The spring preamps saturate even with Valve off. Only oversample those
  // stages. The coils compensate for the FIR delay on the first pass.
  const bank = model === 3 && music ? oversample(2) : undefined
  const tank = model === 4 ? gate(rate, duration) : model === 3 ? springs(rate, line, scatter, bank)
    : diffuse(rate, model === 2, modes, pickup, line, converter, scatter)
  const l = valve(rate, first.filter, circuit), r = valve(rate, first.filter, circuit)
  const meter = new Float32Array(2)
  function update(s: TankFrame) {
    tank.tune(s.audioTankDecay, .01 * s.audioTankDark, .01 * s.audioTankMotion)
    l.set(s.audioTankValve, s.audioTankGrid, .01 * s.audioTankCathode, .01 * s.audioTankSag)
    r.set(s.audioTankValve, s.audioTankGrid, .01 * s.audioTankCathode, .01 * s.audioTankSag)
  }
  update(first)
  // Fade the drive after the valve filters so the last delayed sample cannot
  // click. The old tank then rings freely through the host's 200 ms fade.
  const release = Math.max(1, Math.round(.004 * rate))
  let remaining = -1
  function retire() {
    if (remaining < 0) remaining = release
  }
  function process(
    _time: number, left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array,
  ) {
    const second = right ?? left
    let peak = 0
    for (let i = 0; i < outL.length; i++) {
      let x = 0, y = 0
      if (remaining !== 0) {
        const a = left ? left[i]! : 0, b = second ? second[i]! : 0
        x = l.tick(Number.isFinite(a) ? Math.max(-8, Math.min(8, a)) : 0)
        y = r.tick(Number.isFinite(b) ? Math.max(-8, Math.min(8, b)) : 0)
        if (remaining > 0) {
          const t = remaining-- / release
          const gain = t * t * (3 - 2 * t)
          x *= gain
          y *= gain
        }
      }
      const result = tank.tick(x, y)
      peak = Math.max(peak, Math.abs(result.l), Math.abs(result.r))
      outL[i] = limit(result.l)
      outR[i] = limit(result.r)
    }
    meter[0] = peak
    meter[1] = l.meter.faults + r.meter.faults
  }
  const panel = new Float32Array(4)
  return { update, process, retire, meter, get valves() { return l.active ? l.probe(r.meter, panel) : undefined } }
}

const parts = [delayLine, variableClock, quadValve, triode, softRail, diffusionTank, dispersion,
  platePickup, springTank, gatedTank, gateSeconds, tapeRate] as const
export const makeTank = (rate: number, s: InitialFrame, music?: boolean) =>
  tankKernel(rate, { ...s, filter: valveTable(rate) }, ...parts, plateModes(), music)

export const tankName = 'cascade-vintage-space'
export function tankSource() {
  const factories = parts.map(fn => fn.toString()).join(',')
  return volumeStripProcessor(tankName, `((...parts) => (rate, first) => (${tankKernel.toString()})(rate, first, ...parts))(
    ${factories}, (${plateModes.toString()})())`)
}
