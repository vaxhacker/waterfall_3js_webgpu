import { diodePair, warmStage } from './audiowarmer-color'
import { triode } from '../audio/triode'
import { halfBand, halfBandWeights } from './half-band'
import { stripWorklet, volumeStripProcessor } from './strip-worklet'
import { circuitChannel } from './vintage-circuit'
import type { Plan } from './vintage-filter'

interface Frame {
  plan: Plan
  loudness: number
}

// Compile coefficients on the control thread. Circuit runs the entire
// path at 2x or 4x. Other colors oversample only the amplifier at 4x.
// Crossfade plans instead of interpolating feedback poles.
export function vintageKernel(
  rate: number,
  first: Frame,
  stage: typeof warmStage,
  pair: Float64Array,
  half: typeof halfBand,
  narrow: Float64Array,
  wide: Float64Array,
  electronics: typeof circuitChannel,
  valve: typeof triode,
) {
  const duration = Math.ceil(rate * 0.016)
  const meter = new Float32Array(2)
  function channel(p: Plan, ear: 0 | 1) {
    if (p.circuit) {
      const run = electronics(rate * (p.oversample ?? 2), p.circuit[ear], valve)
      const oversample = half(narrow),
        extra = p.oversample === 4 ? { filter: half(wide), buffer: new Float64Array(512) } : undefined
      const block = new Float64Array(128),
        up = new Float64Array(256)
      return (input: Float32Array | undefined, start: number, n: number) => {
        for (let i = 0; i < n; i++) block[i] = input?.[start + i] ?? 0
        oversample.up(block, 0, n, up)
        if (extra) {
          const { filter, buffer } = extra
          filter.up(up, 0, 2 * n, buffer)
          for (let i = 0; i < 4 * n; i++) buffer[i] = run(buffer[i]!)
          filter.down(buffer, 2 * n, up, 0)
        } else {
          for (let i = 0; i < 2 * n; i++) up[i] = run(up[i]!)
        }
        oversample.down(up, n, block, 0)
        for (let i = 0; i < n; i++) block[i] = block[i]! * p.trim
        return block
      }
    }
    const { matrix, sections, drive, color, pre } = p
    const size = matrix?.size ?? 0
    let state = new Float64Array(size),
      next = new Float64Array(size)
    const delays = new Float64Array(2 * sections.length)
    const amp = color ? stage(rate * 4, pair) : undefined
    const one = half(narrow),
      two = half(wide)
    const up = new Float64Array(256),
      high = new Float64Array(512),
      hot = new Float64Array(512)
    function bend(block: Float64Array, n: number) {
      if (!amp) return
      for (let i = 0; i < n; i++) block[i] = block[i]! * drive
      one.up(block, 0, n, up)
      two.up(up, 0, 2 * n, high)
      amp.render(color, high, hot, 4 * n)
      two.down(hot, 2 * n, up, 0)
      one.down(up, n, block, 0)
      for (let i = 0; i < n; i++) block[i] = block[i]! / drive
    }
    const y = new Float64Array(128)
    return (input: Float32Array | undefined, start: number, n: number) => {
      for (let i = 0; i < n; i++) y[i] = input?.[start + i] ?? 0
      if (pre) bend(y, n)
      if (matrix) {
        const a = matrix.values
        for (let i = 0; i < n; i++) {
          state[0] = y[i]!
          for (let r = 0, off = 0; r < size; r++) {
            let sum = 0
            for (let j = 0; j < size; j++) sum += a[off++]! * state[j]!
            next[r] = sum
          }
          const prev = state
          state = next
          next = prev
          y[i] = state[0]! * p.makeup
        }
      }
      for (let j = 0; j < sections.length; j++) {
        const s = sections[j]!
        let u = delays[j * 2]!,
          v = delays[j * 2 + 1]!
        for (let i = 0; i < n; i++) {
          const x = y[i]!,
            z = s[0] * x + u
          u = s[1] * x - s[3] * z + v
          v = s[2] * x - s[4] * z
          y[i] = z
        }
        delays[j * 2] = u
        delays[j * 2 + 1] = v
      }
      if (!pre) bend(y, n)
      for (let i = 0; i < n; i++) y[i] = y[i]! * p.trim
      return y
    }
  }
  const pairOf = (plan: Plan) => ({ l: channel(plan, 0), r: channel(plan, 1) })
  let current = pairOf(first.plan),
    incoming: typeof current | undefined,
    pending: Plan | undefined
  let age = 0
  return {
    meter,
    update(f: Partial<Frame>) {
      // The volume wrapper takes fader moves. Preserve both the ringing
      // circuit and any queued switch until a new EQ plan arrives.
      if (f.plan) pending = f.plan
    },
    process(
      _time: number,
      left: Float32Array | undefined,
      right: Float32Array | undefined,
      outL: Float32Array,
      outR: Float32Array,
    ) {
      for (let offset = 0; offset < outL.length; offset += 128) {
        if (!incoming && pending) {
          incoming = pairOf(pending)
          pending = undefined
          age = 0
        }
        const count = Math.min(128, outL.length - offset)
        const a = current.l(left, offset, count),
          b = current.r(right ?? left, offset, count)
        const c = incoming?.l(left, offset, count),
          d = incoming?.r(right ?? left, offset, count)
        for (let i = 0; i < count; i++) {
          const t = Math.min(1, (age + i) / duration)
          outL[offset + i] = c ? a[i]! + t * (c[i]! - a[i]!) : a[i]!
          outR[offset + i] = d ? b[i]! + t * (d[i]! - b[i]!) : b[i]!
        }
        if (incoming) age += count
        if (incoming && age >= duration) {
          current = incoming
          incoming = undefined
        }
      }
    },
  }
}
const narrow = halfBandWeights(8, 0.025),
  wide = halfBandWeights(4, 0.2)
export const makeVintage = (rate: number, plan: Plan) =>
  vintageKernel(rate, { plan, loudness: 1 }, warmStage, diodePair(), halfBand, narrow, wide, circuitChannel, triode)
const processor = 'cascade-vintage-eq'
export const vintageSource = () =>
  volumeStripProcessor(
    processor,
    `((stage,pair,half,n,w)=>(rate,frame)=>(${vintageKernel.toString()})(rate,frame,stage,pair,half,n,w,${circuitChannel.toString()},${triode.toString()}))(
    ${warmStage.toString()},new Float64Array(${JSON.stringify([...diodePair()])}),${halfBand.toString()},
    new Float64Array(${JSON.stringify([...narrow])}),new Float64Array(${JSON.stringify([...wide])}))`,
  )
export const vintageInsert = stripWorklet<Frame>({
  processor,
  source: vintageSource,
  readings: 2,
  heard: () => true,
  message: (before, next) => (before.plan === next.plan ? { loudness: next.loudness } : next),
})
