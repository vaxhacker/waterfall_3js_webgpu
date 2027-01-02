import { sameVintage, type Vintage, type VintageRack } from '@waterfallsim/studio/scene/vintage-design'
import { vintagePlan, type Plan } from '@waterfallsim/studio/scene/vintage-filter'
import { vintageInsert } from '@waterfallsim/studio/scene/vintage-kernel'
import { analogBands, analogKeys, analogModel, type AnalogState } from '@waterfallsim/studio/scene/analog-design'
import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { afterFade } from '@waterfallsim/studio/scene/audio-timing'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'

/** Fixed before the movable rack. The clean, flat setting is a unity wire.
 * Allocate filters on demand and retire them after the bypass ramp. */
export function analogStage(nodes: ReturnType<typeof audioNodes>, id: TrackId, source: AudioNode) {
  const { ctx, gain, filter, initialize, set } = nodes
  const keys = analogKeys(id)
  const output = gain(1)
  let sink: AudioNode = output
  let vintage: ReturnType<typeof vintageInsert> | undefined
  let last: Vintage | undefined
  let frame: { plan: Plan; loudness: number } | undefined
  source.connect(sink)
  let bank: BiquadFilterNode[] | undefined
  let cancel: (() => void) | undefined
  let active = false
  let first = true
  let closed = false
  let model = 0, low = 0, mid = 0, hz = 1000, high = 0
  function release() {
    cancel = undefined
    if (!bank) return
    source.connect(sink)
    source.disconnect(bank[0]!)
    for (const node of bank) node.disconnect()
    bank = undefined
  }
  function update(s: Partial<AnalogState> & { vintageEQ?: VintageRack }) {
    const eq = s.vintageEQ?.[id]
    const changed = !sameVintage(last, eq)
    if (changed || (eq?.on && (!vintage?.ready || vintage.unavailable))) {
      if (eq?.on) {
        if (!vintage) {
          vintage = vintageInsert(output)
          const end = bank?.at(-1) ?? source
          end.disconnect(output)
          sink = vintage.input
          end.connect(sink)
        }
        // Reuse the coefficients while the strip holds the failure for this scene.
        if (changed || !frame) frame = { plan: vintagePlan(eq, ctx.sampleRate), loudness: 1 }
        vintage.update(frame, true)
      } else vintage?.silence()
    }
    last = eq
    const next = Math.round(s[keys.Model] ?? 0)
    const bass = s[keys.Low] ?? 0
    const body = s[keys.Mid] ?? 0
    const air = s[keys.High] ?? 0
    const center = s[keys.Hz] ?? 1000
    const on = (s[keys.Bypass] ?? 0) < 0.5 && !!(next || bass || body || air)
    const initial = first
    first = false
    if (!on) {
      if (!active || !bank) return
      active = false
      for (const f of bank) set(f.gain, 0, 0.01)
      // Return every band to unity before removing the bank. A quick re-enable cancels
      // this pending disconnect and reuses the same filter states so a late callback
      // cannot cut the new sound.
      cancel = afterFade(ctx, 0.18, release)
      return
    }
    if (active && next === model && low === bass && body === mid && air === high && center === hz) return
    cancel?.()
    cancel = undefined
    active = true
    model = next
    low = bass
    mid = body
    high = air
    hz = center
    const bands = analogBands(analogModel(model), low, mid, hz, high)
    if (!bank) {
      let end = source
      bank = bands.map(({ type, hz, q }) => {
        const node = filter(type, Math.min(ctx.sampleRate * 0.49, hz))
        node.channelCountMode = 'explicit'
        node.channelCount = 2
        initialize(node.Q, q)
        end = end.connect(node)
        return node
      })
      source.disconnect(sink)
      end.connect(sink)
    }
    for (const [i, band] of bands.entries()) {
      const node = bank[i]!
      const frequency = Math.min(ctx.sampleRate * 0.49, band.hz)
      if (initial) {
        initialize(node.frequency, frequency)
        initialize(node.gain, band.gain)
      } else {
        set(node.frequency, frequency, 0.016)
        set(node.Q, band.q, 0.016)
        set(node.gain, band.gain, 0.012)
      }
    }
  }
  return {
    output, update,
    get ready() { return vintage?.ready },
    get starting() { return vintage?.starting },
    get processing() { return active || !!vintage?.processing },
    get unavailable() { return !!vintage?.unavailable },
    get lost() { return !!vintage?.lost },
    close() {
      if (closed) return
      closed = true
      cancel?.()
      source.disconnect(bank?.[0] ?? sink)
      vintage?.close()
      if (bank) for (const node of bank) node.disconnect()
      output.disconnect()
    },
  }
}
