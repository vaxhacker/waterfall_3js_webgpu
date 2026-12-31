import {
  devices,
  ids,
  routed,
  rhythmLevel,
  type Id,
  type Rack,
  type Slot,
} from '@waterfallmusic/sdk/constellation/bank'
import type { Frame, Processor, NoteGrid } from '@waterfallmusic/sdk/constellation/types'

/** One pulse of the host clock, in absolute seconds. Attacks before `from` have
 * passed, and nothing sounds at or after `to`. */
export interface Pulse {
  step: number
  time: number
  seconds: number
  root: number
  notes?: NoteGrid | undefined
  from?: number
  to?: number
}

// The same instant, reached by two different sums.
const epsilon = 1e-9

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
  type Windows = ReadonlyMap<Id, Float32Array>
  type Call = { voice: Voice; time: number; facts: string; send(): void }
  // Pulses are sent ahead of the clock and a processor cannot take one back.
  // Keep what each was told until it has sounded.
  let ahead: { step: number; heard: Windows; calls: Call[] }[] = []

  /** What a pulse tells each voice. Reading it again gives the same facts
   * until an edit changes something that the voice would play. */
  function read(pulse: Pulse, heard: Windows) {
    const calls: Call[] = []
    if (!rack) return calls
    const { step, time, seconds, root, notes = grid, from = time, to = Infinity } = pulse
    const late = from > time + epsilon
    const patches = routed(rack, step, windows, notes)
    // Compare modulators that follow audio on the same few samples.
    const settled = heard.size ? routed(rack, step, heard, notes) : patches
    for (const [id, voice] of live) {
      const s = rack[id]
      if (!s?.on) continue
      const { unit, envelope } = voice
      const patch = patches[id] ?? s.patch
      const add = (at: number, facts: unknown[], send: () => void) =>
        calls.push({
          voice,
          time: at,
          facts: JSON.stringify([id, step, seconds, root, settled[id] ?? s.patch, ...facts]),
          send,
        })
      const phase = notes && step % notes.length
      const hits =
        s.channel && notes && devices[id]!.midi
          ? (notes.channels.get(s.channel) ?? [])
              .filter(hit => Math.floor(hit.at) === phase)
              .map(hit => ({ ...hit, time: time + (hit.at - phase!) * seconds }))
              .filter(hit => hit.time >= from - epsilon && hit.time < to)
          : undefined
      // Part of this step has gone by. Only its remaining notes can start.
      if (late && !hits?.length) continue
      const start = Math.max(time, from)
      const level = rhythmLevel(s, step)
      add(time, ['level', level], () =>
        envelope.gain.setTargetAtTime(level, start, Math.min(0.008, seconds / 8)),
      )
      for (const { note, velocity, struck = velocity, time: at } of hits ?? []) {
        add(at, [note, struck], () => {
          const frame = { step, time: Math.max(at, start), seconds, root }
          unit.trigger?.(patch, frame, note, velocity)
          unit.noteOn?.(patch, note, velocity, frame)
          unit.latch?.(note, velocity)
        })
      }
      if (!hits || !(unit.trigger || unit.noteOn))
        add(time, ['pulse'], () => unit.pulse(patch, { step, time: start, seconds, root }))
    }
    return calls
  }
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
    pulse(step: number, time: number, seconds: number, root: number, rest?: Omit<Pulse, keyof Frame>) {
      if (!rack || !live.size) return
      const heard: Windows = new Map([...windows].map(([id, window]) => [id, window.slice()]))
      const calls = read({ step, time, seconds, root, ...rest }, heard)
      for (const call of calls) call.send()
      ahead = ahead.filter(({ calls }) => calls.some(call => call.time > ctx.currentTime))
      ahead.push({ step, heard, calls })
    },
    /** Whether the rack, as it is now, would send exactly what is still on
     * its way. A new strip level is no reason to take back an attack. */
    settled(now: number, pulses: readonly Pulse[]) {
      const waiting = (call: Call) => call.time >= now - epsilon
      const sent = ahead
        .flatMap(({ calls }) => calls)
        .filter(call => waiting(call) && [...live.values()].includes(call.voice))
      const due = pulses
        .flatMap(pulse => read(pulse, ahead.find(({ step }) => step === pulse.step)?.heard ?? windows))
        .filter(waiting)
      return (
        sent.length === due.length &&
        due.every((call, i) => call.facts === sent[i]!.facts && Math.abs(call.time - sent[i]!.time) < 1e-6)
      )
    },
    stop() {
      for (const [id, voice] of live) release(id, voice)
      listen(null)
      ahead = []
      grid = undefined
      rack = null
    },
  }
}
