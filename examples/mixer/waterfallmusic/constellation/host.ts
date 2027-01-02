import {
  devices,
  ids,
  outputChannel,
  routed,
  rhythmLevel,
  trackGesture,
  withdrawable,
  type Id,
  type Rack,
  type RackModulation,
  type Slot,
} from '@waterfallmusic/sdk/constellation/bank'
import { chaseGesture } from '@waterfallmusic/sdk/constellation/pulse-queue'
import { copyWindow } from '@waterfallmusic/sdk/constellation/sounding'
import type { InsertClock } from '@waterfallmusic/sdk/constellation/strips'
import type { Attack, Frame, NoteGrid, Patch } from '@waterfallmusic/sdk/constellation/types'
import { panGuard, type StreamPlayer } from '@waterfallmusic/sdk/constellation/voices'

/** One pulse of the host clock, in absolute seconds. Attacks before `from` have
 * passed, and nothing sounds at or after `to`. */
export interface Pulse extends Frame {
  /** Which pulse of the performance this is. The step alone can come up twice
   * within the lookahead when a loop is only one or two steps long. */
  count?: number
  notes?: NoteGrid | undefined
  /** First place the MIDI modulators may look back to, in swung sixteenths. */
  triggerFrom?: number
  /** At a jump the note window can differ from the swung pulse. */
  attack?(at: number): number | undefined
  /** Length in seconds after accounting for cuts and ties at a jump. */
  gate?(hit: Attack, time: number, duration: number): number
  /** Remaining seconds of the keys to pick up at this opening. */
  chase?: {
    time: number
    held: ReadonlyMap<Attack, number>
    /** At Play a stream goes on where it was in the key. A new clock knows
     * which notes were still down, as power can let go of one early. */
    resume?: { notes: ReadonlySet<number> | undefined }
  }
  from?: number
  to?: number
}

type PositionAt = (time: number) => {
  position: number
  notes: NoteGrid | undefined
  triggerFrom?: number | undefined
}

type PulseOptions = Omit<Pulse, 'step' | 'time' | 'seconds' | 'root'>

/** Asked before each piece of slow work in a tick. False puts it off. */
export interface Allowance {
  take(): boolean
}

/** How far ahead, in pulses, notes are made ready. */
export const horizon = 8

// The same instant, reached by two different sums.
const epsilon = 1e-9

// Seconds in which a device that is switched off while it plays falls to 37%. After
// 8 ms it is 35 dB down. After eight of these, at -69 dB, it can be let go.
const fade = 0.002

/** A key as a device plays it. */
type Sound = { patch: Patch; frame: Frame }

// A MIDI-triggered route can move twice within one pulse. Keep chords cheap by
// sharing a routed patch among every note at the same musical instant.
function pulsePatches(
  rack: Rack,
  windows: ReadonlyMap<Id, Float32Array>,
  grid?: NoteGrid,
  from?: number,
  barSteps?: number,
  modulation?: RackModulation,
) {
  const patches = new Map<number, ReturnType<typeof routed>>()
  return (tick: number) => {
    let current = patches.get(tick)
    if (!current) {
      current = routed(rack, tick, windows, grid, from, barSteps, modulation)
      patches.set(tick, current)
    }
    return current
  }
}

/** Make the notes of a coming pulse ready, for the devices that render them.
 * Returns false when the tick has no time left for one of them. */
