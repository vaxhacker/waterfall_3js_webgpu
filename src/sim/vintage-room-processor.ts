import { delayLine } from '@waterfallsim/studio/audio/delay-line'
import { softRail } from '@waterfallsim/studio/audio/headroom'
import { plateModes, platePickup } from '@waterfallsim/studio/audio/plate-modes'
import { quadValve, valveTable } from '@waterfallsim/studio/audio/quad-valve'
import { gatedTank, gateSeconds } from '@waterfallsim/studio/audio/room-burst'
import { diffusionTank, dispersion } from '@waterfallsim/studio/audio/room-diffusion'
import { springTank } from '@waterfallsim/studio/audio/room-springs'
import { triode } from '@waterfallsim/studio/audio/triode'
import { variableClock } from '@waterfallsim/studio/audio/variable-clock'
import { volumeStripProcessor } from '@waterfallsim/studio/scene/strip-worklet'
import type { TankFrame } from '@waterfallsim/studio/scene/vintage-room-design'

/** Wet only. The two sockets share FIR coefficients and have separate charge.
 * A model change uses a new parallel voice, so only one network runs here. */
function tankKernel(
  rate: number, first: TankFrame & { filter: Float64Array }, line: typeof delayLine,
  converter: typeof variableClock, valve: typeof quadValve, circuit: typeof triode, limit: typeof softRail,
  diffuse: typeof diffusionTank, scatter: typeof dispersion, pickup: typeof platePickup, springs: typeof springTank,
  gate: typeof gatedTank, duration: typeof gateSeconds, modes: Float64Array,
) {
  const model = Math.round(first.audioTankModel)
  const tank = model === 4 ? gate(rate, duration) : model === 3 ? springs(rate, line, scatter)
    : diffuse(rate, model === 2, modes, pickup, line, converter, scatter)
  const l = valve(rate, first.filter, circuit), r = valve(rate, first.filter, circuit)
  const meter = new Float32Array(2)
  function update(s: TankFrame) {
    tank.tune(s.audioTankDecay, .01 * s.audioTankDark, .01 * s.audioTankMotion)
    l.set(s.audioTankValve, s.audioTankGrid, .01 * s.audioTankCathode, .01 * s.audioTankSag)
    r.set(s.audioTankValve, s.audioTankGrid, .01 * s.audioTankCathode, .01 * s.audioTankSag)
  }
  update(first)
  function process(
    _time: number, left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array,
  ) {
    const second = right ?? left
    let peak = 0
    for (let i = 0; i < outL.length; i++) {
      const a = left ? left[i]! : 0, b = second ? second[i]! : 0
      const x = l.tick(Number.isFinite(a) ? Math.max(-8, Math.min(8, a)) : 0)
      const y = r.tick(Number.isFinite(b) ? Math.max(-8, Math.min(8, b)) : 0)
      const result = tank.tick(x, y)
      peak = Math.max(peak, Math.abs(result.l), Math.abs(result.r))
      outL[i] = limit(result.l)
      outR[i] = limit(result.r)
    }
    meter[0] = peak
    meter[1] = l.meter.faults + r.meter.faults
  }
  const panel = new Float32Array(4)
  return { update, process, meter, get valves() { return l.active ? l.probe(r.meter, panel) : undefined } }
}

const parts = [delayLine, variableClock, quadValve, triode, softRail, diffusionTank, dispersion,
  platePickup, springTank, gatedTank, gateSeconds] as const
export const makeTank = (rate: number, s: TankFrame) =>
  tankKernel(rate, { ...s, filter: valveTable(rate) }, ...parts, plateModes())

export const tankName = 'cascade-vintage-space'
export function tankSource() {
  const factories = parts.map(fn => fn.toString()).join(',')
  return volumeStripProcessor(tankName, `((...parts) => (rate, first) => (${tankKernel.toString()})(rate, first, ...parts))(
    ${factories}, (${plateModes.toString()})())`)
}
