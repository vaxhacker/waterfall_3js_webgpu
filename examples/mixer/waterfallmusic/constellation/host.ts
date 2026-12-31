import {
  devices,
  ids,
  outputChannel,
  routed,
  rhythmLevel,
  type Id,
  type Rack,
  type Slot,
} from '@waterfallmusic/sdk/constellation/bank'
import type { Frame, Processor, NoteGrid } from '@waterfallmusic/sdk/constellation/types'

/** One pulse of the host clock, in absolute seconds. Attacks before `from` have
 * passed, and nothing sounds at or after `to`. */
export interface Pulse extends Frame {
  /** Which pulse of the performance this is. The step alone can come up twice
   * within the lookahead when a loop is only one or two steps long. */
  count?: number
  notes?: NoteGrid | undefined
  from?: number
  to?: number
}

type PulseOptions = Omit<Pulse, 'step' | 'time' | 'seconds' | 'root'>

// The same instant, reached by two different sums.
const epsilon = 1e-9

export interface RackOutput {
  node: AudioNode
  gain: number
  pan: number
}

/** Unassigned voices feed Synth. Parallel wet returns use Grains, which
 * deliberately cannot be selected as a source. No tap points at Master. */
export function createRack(
  ctx: BaseAudioContext,
  strips: Record<Slot['source'] | 'Grains', AudioNode>,
  // Real mixer callers supply a post-fader tap, isolated from the wet return.
  fromStrip: (id: Slot['source'], beforeDry?: boolean) => AudioNode = id => strips[id],
  trackOutput?: (channel: number) => RackOutput,
) {
  type Voice = {
    connected: boolean
    envelope: GainNode
    output: GainNode
    target: AudioNode
    balance?: StereoPannerNode
    pan?: number
    unit: Processor
    source: Slot['source']
    playing: Set<AudioScheduledSourceNode>
  }
  const live = new Map<Id, Voice>()
  const tails = new Set<Voice>()
  const taps = new Map<Id, { node: AnalyserNode; source: Slot['source']; pre: boolean; input: AudioNode }>()
  const windows = new Map<Id, Float32Array<ArrayBuffer>>()
  function listen(next: Rack | null) {
    for (const [id, tap] of taps) {
      const slot = next?.[id]
      if (!slot?.on || slot.source !== tap.source || !!slot.patch.beforeDry !== tap.pre) {
        tap.input.disconnect(tap.node)
        windows.delete(id)
        for (const { heard } of ahead) heard.delete(id)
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
    for (const [id, tap] of taps) {
      const samples = windows.get(id)!
      tap.node.getFloatTimeDomainData(samples)
      // Freeze the first reading from a new tap for each pending pulse.
      for (const { heard } of ahead) if (!heard.has(id)) heard.set(id, samples.slice())
    }
  }
  let rack: Rack | null = null
  let grid: NoteGrid | undefined
  type Windows = Map<Id, Float32Array>
  type Call = {
    voice: Voice
    time: number
    facts: string
    level: boolean
    sources: AudioScheduledSourceNode[]
    send(): void
  }
  let ahead: { count: number; heard: Windows; calls: Call[] }[] = []

  // Attacks can share a cache, a nonlinear output and ringing tails.
  // Keep the one-shots of each attack so we can withdraw just that attack.
  // Bind native Web Audio methods to the real context and never patch it.
  let writing: Call | undefined
  const noteContext = new Proxy(ctx, {
    get(target, key) {
      if (key === 'createBufferSource' || key === 'createOscillator')
        return () => {
          const source = target[key]()
          writing?.sources.push(source)
          return source
        }
      const value: unknown = Reflect.get(target, key, target)
      return typeof value === 'function' ? value.bind(target) : value
    },
  })
  function send(call: Call) {
    writing = call
    try {
      call.send()
    } finally {
      writing = undefined
    }
    const { voice } = call
    for (const source of call.sources) {
      if (!source.addEventListener) continue
      voice.playing.add(source)
      source.addEventListener(
        'ended',
        () => {
          voice.playing.delete(source)
          if (!voice.playing.size && tails.has(voice)) release(voice)
        },
        { once: true },
      )
    }
  }
  function cancel(call: Call) {
    for (const source of call.sources) {
      call.voice.playing.delete(source)
      source.stop()
      source.disconnect()
    }
  }

  /** What a pulse tells each voice. Reading it again gives the same facts
   * until an edit changes something that the voice would play. */
  function read(pulse: Pulse, heard: Windows) {
    const calls: Call[] = []
    if (!rack) return calls
    const { step, time, seconds, root, barSteps, notes = grid, from = time, to = Infinity } = pulse
    const late = from > time + epsilon
    // Compare modulators that follow audio on the same few samples.
    const patches = routed(rack, step, heard, notes)
    for (const [id, voice] of live) {
      const s = rack[id]
      if (!s?.on) continue
      const { unit, envelope } = voice
      const spec = devices[id]!
      const patch = patches[id] ?? s.patch
      const add = (at: number, facts: unknown[], send: () => void, level = false) =>
        calls.push({
          voice,
          time: at,
          facts: JSON.stringify([id, step, at, seconds, ...facts]),
          level,
          sources: [],
          send,
        })
      const phase = notes && step % notes.length
      const hits =
        s.channel && notes && spec.midi
          ? (notes.channels.get(s.channel) ?? [])
              .filter(hit => Math.floor(hit.at) === phase)
              .map(hit => ({ ...hit, time: time + (hit.at - phase!) * seconds }))
              .filter(hit => hit.time >= from - epsilon && hit.time < to)
          : undefined
      // Part of this step has gone by. Only its remaining notes can start.
      if (late && !hits?.length) continue
      const start = Math.max(time, from)
      const level = rhythmLevel(s, step)
      add(
        time,
        ['level', level],
        () => envelope.gain.setTargetAtTime(level, start, Math.min(0.008, seconds / 8)),
        true,
      )
      for (const { note, velocity, time: at } of hits ?? []) {
        add(at, ['note', root, patch, note, velocity], () => {
          const frame = { step, time: Math.max(at, start), seconds, root }
          unit.trigger?.(patch, frame, note, velocity)
          unit.noteOn?.(patch, note, velocity, frame)
          unit.latch?.(note, velocity)
        })
      }
      if (!hits || !(unit.trigger || unit.noteOn)) {
        const facts = unit.cancelPulses
          ? ['pulse', root, patch, barSteps]
          : spec.midi || spec.oneShots
            ? ['pulse', root, patch, hits?.at(-1)?.note]
            : ['pulse']
        add(time, facts, () => unit.pulse(patch, { step, time: start, seconds, root, barSteps }))
      }
    }
    return calls
  }
  function changes(now: number, pulses: readonly Pulse[]) {
    const waiting = (call: Call) => call.time >= now - epsilon
    const voices = new Set(live.values())
    // A chord can contain the same pitch and velocity more than once.
    const pending = new Map<string, Call[]>()
    for (const { calls } of ahead) {
      for (const call of calls) {
        if (!waiting(call) || !voices.has(call.voice)) continue
        const list = pending.get(call.facts) ?? []
        list.push(call)
        pending.set(call.facts, list)
      }
    }
    const added = new Set<Call>()
    const next = pulses.map(pulse => {
      const { count = pulse.step } = pulse
      const heard = ahead.find(sent => sent.count === count)?.heard ?? snapshot()
      const calls = read(pulse, heard)
        .filter(waiting)
        .map(call => {
          const queued = pending.get(call.facts)?.pop()
          if (queued) return queued
          added.add(call)
          return call
        })
      return { count, heard, calls }
    })
    return { next, added, removed: [...pending.values()].flat() }
  }
  const snapshot = (): Windows => new Map([...windows].map(([id, window]) => [id, window.slice()]))
  function release(voice: Voice) {
    tails.delete(voice)
    if (voice.connected && voice.unit.input) fromStrip(voice.source).disconnect(voice.unit.input)
    voice.envelope.disconnect()
    voice.output.disconnect()
    voice.balance?.disconnect()
    voice.unit.close()
  }
  function retire(id: Id, voice: Voice) {
    live.delete(id)
    const now = ctx.currentTime
    for (const { calls } of ahead)
      for (const call of calls) if (call.voice === voice && call.time >= now - epsilon) cancel(call)
    if (!voice.playing.size) return release(voice)
    // Removing a layer retires its output after the last struck note.
    voice.envelope.gain.cancelScheduledValues(now)
    tails.add(voice)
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
    for (const [id, voice] of live) if (!rack?.[id]?.on) retire(id, voice)
    listen(rack)
    if (!rack) return
    const patches = routed(rack, tick, windows, grid)
    for (const id of ids) {
      const spec = devices[id]!
      const slot = rack[id]
      if (!slot?.on || !spec.create) continue
      const channel = outputChannel(id, slot)
      const track = channel ? trackOutput?.(channel) : undefined
      const target = track?.node ?? (spec.kind === 'effect' ? strips.Grains : strips.Synth)
      let voice = live.get(id)
      if (!voice) {
        const output = ctx.createGain()
        output.gain.value = 0
        const envelope = ctx.createGain()
        envelope.connect(output)
        const unit = spec.create(spec.midi || spec.oneShots ? noteContext : ctx, envelope)
        // The scheduler checks the capture path before attaching a tap.
        const source = spec.kind === 'effect' ? slot.source : 'Falls'
        const connected = !!unit.input && (spec.capture?.(slot.patch) ?? true)
        if (connected && unit.input) fromStrip(source).connect(unit.input)
        output.connect(target)
        voice = { connected, envelope, output, target, unit, source, playing: new Set() }
        live.set(id, voice)
      } else if (voice.target !== target) {
        voice.output.disconnect(voice.target)
        voice.output.connect(target)
        voice.target = target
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
      // Pan the individual receiver before voices meet at the strip. Keep the
      // native signal path until a channel actually moves away from centre.
      const pan = track?.pan ?? (channel ? (grid?.pan?.get(channel) ?? 0) : 0)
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
      // Note velocity already includes the receiving channel's CC7 and CC11.
      const scale = slot.owner && track ? track.gain : 1
      voice.output.gain.setTargetAtTime((slot.level / 100) * scale, ctx.currentTime, 0.012)
      voice.unit.update(patches[id] ?? slot.patch, root, tempo)
    }
  }
  return {
    update,
    feeds(node: AudioNode) {
      for (const voice of live.values()) if (voice.target === node) return true
      for (const voice of tails) if (voice.target === node) return true
      return false
    },
    pulse(step: number, time: number, seconds: number, root: number, rest?: PulseOptions) {
      if (!rack || !live.size) return
      const heard = snapshot()
      const calls = read({ step, time, seconds, root, ...rest }, heard)
      for (const call of calls) send(call)
      ahead = ahead.filter(({ calls }) => calls.some(call => call.time >= ctx.currentTime - epsilon))
      ahead.push({ count: rest?.count ?? step, heard, calls })
    },
    /** Whether the rack, as it is now, would send exactly what is still on
     * its way. A new strip level is no reason to take back an attack. */
    settled(now: number, pulses: readonly Pulse[]) {
      const { added, removed } = changes(now, pulses)
      return !added.size && !removed.length
    },
    refill(now: number, pulses: readonly Pulse[]) {
      const { next, added, removed } = changes(now, pulses)
      // Preserve subdivisions of the sounding step. From the first changed
      // pulse onward, replay even unchanged steps that share its automation.
      const replay = new Map<Voice, number>()
      for (const { voice, time, level } of [...removed, ...added])
        if (!level && voice.unit.cancelPulses)
          replay.set(voice, Math.min(time, replay.get(voice) ?? Infinity))
      for (const [voice, at] of replay) voice.unit.cancelPulses?.(Math.max(now, at))
      const levels = new Set<Voice>()
      for (const call of removed) {
        if (call.level) levels.add(call.voice)
        cancel(call)
      }
      for (const voice of levels) voice.envelope.gain.cancelScheduledValues(now)
      for (const { calls } of next)
        for (const call of calls) {
          const { voice, time, level } = call
          if (added.has(call) || (level ? levels.has(voice) : time >= (replay.get(voice) ?? Infinity)))
            send(call)
        }
      ahead = next
    },
    stop() {
      for (const voice of live.values()) release(voice)
      live.clear()
      for (const voice of tails) release(voice)
      listen(null)
      ahead = []
      grid = undefined
      rack = null
    },
  }
}