export function prepareNotes(
  ctx: BaseAudioContext,
  rack: Rack,
  windows: ReadonlyMap<Id, Float32Array>,
  { step, time, seconds, root, notes, triggerFrom, attack, barSteps, swing, to = Infinity }: Pulse,
  allowance: Allowance,
  done?: (id: Id, note: number, sound: Sound) => void,
  modulation?: RackModulation,
) {
  if (!notes || time >= to) return true
  const atTick = pulsePatches(rack, windows, notes, triggerFrom, barSteps, modulation)
  for (const [id, slot] of Object.entries(rack)) {
    const { midi, prepare } = devices[id]!
    if (!prepare || !midi || !slot?.on || !slot.channel) continue
    const row = attack ? undefined : notes.atStep?.(slot.channel, step % notes.length)
    for (const { at, note, gesture } of row ?? notes.channels.get(slot.channel) ?? []) {
      if (attack ? attack(at) === undefined : Math.floor(at) !== step % notes.length) continue
      const patch = atTick(step - (step % notes.length) + at)[id] ?? slot.patch
      const frame = { step, time, seconds, root, barSteps, swing, gesture, loopSteps: notes.length }
      if (prepare(ctx, patch, frame, note, true)) {
        if (!allowance.take()) return false
        prepare(ctx, patch, frame, note)
      }
      done?.(id, note, { patch, frame })
    }
  }
  return true
}

export interface RackOutput {
  node: AudioNode
  gain: number
  pan: number
}

type Source = NonNullable<Slot['source']>

/** Unassigned voices feed Synth. Strip effects listen to this clock but
 * take audio only from the rack in which the mixer mounted them. */
