import {
  devices,
  ids,
  routed,
  rhythmLevel,
  type Id,
  type Rack,
  type Slot,
} from '@waterfallsim/studio/scene/constellation/bank'
import type { Processor, RackSources } from '@waterfallsim/studio/scene/constellation/types'

/** Voices feed the Synth strip. Parallel wet returns use Grains, which
 * deliberately cannot be selected as a source. No tap points at Master. */
export function createRack(
  ctx: BaseAudioContext,
  strips: Record<Slot['source'] | 'Grains', AudioNode>,
  // Real mixer callers supply a post-fader tap, isolated from the wet return.
  fromStrip: (id: Slot['source']) => AudioNode = id => strips[id],
  samples?: RackSources,
) {
  type Voice = {
    connected: boolean
    envelope: GainNode
    output: GainNode
    unit: Processor
    source: Slot['source']
  }
  const live = new Map<Id, Voice>()
  const taps = new Map<Id, { node: AnalyserNode; source: Slot['source'] }>()
  const windows = new Map<Id, Float32Array<ArrayBuffer>>()
  function listen(next: Rack | null) {
    for (const [id, tap] of taps) {
      const slot = next?.[id]
      if (!slot?.on || slot.source !== tap.source) {
        fromStrip(tap.source).disconnect(tap.node)
        windows.delete(id)
        taps.delete(id)
      }
    }
    if (!next) return
    for (const id of ids) {
      const slot = next[id]
      if (!devices[id]!.sense || !slot?.on || taps.has(id)) continue
      const node = ctx.createAnalyser()
      node.fftSize = 2048
      fromStrip(slot.source).connect(node)
      taps.set(id, { node, source: slot.source })
      windows.set(id, new Float32Array(node.fftSize))
    }
    for (const [id, tap] of taps) tap.node.getFloatTimeDomainData(windows.get(id)!)
  }
  let rack: Rack | null = null
  function release(id: Id, voice: Voice) {
    live.delete(id)
    if (voice.connected && voice.unit.input) fromStrip(voice.source).disconnect(voice.unit.input)
    voice.envelope.disconnect()
    voice.output.disconnect()
    voice.unit.close()
  }
  function update(next: Rack | null | undefined, tick: number, root: number, tempo: number) {
    if (!next && !rack) return
    rack = next ?? null
    for (const [id, voice] of live) if (!rack?.[id]?.on) release(id, voice)
    listen(rack)
    if (!rack) return
    const patches = routed(rack, tick, windows)
    for (const id of ids) {
      const spec = devices[id]!
      const slot = rack[id]
      if (!slot?.on || !spec.create) continue
      let voice = live.get(id)
      if (!voice) {
        const output = ctx.createGain()
        output.gain.value = 0
        const envelope = ctx.createGain()
        envelope.connect(output)
        const unit = spec.create(ctx, envelope)
        // A sampling instrument can listen to Falls without feeding Synth back into itself.
        const source = spec.kind === 'effect' ? slot.source : 'Falls'
        const connected = !!unit.input && (spec.capture?.(slot.patch) ?? true)
        if (connected && unit.input) fromStrip(source).connect(unit.input)
        output.connect(spec.kind === 'effect' ? strips.Grains : strips.Synth)
        voice = { connected, envelope, output, unit, source }
        live.set(id, voice)
      }
      if (spec.kind === 'effect' && voice.source !== slot.source && voice.unit.input) {
        fromStrip(voice.source).disconnect(voice.unit.input)
        fromStrip(slot.source).connect(voice.unit.input)
        voice.source = slot.source
      }
      if (spec.capture && voice.unit.input) {
        const armed = spec.capture(slot.patch)
        if (armed !== voice.connected) {
          if (armed) fromStrip(voice.source).connect(voice.unit.input)
          else fromStrip(voice.source).disconnect(voice.unit.input)
          voice.connected = armed
        }
      }
      const gain = voice.output.gain
      gain.setTargetAtTime(slot.level / 100, ctx.currentTime, 0.012)
      voice.unit.update(patches[id] ?? slot.patch, root, tempo, samples)
    }
  }
  return {
    update,
    get ready() {
      return Promise.all(Array.from(live.values(), v => v.unit.ready)).then(() => undefined)
    },
    pulse(step: number, time: number, seconds: number, root: number) {
      if (!rack || !live.size) return
      const patches = routed(rack, step, windows)
      for (const [id, v] of live) {
        const s = rack[id]
        if (s?.on) {
          v.envelope.gain.setTargetAtTime(
            rhythmLevel(s, step),
            time,
            Math.min(0.008, seconds / 8),
          )
          v.unit.pulse(patches[id] ?? s.patch, { step, time, seconds, root })
        }
      }
    },
    stop() {
      for (const [id, voice] of live) release(id, voice)
      listen(null)
      rack = null
    },
  }
}
