import { diodePair, warmStage } from '@waterfallsim/studio/scene/audiowarmer-color'
import { triode } from '@waterfallsim/studio/audio/triode'
import { prepareVintageBlock, vintageBlock } from '@waterfallsim/studio/audio/vintage-block'
import { halfBand, halfBandWeights } from '@waterfallsim/studio/scene/half-band'
import { stripWorklet, volumeStripProcessor } from '@waterfallsim/studio/scene/strip-worklet'
import { circuitChannel } from '@waterfallsim/studio/scene/vintage-circuit'
import type { Plan } from '@waterfallsim/studio/scene/vintage-filter'

interface Frame {
  plan: Plan
  loudness: number
  vintageModule?: WebAssembly.Module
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
  block?: typeof vintageBlock,
) {
  const duration = Math.ceil(rate * 0.016)
  const meter = new Float32Array(2)
  // A board can feed another board in every occupied slot. Five coincident
  // boosts and trim can add 132 dB each time. Six such boards can overflow
  // the Float32 link and spoil even a quiet cue that follows. Keep 240 dB
  // of headroom on that link. An isolated full-scale sweep, including its
  // peaks, still measures the linear network. This is far above the range
  // in which the color stages or the Master limiter do their work.
  function sample(value: number) {
    return Number.isFinite(value) ? Math.max(-1e12, Math.min(1e12, value)) : 0
  }
  function channel(p: Plan, ear: 0 | 1) {
    if (p.circuit) {
      const run = electronics(rate * (p.oversample ?? 2), p.circuit[ear], valve)
      const oversample = half(narrow),
        extra = p.oversample === 4 ? { filter: half(wide), buffer: new Float64Array(512) } : undefined
      const block = new Float64Array(128),
        up = new Float64Array(256)
      return (input: Float32Array | undefined, start: number, n: number) => {
        for (let i = 0; i < n; i++) block[i] = sample(input?.[start + i] ?? 0)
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
      for (let i = 0; i < n; i++) y[i] = sample(input?.[start + i] ?? 0)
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
      return y
    }
  }
  // A message crosses the worklet boundary by value. The same coil or
  // biquad comes back as a fresh object even if the user only turned a
  // disconnected knob. Compare the small compiled plans on edits, never
  // inside the sample loop. Include both ears and every companion history's
  // coefficient. A changed pole still needs a separate, stable crossfade.
  function equal(a: unknown, b: unknown): boolean {
    if (a === b) return true
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
    if (a instanceof Float64Array && b instanceof Float64Array) {
      if (a.length !== b.length) return false
      for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
      return true
    }
    for (const k in a) {
      if (!equal((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k])) return false
    }
    for (const k in b) if (!Object.hasOwn(a, k)) return false
    return true
  }
  function samePath(a: Plan, b: Plan) {
    return a === b || (
      a.color === b.color && a.oversample === b.oversample && a.makeup === b.makeup &&
      (!a.color || (a.pre === b.pre && a.drive === b.drive)) &&
      equal(a.sections, b.sections) && equal(a.matrix, b.matrix) && equal(a.circuit, b.circuit)
    )
  }
  // Valve and passive networks never run the four-section cascade. Reserving
  // a Wasm memory for each of them can exhaust Chrome's worklet address space
  // on a long batch of exports. Keep the compiled module for later edits.
  const { vintageModule } = first
  if (vintageModule) {
    const exports = WebAssembly.Module.exports(vintageModule)
    if (!exports.some(e => e.name === 'memory' && e.kind === 'memory') ||
      !exports.some(e => e.name === 'process' && e.kind === 'function'))
      throw Error('Invalid EQ+ WebAssembly module')
  }
  let cascade: ReturnType<typeof vintageBlock> | undefined
  function pairOf(plan: Plan) {
    const linear = !plan.circuit && !plan.matrix && !plan.color && plan.sections.length === 4
    if (linear && vintageModule && block) cascade ??= block(vintageModule)
    const render = linear ? cascade?.(plan.sections) : undefined
    if (render) {
      const left = new Float64Array(128), right = new Float64Array(128)
      return {
        plan, left, right,
        run(l: Float32Array | undefined, r: Float32Array | undefined, offset: number, n: number) {
          render(l, r, offset, n, left, right)
        },
      }
    }
    const l = channel(plan, 0), r = channel(plan, 1)
    return {
      plan, left: new Float64Array(0), right: new Float64Array(0),
      run(a: Float32Array | undefined, b: Float32Array | undefined, offset: number, n: number) {
        this.left = l(a, offset, n)
        this.right = r(b ?? a, offset, n)
      },
    }
  }
  let current = pairOf(first.plan),
    incoming: typeof current | undefined,
    pending: Plan | undefined
  let age = 0
  let change = duration, bend = 0, scale = 1
  // Output trim follows the board. It can change while a tank rings or
  // while two boards overlap. Give it one stereo ramp so a second edit
  // starts at the gain already reached by the first one.
  let gain = first.plan.trim, target = gain, ramp = 0
  return {
    meter,
    update(f: Partial<Frame>) {
      // A fader-only message must leave a queued board change alone. When
      // the dial returns to the incoming board, retire the queued change.
      const plan = f.plan
      if (!plan) return
      if (plan.trim !== target) {
        target = plan.trim
        ramp = duration
      }
      pending = samePath((incoming ?? current).plan, plan) ? undefined : plan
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
          change = duration
          bend = 0
          const from = current.plan.midGains, to = pending.midGains
          if (from && to) {
            // A 10 dB mid turn took 48 ms on the reference, with a
            // slower rise in dB at the start. Scale the time with the
            // turn so a sequence of small moves can keep up with a drag.
            const lower = to[0] - from[0], upper = to[1] - from[1]
            const delta = Math.abs(lower) >= Math.abs(upper) ? lower : upper
            if (delta) {
              change = Math.ceil(rate * Math.max(.016, Math.abs(delta) * .0048))
              bend = delta * 1.11 * Math.LN10 / 20
              scale = 1 / Math.expm1(bend)
            }
          }
          incoming = pairOf(pending)
          pending = undefined
          age = 0
        }
        const count = Math.min(128, outL.length - offset)
        current.run(left, right, offset, count)
        incoming?.run(left, right, offset, count)
        const a = current.left, b = current.right, c = incoming?.left, d = incoming?.right
        for (let i = 0; i < count; i++) {
          const progress = Math.min(1, (age + i) / change)
          const t = bend && incoming ? Math.expm1(bend * progress) * scale : progress
          if (ramp) {
            gain += (target - gain) / ramp
            ramp--
          }
          outL[offset + i] = sample(gain * (c ? a[i]! + t * (c[i]! - a[i]!) : a[i]!))
          outR[offset + i] = sample(gain * (d ? b[i]! + t * (d[i]! - b[i]!) : b[i]!))
        }
        if (incoming) age += count
        if (incoming && age >= change) {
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
export const vintageSource = (required = '') =>
  volumeStripProcessor(
    processor,
    `((stage,pair,half,n,w)=>(rate,frame)=>(${vintageKernel.toString()})(rate,frame,stage,pair,half,n,w,${circuitChannel.toString()},${triode.toString()},${vintageBlock.toString()}))(
    ${warmStage.toString()},new Float64Array(${JSON.stringify([...diodePair()])}),${halfBand.toString()},
    new Float64Array(${JSON.stringify([...narrow])}),new Float64Array(${JSON.stringify([...wide])}))`,
    required, 'vintageModule',
  )
export const vintageInsert = stripWorklet<Frame>({
  processor,
  source: () => vintageSource('EQ+'),
  program: { label: 'EQ+', prepare: async () => ({ vintageModule: await prepareVintageBlock() }) },
  readings: 2,
  heard: () => true,
  message: (before, next) => (before.plan === next.plan ? { loudness: next.loudness } : next),
})