export function createRack(
  ctx: BaseAudioContext,
  strips: Record<Source, AudioNode>,
  // Sensors and armed recording instruments use independent mixer taps.
  fromStrip: (id: Source, beforeDry?: boolean) => AudioNode = id => strips[id],
  trackOutput?: (channel: number) => RackOutput,
  ownerOf?: (id: Id) => number,
  inserts?: InsertClock,
  song?: object,
  /** When the first sound can come, in seconds of the context. */
  start = 0,
  modulation?: RackModulation,
) {
  type Voice = {
    id: Id
    connected: boolean
    envelope: GainNode
    output: GainNode
    target: AudioNode
    level?: number
    balance?: StereoPannerNode
    pan?: number
    unit: StreamPlayer
    guard?: WaveShaperNode
    tail?: () => void
    playing: Set<AudioScheduledSourceNode>
    /** Plays the notes of a channel instead of its own pattern. */
    channel: number
    /** When the fade of a device that was cut off is over, in seconds. */
    faded?: number
  }
  const live = new Map<Id, Voice>()
  const tails = new Set<Voice>()
  const taps = new Map<
    Id,
    { node: AnalyserNode; source: Source; pre: boolean; signal: number | undefined; input: AudioNode }
  >()
  const windows = new Map<Id, Float32Array<ArrayBuffer>>()
  let previousTick = -Infinity
  function listen(next: Rack | null, tick = 0) {
    const seek = tick < previousTick - epsilon
    previousTick = tick
    for (const [id, tap] of taps) {
      const slot = next?.[id]
      if (
        !slot?.on ||
        slot.source !== tap.source ||
        !!slot.patch.beforeDry !== tap.pre ||
        slot.patch.source !== tap.signal
      ) {
        tap.input.disconnect(tap.node)
        windows.delete(id)
        taps.delete(id)
      } else if (id === 'sounding' && seek) {
        // The window owns the held readings. The connected analyser already
        // has live audio, whereas a new one would latch silence on this beat.
        windows.set(id, new Float32Array(tap.node.fftSize))
      } else continue
      for (const { heard } of ahead) heard.delete(id)
    }
    if (!next) return
    for (const id of ids) {
      const slot = next[id]
      if (!devices[id]!.sense || !slot?.on || !slot.source || taps.has(id)) continue
      const node = ctx.createAnalyser()
      node.fftSize = 2048
      // The analyser is a terminal tap. Never add another route to the output.
      const pre = !!slot.patch.beforeDry
      const input = fromStrip(slot.source, pre)
      input.connect(node)
      taps.set(id, { node, source: slot.source, pre, signal: slot.patch.source, input })
      windows.set(id, new Float32Array(node.fftSize))
    }
    for (const [id, tap] of taps) {
      const samples = windows.get(id)!
      tap.node.getFloatTimeDomainData(samples)
      // Freeze the first reading from a new tap for each pending pulse.
      for (const { heard } of ahead) if (!heard.has(id)) heard.set(id, copyWindow(samples))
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
    /** Which key it plays, and with which sound, on a device that prepares. */
    note?: number
    sound?: Sound
    send(): void
  }
  let ahead: { count: number; heard: Windows; calls: Call[] }[] = []
  // A pulse number identifies a *visit*, even when Ping-Pong plays the
  // same square twice. Store voice identities, not IDs. A replacement
  // with the same name has never heard the early pulse.
  //
  //        pulse     9       10       11       12
  //        safe      A        A        A        A    (early)
  //        other     .        .        .        .
  //        inserts   .        .        .        .
  //        clock     @ -----> B        .        .    (regular)
  //
  // B fills the two empty rows. The scroll of remove curse (refill)
  // withdraws unused A calls through the existing per-call diff, leaving
  // notes already sounding alone. Never send the inserts a second pulse.
  const reservations = new Map<number, Set<Voice>>()
  function reversible(voice: Voice) {
    // A live analyser can change between this tick and the regular
    // booking. Keep the whole modulation graph on one current snapshot.
    if (taps.size) return false
    const { reserve, prepare, streams } = devices[voice.id]!
    // A stream owns its automation. Only it can withdraw an early MIDI attack.
    if (streams && !(voice.channel && voice.unit.trigger && voice.unit.recall)) return false
    // A future repeat can displace a waiting cold key before it renders.
    if (voice.channel && prepare) return false
    return reserve === 'both' || reserve === (voice.channel ? 'midi' : 'pattern')
  }
  // Notes that still have to be rendered. One waits here until it is ready, or
  // until its key comes again, so an edit never costs a chord one of its notes.
  let waiting: Call[] = []
  let allowance: Allowance | undefined
  // The first pulse whose notes may still need work.
  let ready = 0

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
  /** Everything that was struck on a voice is over. */
  const silent = ({ playing, unit }: Voice) => !playing.size && (unit.lastSound?.() ?? 0) <= ctx.currentTime
  /** Nothing is left of a voice that was taken out. */
  const over = (voice: Voice) =>
    voice.faded === undefined ? silent(voice) : voice.faded <= ctx.currentTime + epsilon
  /** Only the exact routed patch and gesture can satisfy this attack.
   * A cache miss consumes the same budget even at the deadline. Keep the
   * original call queued until a tick can render it or an edit cancels it. */
  function send(call: Call) {
    const { note, sound, voice } = call
    if (allowance && sound && devices[voice.id]!.prepare!(ctx, sound.patch, sound.frame, note!, true)) {
      if (!allowance.take()) return wait(call)
    }
    // A prepared repeat also supersedes a waiting hit. Otherwise that
    // earlier patch could first sound after its replacement on resume.
    if (sound && waiting.length) {
      const older = waitingKey(call)
      if (older >= 0) waiting.splice(older, 1)
    }
    play(call)
  }
  /** Preserve simultaneous unisons and independent layers. */
  function waitingKey(call: Call) {
    return waiting.findIndex(
      ({ voice, note, time }) => voice === call.voice && note === call.note && time < call.time - epsilon,
    )
  }
  function wait(call: Call) {
    const older = waitingKey(call)
    if (older < 0) waiting.push(call)
    else waiting[older] = call
  }
  function play(call: Call) {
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
          if (tails.has(voice) && over(voice)) release(voice)
        },
        { once: true },
      )
    }
  }
  // Notes that share voices need more than the end of their sources to be undone.
  const flexible = ({ channel, unit }: Voice) => !!channel && !!unit.recall
  function cancel(call: Call) {
    waiting = waiting.filter(other => other !== call)
    for (const source of call.sources.splice(0)) {
      call.voice.playing.delete(source)
      source.stop()
      source.disconnect()
    }
  }

  /** What a pulse tells each voice. Reading it again gives the same facts
   * until an edit changes something that the voice would play. */
  function read(pulse: Pulse, heard: Windows, early?: Set<Voice>, skip?: Set<Voice>) {
    const calls: Call[] = []
    if (!rack) return calls
    const { step, time, seconds, root, barSteps, notes = grid, from = time, to = Infinity } = pulse
    const late = from > time + epsilon
    // Compare modulators that follow audio on the same few samples.
    const atTick = pulsePatches(rack, heard, notes, pulse.triggerFrom, barSteps, modulation)
    const patches = atTick(step)
    for (const [id, voice] of live) {
      const s = rack[id]
      if (!s?.on || skip?.has(voice)) continue
      if (early) {
        if (!reversible(voice)) continue
        early.add(voice)
      }
      const { unit, envelope } = voice
      const spec = devices[id]!
      const patch = patches[id] ?? s.patch
      const add = (at: number, facts: unknown[], send: Call['send'], more?: Partial<Call>) =>
        calls.push({
          voice,
          time: at,
          facts: JSON.stringify([
            id,
            step,
            at,
            seconds,
            barSteps,
            notes?.length ?? pulse.loopSteps,
            pulse.swing,
            ...facts,
          ]),
          level: false,
          sources: [],
          send,
          ...more,
        })
      let hits: { hit: Attack; time: number; duration: number | undefined; age?: number }[] | undefined
      if (s.channel && notes && spec.midi) {
        const phase = step % notes.length
        hits = []
        // A swung jump can straddle two steps, and a chased key can be
        // older still. Only ordinary pulses are confined to this bucket.
        const row =
          pulse.attack || (spec.sustains && pulse.chase) ? undefined : notes.atStep?.(s.channel, phase)
        for (const hit of row ?? notes.channels.get(s.channel) ?? []) {
          const at = pulse.attack
            ? pulse.attack(hit.at)
            : Math.floor(hit.at) === phase
              ? time + (hit.at - phase) * seconds
              : undefined
          if (at !== undefined && at >= from - epsilon && at < to)
            hits.push({ hit, time: at, duration: hit.duration })
          else if (spec.sustains && pulse.chase) {
            const { time, held, resume } = pulse.chase
            const duration = held.get(hit)
            if (!duration || time < from - epsilon || time >= to) continue
            const stream = unit.stream && resume
            if (stream && stream.notes?.has(hit.note) === false) continue
            hits.push({ hit, time, duration, age: stream ? (hit.duration ?? duration) - duration : 0 })
          }
        }
      }
      // Part of this step has gone by. Only its remaining notes can start.
      if (late && !hits?.length) continue
      const start = Math.max(time, from)
      const level = rhythmLevel(s, step)
      add(
        time,
        ['level', level],
        () => envelope.gain.setTargetAtTime(level, start, Math.min(0.008, seconds / 8)),
        { level: true },
      )
      for (const { hit, time: at, duration, age } of hits ?? []) {
        const { note, velocity } = hit
        // Other devices do not hear a length, so a new one is no news to them.
        let held = spec.sustains ? duration : undefined
        if (held !== undefined && pulse.gate) held = pulse.gate(hit, at, held)
        const tick = notes && age === undefined ? step - (step % notes.length) + hit.at : step
        const played = atTick(tick)[id] ?? s.patch
        const elapsed = age !== undefined && duration ? (hit.duration ?? duration) - duration : 0
        const gesture = chaseGesture(hit.gesture, elapsed)
        const own = {
          patch: played,
          frame: {
            step,
            time: Math.max(at, from),
            seconds,
            root,
            barSteps,
            swing: pulse.swing,
            gesture,
            loopSteps: notes?.length ?? pulse.loopSteps,
          },
        }
        add(
          at,
          ['note', root, played, note, velocity, held, gesture, notes?.length],
          () => {
            // One that had to wait begins at once. Count it as begun, so that an
            // edit in the same instant leaves it alone.
            const time = spec.prepare
              ? Math.max(own.frame.time, ctx.currentTime - 2 * epsilon)
              : own.frame.time
            const frame: Frame & { age?: number } = { ...own.frame, time }
            if (age) frame.age = age
            unit.trigger?.(own.patch, frame, note, velocity, held)
            unit.noteOn?.(own.patch, note, velocity, frame, held)
            unit.latch?.(note, velocity, time)
          },
          spec.prepare && { note, sound: own },
        )
      }
      if (!hits || !(unit.trigger || unit.noteOn)) {
        const gesture = spec.trackGesture ? trackGesture(notes, ownerOf?.(id) ?? 0, step, seconds) : undefined
        const facts: unknown[] = unit.cancelPulses
          ? ['pulse', root, patch, barSteps]
          : withdrawable(spec)
            ? ['pulse', root, patch, hits?.at(-1)?.hit.note]
            : ['pulse']
        if (gesture) facts.push(gesture)
        add(time, facts, () =>
          unit.pulse(patch, {
            step,
            gesture,
            time: start,
            seconds,
            root,
            barSteps,
            swing: pulse.swing,
            loopSteps: notes?.length ?? pulse.loopSteps,
          }),
        )
      }
    }
    return calls
  }
  /** What a pulse tells the effects on the strips. The clock keeps it for the
   * first one that comes in later. */
  function beatOf(pulse: Pulse, heard: Windows) {
    const { step, time, seconds, root, barSteps, notes = grid, from = time, to = Infinity } = pulse
    const start = Math.max(time, from)
    if (!rack || !inserts || start >= to) return
    const late = start - time
    return {
      frame: {
        step,
        time: start,
        seconds,
        root,
        barSteps,
        swing: pulse.swing,
        loopSteps: notes?.length ?? pulse.loopSteps,
        ...(late > epsilon && { late }),
      },
      patches: routed(rack, step, heard, notes, pulse.triggerFrom, barSteps, modulation),
    }
  }
  function changes(now: number, pulses: readonly Pulse[], regular = pulses.length) {
    const coming = (call: Call) => call.time >= now - epsilon
    const voices = new Set(live.values())
    // A chord can contain the same pitch and velocity more than once.
    const pending = new Map<string, Call[]>()
    for (const { calls } of ahead) {
      for (const call of calls) {
        if (!coming(call) || !voices.has(call.voice)) continue
        const list = pending.get(call.facts) ?? []
        list.push(call)
        pending.set(call.facts, list)
      }
    }
    const added = new Set<Call>()
    const reserved = new Map<number, Set<Voice>>()
    const next = pulses.map((pulse, index) => {
      const { count = pulse.step } = pulse
      const heard = ahead.find(sent => sent.count === count)?.heard ?? snapshot()
      // Only the tail of a split refill is speculative. A level edit
      // still compares every reserved call, keeping identical sources.
      const early = index >= regular ? new Set<Voice>() : undefined
      if (early) reserved.set(count, early)
      const calls = read(pulse, heard, early)
        .filter(coming)
        .map(call => {
          const queued = pending.get(call.facts)?.pop()
          if (queued) return queued
          added.add(call)
          return call
        })
      return { count, heard, calls }
    })
    return { next, reserved, added, removed: [...pending.values()].flat() }
  }
  const snapshot = (): Windows => new Map([...windows].map(([id, window]) => [id, copyWindow(window)]))
  function unplug(voice: Voice) {
    if (!voice.connected || !voice.unit.input) return
    fromStrip('Falls').disconnect(voice.unit.input)
    voice.connected = false
  }
  function release(voice: Voice) {
    tails.delete(voice)
    unplug(voice)
    voice.envelope.disconnect()
    voice.output.disconnect()
    voice.balance?.disconnect()
    voice.guard?.disconnect()
    voice.unit.close()
  }
  function retire(voice: Voice) {
    live.delete(voice.id)
    const now = ctx.currentTime
    // A pattern can still have pending strikes within a pulse that has begun.
    voice.unit.recall?.(now)
    for (const { calls } of ahead)
      for (const call of calls) if (call.voice === voice && call.time >= now - epsilon) cancel(call)
    waiting = waiting.filter(call => call.voice !== voice)
    if (silent(voice)) {
      // This only knows of struck notes. A drone, or a pattern that a device plays by
      // itself, still sounds and would click if it stopped between two samples.
      unplug(voice)
      voice.output.gain.cancelScheduledValues(now)
      voice.output.gain.setTargetAtTime(0, now, fade)
      voice.faded = now + 8 * fade
      tails.add(voice)
      return
    }
    // Removing a layer retires its output after the last struck note.
    voice.envelope.gain.cancelScheduledValues(now)
    if (voice.unit.releaseKeys) {
      // A release belongs to the original strip. It no longer records from it.
      unplug(voice)
      voice.tail = voice.unit.releaseKeys(now)
    }
    tails.add(voice)
  }
  /** Grain times can fall between or beyond the pulses in this tick.
   * Ask for modulation there, only for a receiver that has a route. */
  function followStream(
    voice: Voice,
    slot: Slot,
    active: Rack,
    modulated: boolean,
    tick: number,
    tempo: number,
    positionAt?: PositionAt,
    barSteps?: number,
  ) {
    const owner = song ?? live
    if (!voice.channel || !modulated) return voice.unit.stream?.(owner, slot.patch)
    const now = ctx.currentTime
    const patchAt = (time: number) => {
      const at = positionAt?.(time)
      const position = at?.position ?? tick + ((time - now) * tempo) / 15
      return (
        routed(active, position, windows, at?.notes ?? grid, at?.triggerFrom, barSteps, modulation)[
          voice.id
        ] ?? slot.patch
      )
    }
    voice.unit.stream?.(owner, slot.patch, patchAt)
  }
  function update(
    next: Rack | null | undefined,
    tick: number,
    root: number,
    tempo: number,
    notes?: NoteGrid,
    triggerFrom?: number,
    positionAt?: PositionAt,
    barSteps?: number,
  ) {
    for (const voice of tails) {
      voice.tail?.()
      if (over(voice)) release(voice)
    }
    grid = notes
    if (!next && !rack) return
    rack = next ?? null
    for (const [id, voice] of live) if (!rack?.[id]?.on) retire(voice)
    listen(rack, tick)
    if (!rack) {
      ahead = []
      reservations.clear()
      inserts?.stop()
      return
    }
    const patches = routed(rack, tick, windows, grid, triggerFrom, barSteps, modulation)
    inserts?.update(patches, root, tempo)
    for (const id of ids) {
      const spec = devices[id]!
      const slot = rack[id]
      if (!slot?.on || spec.kind === 'effect' || !spec.create) continue
      const channel = outputChannel(id, slot, ownerOf?.(id))
      const track = channel ? trackOutput?.(channel) : undefined
      const target = track?.node ?? strips.Synth
      let voice = live.get(id)
      // Notes that ring belong to the strip they were played on. A drone of the
      // pattern would never hear its last pulse. Another input starts the device over.
      const follows = !!(spec.midi && slot.channel && grid)
      const input = follows ? slot.channel! : 0
      if (voice && voice.channel !== input) {
        retire(voice)
        voice = undefined
      }
      // Note velocity already includes the receiving channel's CC7 and CC11.
      // Latching a key sets the pitch of an autonomous pattern. Its own
      // strokes have no incoming velocity, so apply the channel gain here.
      const scale = track && (!slot.channel || spec.id === 'tinharp') ? track.gain : 1
      const level = (slot.level / 100) * scale
      if (!voice) {
        const output = ctx.createGain()
        // One that comes in while the song plays fades in. Before that nothing can
        // click, and an export has no time ahead of its first attack for a fade.
        output.gain.value = !ctx.currentTime || ctx.currentTime < start ? level : 0
        const envelope = ctx.createGain()
        envelope.connect(output)
        const unit = spec.create(follows || withdrawable(spec) ? noteContext : ctx, envelope)
        // The scheduler checks the capture path before attaching a tap.
        const connected = !!unit.input && (spec.capture?.(slot.patch) ?? true)
        if (connected && unit.input) fromStrip('Falls').connect(unit.input)
        output.connect(target)
        voice = {
          id,
          connected,
          envelope,
          output,
          target,
          unit,
          playing: new Set(),
          channel: input,
        }
        live.set(id, voice)
      } else if (voice.target !== target) {
        const end = voice.guard ?? voice.output
        end.disconnect(voice.target)
        end.connect(target)
        voice.target = target
      }
      if (spec.capture && voice.unit.input) {
        const armed = spec.capture(slot.patch)
        if (armed !== voice.connected) {
          if (armed) fromStrip('Falls').connect(voice.unit.input)
          else fromStrip('Falls').disconnect(voice.unit.input)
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
        // Both sides of a device can meet in one speaker, each at its own ceiling.
        voice.guard = panGuard(ctx)
        voice.output.disconnect(target)
        voice.output.connect(voice.guard).connect(target)
      }
      if (voice.balance && voice.pan !== pan) {
        voice.balance.pan.setTargetAtTime(pan, ctx.currentTime, 0.012)
        voice.pan = pan
      }
      // A target keeps running between pulses. Compare the last request,
      // not the instantaneous AudioParam value halfway through its ramp.
      // A new voice must still fade in, even when created during playback.
      if (voice.level !== level) {
        voice.output.gain.setTargetAtTime(level, ctx.currentTime, 0.012)
        voice.level = level
      }
      if (voice.unit.stream) followStream(voice, slot, rack, !!patches[id], tick, tempo, positionAt, barSteps)
      voice.unit.update(patches[id] ?? slot.patch, root, tempo, slot.patch)
    }
  }
  return {
    update,
    heldKeys(id: Id) {
      return live.get(id)?.unit.heldKeys?.() ?? new Set<number>()
    },
    loading() {
      const pending: Promise<void>[] = []
      for (const { unit } of live.values()) {
        // Every reading can put a question to the processor.
        const { ready } = unit
        if (ready) pending.push(ready)
      }
      if (pending.length) return Promise.all(pending).then(() => {})
    },
    /** A removed track has no output for its tails. Its number may be reused. */
    drop(node: AudioNode) {
      for (const voice of live.values()) if (voice.target === node) retire(voice)
      for (const voice of tails) if (voice.target === node) release(voice)
    },
    feeds(node: AudioNode) {
      for (const voice of live.values()) if (voice.target === node) return true
      for (const voice of tails) if (voice.target === node) return true
      return false
    },
    pulse(step: number, time: number, seconds: number, root: number, rest?: PulseOptions, reserve = false) {
      if (!rack || (!live.size && !inserts)) return
      const count = rest?.count ?? step
      const skip = reservations.get(count)
      // A second advance over the same step must keep the first set of
      // identities for the regular pulse, even if it adds no new voices.
      const early = reserve ? new Set<Voice>(skip) : undefined
      // A split pulse owns one sensor snapshot. A later unrelated edit
      // must see the very same modulation in both halves of this pulse.
      const saved = skip && ahead.find(entry => entry.count === count)
      const heard = saved?.heard ?? snapshot()
      const pulse = { step, time, seconds, root, ...rest }
      const beat = !early && beatOf(pulse, heard)
      if (beat) inserts?.pulse(beat.frame, beat.patches, ctx.currentTime)
      if (!live.size) return
      const calls = read(pulse, heard, early, skip)
      for (const call of calls) send(call)
      if (early) reservations.set(count, early)
      else {
        // A stalled tab can skip entire steps. Expire their identities
        // too, keeping this table bounded by the outstanding horizon.
        for (const key of reservations.keys()) if (key <= count) reservations.delete(key)
        const since = ctx.currentTime - epsilon
        ahead = ahead.filter(({ calls }) => calls.some(call => call.time >= since))
      }
      if (!early || calls.length) ahead.push({ count, heard, calls })
    },
    // Preserve the full rack and insert reserve before a known blocking
    // render when every active input supports cancellation. Streams only
    // extend their own MIDI queue, never the shared insert clock.
    allReversible() {
      for (const voice of live.values()) {
        if (devices[voice.id]!.streams || !reversible(voice)) return false
      }
      return live.size > 0
    },
    canReserve() {
      for (const voice of live.values()) if (reversible(voice)) return true
      return false
    },
    /** Whether the rack, as it is now, would send exactly what is still on
     * its way. A new strip level is no reason to take back an attack. */
    settled(now: number, pulses: readonly Pulse[]) {
      const { added, removed } = changes(now, pulses)
      return !added.size && !removed.length
    },
    refill(now: number, pulses: readonly Pulse[], regular = pulses.length) {
      const { next, reserved, added, removed } = changes(now, pulses, regular)
      // The step that sounds now has gone out already.
      const beats = next
        .slice(0, regular)
        .map(({ heard }, i) => (pulses[i]!.time >= now - epsilon ? beatOf(pulses[i]!, heard) : undefined))
      inserts?.refill(
        now,
        beats.filter(beat => beat !== undefined),
      )
      // Preserve subdivisions of the sounding step. From the first changed
      // pulse onward, replay even unchanged steps that share its automation.
      const replay = new Map<Voice, number>()
      for (const { voice, time, level } of [...removed, ...added])
        if (!level && voice.unit.cancelPulses)
          replay.set(voice, Math.min(time, replay.get(voice) ?? Infinity))
      for (const [voice, at] of replay) voice.unit.cancelPulses?.(Math.max(now, at))
      const levels = new Set<Voice>()
      // A device that recalls its notes hears all those to come again, in order.
      const recalled = new Set<Voice>()
      for (const call of [...removed, ...added])
        if (!call.level && flexible(call.voice)) recalled.add(call.voice)
      for (const voice of recalled) voice.unit.recall!(now)
      const again = ({ level, voice, time }: Call) =>
        level ? levels.has(voice) : recalled.has(voice) || time >= (replay.get(voice) ?? Infinity)
      for (const call of removed) {
        if (call.level) levels.add(call.voice)
        cancel(call)
      }
      for (const voice of levels) voice.envelope.gain.cancelScheduledValues(now)
      const sent = next.flatMap(({ calls }) => calls).filter(call => added.has(call) || again(call))
      for (const call of sent) cancel(call)
      for (const call of sent) send(call)
      ahead = next
      reservations.clear()
      for (const [count, voices] of reserved) reservations.set(count, voices)
    },
    /** Begin a tick with a limit on slow work. A host that never calls this has
     * every note on time and pays for it. */
    limit(next: Allowance) {
      allowance = next
    },
    /** Rendering can hold up the page until a pulse has passed. Its notes on the
     * devices that render then wait like others, so a chord comes late, not never. */
    recover(pulse: Pulse, now: number, since: number) {
      // A prepared key never qualifies for speculation. Still skip the
      // voices already heard here, even if a device gains new capabilities.
      const skip = reservations.get(pulse.count ?? pulse.step)
      for (const call of read(pulse, windows, undefined, skip))
        if (call.sound && call.time > since && call.time < now - epsilon) wait(call)
    },
    /** Send the notes that waited for their turn, if it is theirs now. */
    resume() {
      const queue = waiting
      waiting = []
      for (const call of queue) send(call)
    },
    /** Spend what is left of the tick on the notes of the coming pulses. */
    prepare(next: number, pulse: (step: number) => Pulse, edited = false) {
      if (!rack || !allowance || waiting.length) return
      ready = edited ? next : Math.max(ready, next)
      while (
        ready < next + horizon &&
        prepareNotes(ctx, rack, windows, pulse(ready), allowance, undefined, modulation)
      )
        ready++
    },
    stop() {
      inserts?.stop()
      for (const voice of live.values()) release(voice)
      live.clear()
      for (const voice of tails) release(voice)
      listen(null)
      ahead = []
      reservations.clear()
      waiting = []
      grid = undefined
      rack = null
    },
  }
}
