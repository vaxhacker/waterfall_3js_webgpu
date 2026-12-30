import {
  devices,
  ids,
  routed,
  rhythmLevel,
  type Id,
  type Rack,
  type Slot,
} from '@waterfallsim/studio/scene/constellation/bank'
import type { Processor, NoteGrid } from '@waterfallsim/studio/scene/constellation/types'

/** Voices feed the Synth strip. Parallel wet returns use Grains, which
 * deliberately cannot be selected as a source. No tap points at Master. */
export function createRack(
  ctx: BaseAudioContext,
  strips: Record<Slot['source'] | 'Grains', AudioNode>,
  // Real mixer callers supply a post-fader tap, isolated from the wet return.
  fromStrip: (id: Slot['source'], beforeDry?: boolean) => AudioNode = id => strips[id],
) {
  type Voice = {
    connected: boolean
    envelope: GainNode
    output: GainNode
    balance?: StereoPannerNode
    pan?: number
    unit: Processor
    source: Slot['source']
  }
  const live = new Map<Id, Voice>()
  const taps = new Map<Id, { node: AnalyserNode; source: Slot['source']; pre: boolean; input: AudioNode }>()
  const windows = new Map<Id, Float32Array<ArrayBuffer>>()
  function listen(next: Rack | null) {
    for (const [id, tap] of taps) {
      const slot = next?.[id]
      if (!slot?.on || slot.source !== tap.source || !!slot.patch.beforeDry !== tap.pre) {
        tap.input.disconnect(tap.node)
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
      // The analyser is a terminal tap. Never add another route to the output.
      const pre = !!slot.patch.beforeDry
      const input = fromStrip(slot.source, pre)
      input.connect(node)
      taps.set(id, { node, source: slot.source, pre, input })
      windows.set(id, new Float32Array(node.fftSize))
    }
    for (const [id, tap] of taps) tap.node.getFloatTimeDomainData(windows.get(id)!)
  }
  let rack: Rack | null = null
  let grid: NoteGrid | undefined
  function release(id: Id, voice: Voice) {
    live.delete(id)
    if (voice.connected && voice.unit.input) fromStrip(voice.source).disconnect(voice.unit.input)
    voice.envelope.disconnect()
    voice.output.disconnect()
    voice.balance?.disconnect()
    voice.unit.close()
  }
  function update(
    next: Rack | null | undefined,
    tick: number,
    root: number,
    tempo: number,
    notes?: NoteGrid,
  ) {
    grid = notes
    if (!next && !rack) return
    rack = next ?? null
    for (const [id, voice] of live) if (!rack?.[id]?.on) release(id, voice)
    listen(rack)
    if (!rack) return
    const patches = routed(rack, tick, windows, grid)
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
      // Pan the individual receiver before voices meet at Synth. Keep the
      // native signal path until a channel actually moves away from centre.
      const pan = spec.midi && slot.channel ? (grid?.pan?.get(slot.channel) ?? 0) : 0
      if (pan && !voice.balance) {
        voice.balance = ctx.createStereoPanner()
        voice.balance.channelCountMode = 'explicit'
        voice.balance.pan.value = pan
        voice.pan = pan
        voice.envelope.disconnect(voice.output)
        voice.envelope.connect(voice.balance).connect(voice.output)
      }
      if (voice.balance && voice.pan !== pan) {
        voice.balance.pan.setTargetAtTime(pan, ctx.currentTime, 0.012)
        voice.pan = pan
      }
      const gain = voice.output.gain
      gain.setTargetAtTime(slot.level / 100, ctx.currentTime, 0.012)
      voice.unit.update(patches[id] ?? slot.patch, root, tempo)
    }
  }
  return {
    update,
    pulse(step: number, time: number, seconds: number, root: number) {
      if (!rack || !live.size) return
      const patches = routed(rack, step, windows, grid)
      for (const [id, v] of live) {
        const s = rack[id]
        if (s?.on) {
          v.envelope.gain.setTargetAtTime(rhythmLevel(s, step), time, Math.min(0.008, seconds / 8))
          const patch = patches[id] ?? s.patch
          if (s.channel && grid && devices[id]!.midi) {
            const phase = step % grid.length
            for (const hit of grid.channels.get(s.channel) ?? []) {
              if (Math.floor(hit.at) !== phase) continue
              const frame = { step, time: time + (hit.at - phase) * seconds, seconds, root }
              v.unit.trigger?.(patch, frame, hit.note, hit.velocity)
              v.unit.noteOn?.(patch, hit.note, hit.velocity, frame)
              v.unit.latch?.(hit.note, hit.velocity)
            }
            if (v.unit.trigger || v.unit.noteOn) continue
          }
          v.unit.pulse(patch, { step, time, seconds, root })
        }
      }
    },
    stop() {
      for (const [id, voice] of live) release(id, voice)
      listen(null)
      grid = undefined
      rack = null
    },
  }
}
