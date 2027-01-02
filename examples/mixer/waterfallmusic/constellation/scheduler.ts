import { MusicBuffering } from '@waterfallmusic/sdk/buffering'
import { prepareTake } from '@waterfallmusic/sdk/constellation/glaciermill'
import { devices, outputChannel, type Rack, type Slot } from '@waterfallmusic/sdk/constellation/bank'
import {
  createRack,
  horizon,
  prepareNotes,
  type Allowance,
  type Pulse,
} from '@waterfallmusic/sdk/constellation/host'
import type { Attack, Controller, NoteGrid } from '@waterfallmusic/sdk/constellation/types'
import { channelNumbers } from '@waterfallmusic/sdk/devices/types'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { playbackBatch } from '@waterfallsim/studio/scene/audio-playback'
import { standardA } from '@waterfallsim/studio/scene/concert-pitch'
import type { Bus } from '@waterfallsim/studio/scene/mixer'
import {
  type LoopClock,
  type PerformanceClock,
  recallAfter,
  songTime,
  soundingLap,
} from '@waterfallmusic/sdk/loop-clock'

type Source = NonNullable<Slot['source']>
type Reader = { node: GainNode; close(): void }
type Mixer = {
  /** The render resolves modulation without publishing it to song.live. */
  offlineRoot?: number
  input(bus: Bus): GainNode | undefined
  tap?(bus: Bus, stage: 'post' | 'mixer'): Reader | undefined
}
type Score = MusicProject['sequence']
// Match the MIDI queue at a shared edge. A nanosecond is well below one sample.
const epsilon = 1e-9

type Packets = ReturnType<Score['midiSchedule']>['events']
type Rows = WeakMap<Packets, ReturnType<typeof decodeChannel>>

/** The wire already applied PX timing, channel routing, solo and MIDI FX.
 * Each destination owns its controllers and voice IDs, including unisons. */
function decodeChannel(score: Score, events: Packets) {
  const attacks: Attack[] = []
  const steps = new Map<number, Attack[]>()
  const movements: Controller[] = []
  const down = new Map<number, { hit: Attack; start: number }>()
  let volume = 100,
    expression = 127
  let pan: number | undefined
  let swell: number | undefined
  let controls: Record<number, number> | undefined
  let first: number | undefined
  let firstMove: number | undefined
  for (const {
    bytes: [status, key, value],
    seconds,
    automation,
    gesture,
    voice,
    age = 0,
  } of events) {
    if (value === undefined) continue
    if (status >> 4 === 11) {
      if (automation && key !== 7 && key !== 10 && key !== 11) {
        controls ??= {}
        controls[key] = value
        if (key === 1 || key === 6 || (key >= 16 && key <= 24)) {
          firstMove ??= seconds
          const at = (score.barNumber(seconds) - 1) * score.length + score.generatorPosition(seconds)
          movements.push({ at, cc: key, value })
        }
        if (key === 1 || key === 14 || key === 15) {
          for (const held of down.values()) {
            held.hit.gesture ??= {}
            held.hit.gesture.controls ??= []
            held.hit.gesture.controls.push({ at: seconds - held.start, cc: key, value })
          }
        }
      }
      if (key === 11) {
        if (automation) swell = value
        else expression = value
      }
      if (key === 7 && !automation) volume = value
      if (key === 10 && !automation) pan = (value - 64) / (value < 64 ? 64 : 63)
    } else if (status >> 4 === 9 && value) {
      const velocity = Math.round((value * volume * (swell ?? expression)) / 127 ** 2)
      if (!velocity) continue
      // A key from before the first bar has a place below zero, so no step strikes it.
      const early = Math.ceil((age * score.tempo) / (score.length * 15))
      const began = seconds - age + (early * score.length * 15) / score.tempo
      const at = (score.barNumber(began) - 1 - early) * score.length + score.generatorPosition(began)
      first ??= seconds
      const hit: Attack = { at, note: key, velocity, struck: value * (swell ?? 127) }
      const cc = controls
      if (gesture || cc)
        hit.gesture = {
          ...gesture,
          ...(gesture?.curves && { curves: structuredClone(gesture.curves) }),
          ...(cc && { cc: { ...cc } }),
        }
      attacks.push(hit)
      if (at >= 0) {
        const step = Math.floor(at)
        const hits = steps.get(step) ?? []
        hits.push(hit)
        steps.set(step, hits)
      }
      if (voice !== undefined) down.set(voice, { hit, start: seconds - age })
    } else if (status >> 4 === 8 && voice !== undefined) {
      const held = down.get(voice)
      if (held) {
        held.hit.duration = seconds - held.start
        if (held.hit.gesture?.curves) held.hit.gesture.seconds = held.hit.duration
      }
      down.delete(voice)
    }
  }
  return { attacks, steps, movements, pan, first, firstMove }
}

function gridFor(score: Score, stepTime: (step: number) => number, rows: Rows): NoteGrid {
  const schedule = score.midiSchedule()
  const channels = new Map<number, Attack[]>()
  const steps = new Map<number, Map<number, Attack[]>>()
  const pan = new Map<number, number>()
  const movements = new Map<number, Controller[]>()
  const active = []
  for (const channel of channelNumbers) {
    const packets = schedule.channel(channel)
    if (!packets.length) continue
    let row = rows.get(packets)
    if (!row) {
      row = decodeChannel(score, packets)
      rows.set(packets, row)
    }
    if (row.pan !== undefined) pan.set(channel, row.pan)
    if (row.steps.size) steps.set(channel, row.steps)
    if (row.attacks.length || row.movements.length) active.push({ channel, row })
  }
  // Match the wire's first appearance order even if a later channel
  // enters first. Equal times are ordered by destination channel.
  const hits = active.filter(r => r.row.first !== undefined)
  const moves = active.filter(r => r.row.firstMove !== undefined)
  for (const { channel, row } of hits.sort((a, b) => a.row.first! - b.row.first!))
    channels.set(channel, row.attacks)
  for (const { channel, row } of moves.sort((a, b) => a.row.firstMove! - b.row.firstMove!))
    movements.set(channel, row.movements)
  return {
    length: score.length * score.bars,
    barSteps: score.length,
    stepTime,
    channels,
    atStep(channel, step) {
      // An SDK host can spread this grid and supply different rows.
      if (this.channels !== channels)
        return this.channels.get(channel)?.filter(hit => Math.floor(hit.at) === step) ?? []
      return steps.get(channel)?.get(step) ?? []
    },
    pan,
    controls: movements,
  }
}

/** The keys already down at a seek or a jump. Both edges are in seconds
 * of their own score lap. An attack on the edge plays normally. */
function heldKeys(score: Score, after: NoteGrid, from: number, before?: NoteGrid, to = 0, returning = false) {
  const held = new Map<Attack, number>()
  const ties = new Map<Attack, { hit: Attack; remaining: number }>()
  for (const [channel, row] of after.channels) {
    const previous = before?.channels.get(channel)
    for (const hit of row) {
      const onset = after.stepTime?.(hit.at) ?? score.stepTime(hit.at)
      const age = from - onset
      if (age <= epsilon) break
      if (!hit.duration || hit.duration <= age + epsilon) continue
      const remaining = hit.duration - age
      if (returning) {
        // A pad already sounding through the turn stays down. Other
        // notes wait for their own step, even if their tails reach this
        // one. Never carry this tie into the next forward opening.
        if (before === after && hit.duration >= to - onset - epsilon) ties.set(hit, { hit, remaining })
        continue
      }
      // MIDI keeps a key down if both sides name the same strike, within
      // one microsecond. Pair unisons one by one, even across equal bars.
      const key = previous?.find(other => {
        if (other.note !== hit.note || ties.has(other) || !other.duration) return false
        const elapsed = to - (before?.stepTime?.(other.at) ?? score.stepTime(other.at))
        return elapsed > epsilon && other.duration >= elapsed - epsilon && Math.abs(elapsed - age) <= 1e-6
      })
      if (key) ties.set(key, { hit, remaining })
      else held.set(hit, remaining)
    }
  }
  return { before, to, after, from, returning, held, ties }
}

/** `heard` names the run of the score that sounds now. A queued recall starts
 * with the next one. */
export function readScore(
  score: Score,
  seconds: number,
  heard: number,
  stepTime = (at: number) => score.stepTime(at),
) {
  return readGrids(score, seconds, heard, stepTime, new WeakMap())
}

function readGrids(
  score: Score,
  seconds: number,
  heard: number,
  stepTime: (at: number) => number,
  rows: Rows,
) {
  const read = () => score.laps(() => gridFor(score, stepTime, rows))
  const current = score.currentLap(seconds, read)
  const upcoming = score.nextLap(read)
  const at = (index: number, id: number) => {
    const grids = id > heard && upcoming ? upcoming : current
    return grids[Math.min(index, grids.length - 1)]!
  }
  // The few laps that follow one with other notes. All others share their grid.
  const mixed = new Map<string, NoteGrid>()
  let lastJump: ReturnType<typeof heldKeys> | undefined
  const length = score.length * score.bars
  const tick = 15 / score.tempo
  return {
    version: score.scheduleVersion,
    /** The same pair of bars usually comes up at every jump. A queued recall
     * can change either side, so compare the grids as well as the places. */
    jump(loop: LoopClock, count: number) {
      const left = loop.read(count - 1, length)
      const right = loop.read(count, length)
      const before = at(left.lap, left.id)
      const after = at(right.lap, right.id)
      const to = ((left.step % length) + 1) * tick
      const from = (right.step % length) * tick
      const returning = !!loop.bounce && !!loop.stretch(loop.passAt(count)).returning
      if (
        !lastJump ||
        lastJump.before !== before ||
        lastJump.after !== after ||
        lastJump.to !== to ||
        lastJump.from !== from ||
        lastJump.returning !== returning
      )
        lastJump = heldKeys(score, after, from, before, to, returning)
      return lastJump
    },
    lap(index: number, id = index): NoteGrid {
      const grid = at(index, id)
      const before = index ? at(index - 1, id - 1) : grid
      if (before === grid) return grid
      const key = index + '/' + id
      const joined = mixed.get(key) ?? { ...grid, before: before.channels }
      mixed.set(key, joined)
      return joined
    },
  }
}

/** When each pulse of a performance falls and which step of the song it plays.
 * The pulses count on from the start of the performance. After a jump of the
 * loop they read the song from the new place on. */
function clockOf(
  song: MusicProject,
  timing: PerformanceClock,
  triggered = true,
  audioRoot = song.readLive('audioRoot'),
  percent = song.settings.audioSwing,
) {
  const { origin, loop } = timing
  const score = song.sequence
  const tempo = score.tempo
  const tick = 15 / tempo
  const swing = percent / 100
  const root = audioRoot * (song.receiver.tuning / standardA)
  const barSteps = score.length
  const length = barSteps * score.bars
  // The outgoing grid outlives an edit of the song's clock. Match
  // Px24XXL.generatorOnset, including an odd bar's straight last step.
  const stepTime = (step: number) => {
    const bar = Math.floor(step / barSteps) * barSteps
    const local = step - bar
    const phase = local % 2
    const delay = barSteps % 2 && local >= barSteps - 1 ? 0 : (Math.min(phase, 2 - phase) * percent) / 100
    return ((bar + (local + delay)) * 15) / tempo
  }
  // The range is straight. The notes a modulator sees are on the swung grid.
  // Auto may change the lap count while this clock still serves the old grid.
  // Count whole steps up to the current bar, then its swung fraction.
  // An edit can already have given the score another tempo. The same place in
  // the song then only takes another time.
  const positionAt = (seconds: number) => {
    const now = seconds * (tempo / score.tempo)
    return Math.round(((now - score.barTime(now)) * score.tempo) / 15) + score.generatorPosition(now, percent)
  }
  const read = (count: number) => {
    if (loop) return loop.read(count, length)
    const lap = Math.floor(count / length)
    return { step: count, lap, id: lap }
  }
  const swung = (count: number) => origin + (count + ((read(count).step % barSteps) % 2) * swing) * tick
  const jump = (count: number) => swing && loop?.jumps && read(count - 1).step + 1 !== read(count).step
  // A delayed note can land between the straight jump and the first swung pulse.
  const due = (count: number) => (jump(count) ? origin + count * tick : swung(count))
  return {
    root,
    due,
    stepTime,
    // The next swung edge is at most one step past the straight edge.
    // Keep this calculation on the outgoing tempo even across a clock edit.
    earliest: (now: number) => Math.floor((now - origin) / tick) - 1,
    pulse(count: number, notes: ReturnType<typeof readScore> | undefined, sustains = false): Pulse {
      const { step, lap, id } = read(count)
      const time = swung(count)
      const pulse: Pulse = {
        step,
        count,
        time,
        seconds: swung(count + 1) - time,
        barSteps,
        loopSteps: length,
        swing,
        root,
        notes: notes?.lap(lap, id),
      }
      if (!loop?.jumps) return pulse
      const run = loop.stretch(loop.passAt(count))
      if (triggered && run.since) pulse.triggerFrom = positionAt(run.since * tick)
      const phase = step % length
      if (notes && sustains) {
        const cut = run.shift + run.to
        // A tie can lead into another tie in a short range. Each jump adds
        // at least one sixteenth to the age of the held key.
        pulse.gate = (hit, at, duration) => {
          if (at + duration < origin + cut * tick - epsilon) return duration
          let end = cut
          for (;;) {
            const tie = notes.jump(loop, end).ties.get(hit)
            const until = origin + end * tick - at
            if (!tie) return until
            const next = loop.stretch(loop.passAt(end))
            if (tie.remaining < (next.to - next.from) * tick - epsilon) return until + tie.remaining
            hit = tie.hit
            end = next.shift + next.to
          }
        }
        if (read(count - 1).step + 1 !== step)
          pulse.chase = { time: origin + count * tick, held: notes.jump(loop, count).held }
      }
      if (jump(count) || jump(count + 1)) {
        // Cut the original score at the jump. Stretching it to the next pulse
        // can pull an attack from beyond the loop into its last step.
        const from = due(count),
          to = due(count + 1)
        const base = origin + (count - phase) * tick
        pulse.from = from
        pulse.attack = at => {
          if (at < phase - 1 || at >= phase + 1) return
          const hit = base + stepTime(at)
          if (hit >= from - epsilon && hit < to - epsilon) return hit
        }
      }
      return pulse
    },
    /** The step of the song at this time, with its fraction, and its pulse. */
    at(now: number) {
      const place = Math.max(0, songTime(timing, score, now))
      const position = positionAt(place)
      if (!loop || loop.straight) return { position, beat: Math.floor(position) }
      if (!loop.jumps) return { position, beat: Math.floor(position) + loop.lapsFrom }
      const { since, shift } = loop.stretch(loop.passAt((now - origin) / tick))
      // At a jump the incoming pulse owns the gap before its swung beat.
      // At a seek the preceding pulse still has its own delayed attacks.
      const first = Math.floor(since) + shift
      const beat = Math.floor(position) + shift
      return {
        position,
        beat: beat < first && jump(first) ? first : beat,
        triggerFrom: triggered && since ? positionAt(since * tick) : 0,
      }
    },
  }
}

// A clock restart closes the old rack before opening the new one. Only
// pick up keys that were still down. Power or a new channel can have let
// go of a key even while its gate in the score is still open.
const heldOnRestart = new WeakMap<MusicProject, Set<number>>()

/** One piece of slow work may always start. Another one may until `ms` are over. */
function allow(ms: number): Allowance {
  const until = performance.now() + ms
  let used = false
  return {
    take() {
      if (used && performance.now() >= until) return false
      used = true
      return true
    },
  }
}
// Edits can come faster than ticks. They leave slow work to the next one.
const later: Allowance = { take: () => false }

/** Recheck only the selected recording after an asynchronous start. A
 * previous read may have finished for a take the listener just replaced. */
export function prepareRackTake(song: MusicProject) {
  const slot = song.constellation?.glaciermill
  if (slot?.on && (!slot.channel || song.sequence.channelAudible(slot.channel)))
    return prepareTake(song.scene, slot.patch)
}

/** Some devices render each note, and a chord can take longer than the lookahead.
 * Render what the song plays first before its clock starts, in short turns and
 * for about a second at most. Nothing is returned when nothing has to wait. */
export function prepareRack(
  song: MusicProject,
  ctx: BaseAudioContext,
  // The seconds that the song has run, as on its clock.
  offset: number,
  going: () => boolean,
  loop?: LoopClock,
) {
  const score = song.sequence
  const rack: Rack = {}
  for (const [id, slot] of Object.entries(song.constellation ?? {}))
    if (slot?.on && (!slot.channel || score.channelAudible(slot.channel))) rack[id] = slot
  const take = rack.glaciermill && prepareTake(song.scene, rack.glaciermill.patch)
  if (!Object.entries(rack).some(([id, slot]) => slot?.channel && devices[id]!.prepare)) return take
  const timing = { origin: 0, loop }
  const { at, pulse } = clockOf(song, timing)
  const heard = soundingLap(timing, score, offset).id
  const notes = readScore(score, songTime(timing, score, offset), recallAfter(timing, score, offset, heard))
  let next = at(offset).beat
  const end = next + horizon
  /** Whether everything is ready. */
  const work = () => {
    const allowance = allow(12)
    for (; next < end; next++)
      if (
        !prepareNotes(ctx, rack, new Map(), pulse(next, notes), allowance, undefined, (r, t) =>
          score.rackModulation(r, t),
        )
      )
        return false
    return true
  }
  const until = performance.now() + 1000
  if (work()) return take
  return (async () => {
    do await new Promise(resolve => setTimeout(resolve))
    while (going() && performance.now() < until && !work())
    await take
  })()
}

/** The transport drives this object from its existing audio tick or offline
 * suspension boundaries. It owns neither a timer nor a second transport. */
export function startRack(
  song: MusicProject,
  mix: Mixer,
  ctx: BaseAudioContext,
  start: number,
  origin: number,
  stop: number,
  // How long an effect may ring. A render for a loop keeps it past `stop`.
  ring = stop,
  loop?: LoopClock,
  lookahead?: number,
  buffering = new MusicBuffering(),
  // Rebuilding a playing rack after an edit must not re-attack held keys.
  chaseLateStart = false,
) {
  const score = song.sequence
  const tempo = score.tempo
  const held = song.constellation?.glaciermill?.channel ? heldOnRestart.get(song) : undefined
  if (held) heldOnRestart.delete(song)
  const timing = { origin, loop }
  const readers = new Map<string, Reader>()
  // One host shares modulation and sensing across all its output groups.
  type Output = { port: GainNode; gate: GainNode; audible: boolean; target?: GainNode }
  const outputs = new Map<number, Output>()
  const ownerOf = (id: string) => song.placements.channel(id)
  let previous: Rack | undefined
  let copies = song.copies
  let lastRoot: number | undefined
  let placements = song.placements.placed
  let next = 0
  let sent = 0
  let shortUntil = 0
  let early = 0
  let reserved = 0
  // The rack can already be playing the new score from a future audio
  // time. A second edit must never rebook the old side of that boundary.
  let committed = 0
  let committedSwing = song.settings.audioSwing
  let reserve: ((until: number | 'edit' | 'render', wake?: number) => void) | undefined
  // Per player. A gain or pan move replaces just that channel's frozen
  // packet array. The previous player can still hold every original row.
  let rows: Rows = new WeakMap()
  let rowVersion = score.noteVersion
  let rowSwing = song.settings.audioSwing
  let notes: ReturnType<typeof readScore> | undefined
  let loopVersion = 0
  let pendingVersion: number | undefined
  let closed = false
  let mute = Infinity
  /** Until the opening pulses of an export have arrived. */
  let opening: Promise<void> | undefined
  let opened = false

  function input(id: Bus) {
    const node = mix.input(id)
    if (!node) throw Error('No input on ' + id)
    return node
  }
  function retireReaders(keep?: ReadonlySet<string>) {
    for (const [key, reader] of readers) {
      if (keep?.has(key)) continue
      reader.close()
      readers.delete(key)
    }
  }
  function fromStrip(id: Source, beforeDry = false) {
    const stage = beforeDry ? 'post' : 'mixer'
    const key = id + '/' + stage
    let reader = readers.get(key)
    if (!reader) {
      reader = mix.tap?.(id, stage)
      if (!reader) {
        const source = input(id)
        const node = ctx.createGain()
        source.connect(node)
        reader = { node, close: () => source.disconnect(node) }
      }
      readers.set(key, reader)
    }
    return reader.node
  }
  // Gate only this rack's contributions. Neither the mixer's input gain nor
  // another player's send is ever muted, rescheduled or disconnected here.
  function windowGain(node: GainNode) {
    const now = ctx.currentTime
    const begin = Math.max(start, now)
    const end = Math.min(mute, ring)
    node.gain.cancelScheduledValues(now)
    node.gain.setValueAtTime(0, now)
    if (begin >= end) return
    node.gain.setValueAtTime(1, begin)
    if (Number.isFinite(end)) node.gain.setValueAtTime(0, end)
  }
  const audible = (channel: number) => !channel || score.channelAudible(channel)
  function group(channel: number) {
    let output = outputs.get(channel)
    if (!output) {
      const gate = ctx.createGain()
      windowGain(gate)
      // An instrument may hold a note forever. Let go of it when the song ends.
      if (ring > stop) gate.gain.setTargetAtTime(0, stop, 0.5)
      // Mute the track as a whole, including tails of removed receivers.
      // The transport window on the next gain must still end sample-exactly.
      const port = channel ? ctx.createGain() : gate
      output = { port, gate, audible: audible(channel) }
      if (port !== gate) {
        port.gain.value = Number(output.audible)
        port.connect(gate)
      }
      outputs.set(channel, output)
    }
    return output.port
  }
  const destination = (channel: number) => (channel ? song.destination(channel) : 'Synth')
  const host = createRack(
    ctx,
    {
      get Synth() {
        return group(0)
      },
      get Falls() {
        return fromStrip('Falls')
      },
      get Wf33() {
        return fromStrip('Wf33')
      },
      get Drums() {
        return fromStrip('Drums')
      },
      get Field() {
        return fromStrip('Field')
      },
      get Drone() {
        return fromStrip('Drone')
      },
      get Bells() {
        return fromStrip('Bells')
      },
    },
    fromStrip,
    channel => {
      const { volume, expression, pan } = score.channel(channel)
      return {
        node: group(channel),
        gain: (volume * expression) / 127 ** 2,
        pan: (pan - 64) / (pan < 64 ? 64 : 63),
      }
    },
    ownerOf,
    song.inserts.clock(ctx),
    song.scene,
    start,
    (rack, tick) => score.rackModulation(rack, tick),
  )

  function route() {
    for (const [channel, output] of outputs) {
      const { port, gate, target } = output
      if (!host.feeds(port)) {
        if (port !== gate) port.disconnect()
        gate.disconnect()
        outputs.delete(channel)
        continue
      }
      const on = audible(channel)
      if (on !== output.audible) {
        port.gain.setTargetAtTime(Number(on), ctx.currentTime, 0.004)
        output.audible = on
      }
      const bus = destination(channel)
      const node = bus && input(bus)
      if (target === node) continue
      if (target) gate.disconnect(target)
      if (node) {
        gate.connect(node)
        output.target = node
      } else delete output.target
    }
  }

  const removed = (event: Event) => {
    const output = outputs.get((event as CustomEvent<number>).detail)
    if (output) host.drop(output.port)
  }
  song.addEventListener('midi-track-removed', removed)
  function close() {
    if (closed) return
    closed = true
    song.removeEventListener('midi-track-removed', removed)
    if (tempo !== score.tempo && song.constellation?.glaciermill?.channel)
      heldOnRestart.set(song, host.heldKeys('glaciermill'))
    host.stop()
    for (const { port, gate } of outputs.values()) {
      if (port !== gate) port.disconnect()
      gate.disconnect()
    }
    outputs.clear()
    retireReaders()
    reserve = undefined
    notes = undefined
  }

  /** Revisit the outstanding pulses on edits, including delayed attacks
   * within the current step. Keep the calls that still match. */
  function pump(now: number, edited = false, mode?: 'handover' | { recallAt: number }, heardAt = now) {
    const handover = mode === 'handover'
    const pending = typeof mode === 'object' ? mode : undefined
    if (closed) return
    now = Math.max(now, committed)
    if (now >= ring) return close()
    const rack: Rack = song.constellation ?? {}
    const slots = Object.entries(rack)
    // The last original can be removed while its copy still needs the beat,
    // including in an offline graph where there is no live monitor.
    const copiedEffect = Object.values(song.copies ?? {}).some(copy => 'module' in copy && copy.on)
    if (!slots.length && !copiedEffect && !outputs.size && !previous) return
    // An export has no clock to keep and renders every note where it falls.
    // A deferred score edit replaces a regular transport tick. It gets
    // the same bounded work budget even during a continuous gesture.
    if (!('startRendering' in ctx)) host.limit(edited && !handover ? later : allow(12))
    const moved = loopVersion !== (loop?.version ?? 0)
    // A loop move also books a future player. A route change before it
    // starts must leave the same outgoing attacks as the strip gates.
    const recoverBefore = handover && !moved && sent < now ? Math.min(ctx.currentTime, now) : now
    if (handover || moved) {
      committed = now
      if (recoverBefore < now) reserve?.(now, recoverBefore)
    }
    loopVersion = loop?.version ?? 0
    edited ||=
      moved ||
      rack !== previous ||
      // The further copies of an effect are not in the rack.
      copies !== song.copies ||
      placements !== song.placements.placed
    // A worker can still be preparing a new grid across several stalls.
    // Continue protecting the unchanged, audible one during ordinary ticks.
    const holding = !edited && pending?.recallAt === Infinity
    // A worker may need many ticks. Diff the outgoing queue just once per
    // revision while continuing to fill it with the committed notes.
    const changed = notes !== undefined && notes.version !== score.scheduleVersion
    const waiting = changed && pending?.recallAt === Infinity
    edited ||= changed && (!waiting || pendingVersion !== score.scheduleVersion)
    pendingVersion = waiting ? score.scheduleVersion : undefined
    previous = rack
    copies = song.copies
    placements = song.placements.placed
    const active: Rack = {}
    const needed = new Set<string>()
    const feeds = song.stripFeeds
    const reaches = (from: Bus, to: Bus) => song.reaches(from, to, feeds)
    // Sampling instruments can still arm a Falls tap. Never feed it back.
    const blocked = new Set<string>()
    for (const [id, slot] of slots) {
      if (!slot?.on || !devices[id]?.capture?.(slot.patch)) continue
      const bus = destination(outputChannel(id, slot, ownerOf(id)))
      if (bus && reaches(bus, 'Falls')) blocked.add(id)
      else needed.add('Falls/mixer')
    }
    let needsNotes = false
    let triggered = false
    let sustains = false
    let playing = copiedEffect
    for (const [id, slot] of slots) {
      if (!slot?.on || blocked.has(id)) continue
      const device = devices[id]!
      if (device.trackGesture && ownerOf(id)) needsNotes = true
      if (device.kind === 'modulator') {
        if (device.sense && slot.source) needed.add(slot.source + (slot.patch.beforeDry ? '/post' : '/mixer'))
        triggered ||= !!slot.patch.noteSource
      } else if (device.midi && slot.channel) {
        // Without an outgoing grid the host would start the internal pattern.
        if (!score.channelAudible(slot.channel) || (pending && !notes)) continue
        needsNotes = true
        sustains ||= !!device.sustains
      }
      active[id] = slot
      playing ||= device.kind !== 'modulator'
    }
    if (!playing) {
      host.update(null, 0, 0, score.tempo)
      previous = undefined
      route()
      retireReaders()
      // Unmuting during a worker render still needs the outgoing grid.
      if (!pending) notes = undefined
      reserve = undefined
      next = sent = shortUntil = early = reserved = 0
      pendingVersion = undefined
      buffering.reset()
      return
    }
    const clock = Math.max(now, start)
    const sounding = soundingLap(timing, score, clock)
    // A recall or a routing change can come more than once before the
    // render is ready. Only a committed update can replace the old plan.
    const outgoing = notes
    const sameSwing = committedSwing === song.settings.audioSwing
    if (!pending) committedSwing = song.settings.audioSwing
    const {
      root,
      due,
      at,
      pulse: pulseAt,
      earliest,
      stepTime,
    } = clockOf(song, timing, triggered, mix.offlineRoot, committedSwing)
    let booked = notes
    if (!needsNotes && !triggered) booked = undefined
    else if (pending?.recallAt !== Infinity && (moved || notes?.version !== score.scheduleVersion)) {
      // Read from the same bar as the gates, even if a page turns before handover.
      const at = Math.max(start, heardAt)
      if (rowVersion !== score.noteVersion || rowSwing !== song.settings.audioSwing) {
        rows = new WeakMap()
        rowVersion = score.noteVersion
        rowSwing = song.settings.audioSwing
      }
      booked = readGrids(
        score,
        Math.max(0, songTime(timing, score, at)),
        recallAfter(timing, score, at, soundingLap(timing, score, at).id),
        stepTime,
        rows,
      )
    }
    if (!pending) notes = booked
    const planAt = (time: number) => (pending && time < pending.recallAt - epsilon ? outgoing : booked)
    const unchanged = holding && root === lastRoot
    edited ||= root !== lastRoot
    lastRoot = root
    const { position, beat, triggerFrom } = at(clock)
    const grid = planAt(clock)?.lap(sounding.lap, sounding.id)
    const end = Math.min(stop, mute)
    // A large output buffer can advance the whole clock past the usual
    // 80 ms window. Cover one such jump plus two 16 ms timer ticks. Keep
    // short buffers responsive to edits and respect explicit render windows.
    const fixed = lookahead ?? ('startRendering' in ctx ? 0.08 : undefined)
    const ahead = buffering.plan(ctx.currentTime, playbackBatch(ctx), fixed, end)
    const until = Math.min(end, now + ahead)
    // Withdraw unused speculative steps once the new players are ready.
    if (handover || moved) sent = shortUntil = Math.min(sent, until)
    const pulse = (count: number, plan = planAt(due(count))): Pulse => {
      const played = pulseAt(count, plan, sustains)
      // Only the opening pulse can restore keys at Play. Later refills and
      // mixer edits leave the sounding voices alone.
      // PCM setup can finish after the cue. Chase what is still down now.
      if (sustains && grid && (chaseLateStart || clock === start) && count === beat) {
        const down = heldKeys(score, grid, clock - sounding.base).held
        if (sounding.returning && loop?.bounce) {
          // Only this step's attacks and notes tied across the far turn can
          // already be down. Earlier steps have yet to play on the way back.
          const tick = 15 / score.tempo
          const turn = (loop.bounce.start + loop.bounce.length) * tick
          for (const hit of down.keys()) {
            const begin = score.stepTime(hit.at)
            if (begin < sounding.to - tick - epsilon && begin + hit.duration! < turn - epsilon)
              down.delete(hit)
          }
        }
        // The old rack could only name the keys that were down when it closed, at the
        // cue. Add those struck since then, by the score or by a jump of the loop.
        if (held) {
          const { base, from, opens, returning } = sounding
          const jumped = opens && !returning && base + from > start + epsilon
          for (const hit of down.keys()) {
            const begin = grid.stepTime?.(hit.at) ?? score.stepTime(hit.at)
            if (jumped || base + begin >= start - epsilon) held.add(hit.note)
          }
        }
        // At its origin a song has none, but chosen bars can.
        if (clock > origin || down.size) played.chase = { time: clock, held: down, resume: { notes: held } }
      }
      return { ...played, from: Math.max(played.from ?? played.time, clock), to: end }
    }
    // Keep the current pulse plan until the new one is ready. Book whole
    // steps, including delayed notes. refill() revisits only the portion
    // from the handover on, even if that splits a step in two.
    // Two cursors on one clock. Only an explicit handover advances
    // everyone. A protective reserve books the reversible voices alone.
    // The short cursor will fill in streams, inserts and cold keys later.
    const extend = (from: number, to: number, kind: 'reserve' | 'regular' | 'cut') => {
      const speculative = kind === 'reserve'
      const cut = kind === 'cut'
      if (from >= to || sent >= to || loopVersion !== (loop?.version ?? 0)) return
      if (speculative && (reserved >= to || !host.canReserve())) return
      // Only pulse() knows which notes were down at a seek. Let it
      // handle the opening step even when Play starts far in the future.
      if (!next && from <= start) return
      let count = speculative ? Math.max(next, early) : next
      if (due(next + 1) <= from + epsilon) {
        // Keep missed steps for pump's cold-key recovery. A known render
        // can still protect the unexpired tail without advancing that cursor.
        if (!speculative && !cut) return
        count = Math.max(count, earliest(from))
        while (due(count + 1) <= from + epsilon) count++
      }
      for (; due(count) < to - epsilon; count++) {
        const { step, time, seconds, ...rest } = pulseAt(count, planAt(due(count)), sustains)
        host.pulse(
          step,
          time,
          seconds,
          root,
          {
            ...rest,
            from: Math.max(from, rest.from ?? time),
            to: cut ? to - epsilon : Math.min(stop, mute),
          },
          speculative,
        )
      }
      // An explicit handover fills just the outgoing interval from now
      // to the cut. Keep the missed-step cursor and previous planner coverage
      // intact for cold keys and accounting on the incoming pump.
      if (cut) {
        sent = to
        return
      }
      if (speculative) {
        early = count
        reserved = to
      } else {
        next = count
        sent = to
      }
      buffering.coverage(sent, reserved, ctx.currentTime, end)
    }
    reserve = (until, wake = ctx.currentTime) => {
      const from = Math.max(start, wake)
      const end = Math.min(stop, mute)
      if (typeof until === 'number') return extend(from, Math.min(end, until), 'cut')
      const to = buffering.reserve(from, due(beat + horizon), end)
      // While edits are being collected, cap the warning at the planner's
      // 300 ms adaptive ceiling. Leave inserts on the short clock.
      if (until === 'edit') return extend(from, Math.min(to, from + 0.3), 'reserve')
      extend(from, to, !host.allReversible() || due(next + 1) <= from + epsilon ? 'reserve' : 'regular')
    }
    const positionAt = active.glaciermill?.channel
      ? (time: number) => {
          const lap = soundingLap(timing, score, time)
          return { ...at(time), notes: planAt(time)?.lap(lap.lap, lap.id) }
        }
      : undefined
    host.update(active, position, root, score.tempo, grid, triggerFrom, positionAt, score.length)
    route()
    // Glacier Mill renders each grain when its pulse is booked.
    if ('startRendering' in ctx && !next && !opened) {
      const loading = host.loading()
      if (loading) {
        opened = true
        // The first pulses go to processors that are open now. Wait until they arrived.
        opening = loading
          .then(() => {
            pump(now)
            return host.loading()
          })
          .then(() => {
            opening = undefined
          })
        return
      }
    }
    // Nothing was missed before the first pulse.
    const missed = next || Infinity
    if (edited && (next || early)) {
      // A new pattern or stream cannot inherit a two-second render
      // reservation made while the entire rack could recall its notes.
      if (sent > shortUntil && !host.allReversible()) {
        reserved = Math.max(reserved, sent)
        sent = shortUntil
      }
      const pulses: Pulse[] = []
      next = beat
      for (; due(next) < sent - epsilon; next++) pulses.push(pulse(next))
      const regular = pulses.length
      // Recheck both the regular queue and its reversible extension.
      // A mixer move while rendering must preserve the outgoing notes.
      // Only a handover, jump or mute can withdraw that extra coverage.
      if (handover || moved || !host.canReserve()) reserved = 0
      else reserved = Math.min(reserved, end)
      early = next
      for (; due(early) < reserved - epsilon; early++) pulses.push(pulse(early))
      host.refill(clock, pulses, regular)
    }
    // A chord can pass while the page is busy, often with rendering it. For up
    // to half a second it still plays, on the devices that render their notes.
    const since = clock - 0.5
    // A background tab may have missed thousands of steps. Walk back only
    // through the recovery window, keeping the step that straddles its edge.
    // A note partway through that step can still be young enough to play.
    // At a handover these attacks came before the edit does. Play the notes that were
    // missed, never one that the edit has only now put at a time that is already over.
    // The old plan holds places on the old swing, so with another swing only the new one
    // can be read. An instrument that had no plan yet has missed nothing.
    const before = handover && sameSwing ? outgoing : undefined
    const fresh = handover && !!booked && !outgoing
    if (missed <= beat && !fresh) {
      let first = beat
      while (first > missed && due(first) > since) first--
      for (let step = first; step <= beat; step++)
        host.recover({ ...pulse(step, before), from: due(step) }, recoverBefore, since)
    }
    host.resume()
    // Skip missed steps after a suspended tab, never sending a pulse twice.
    next = Math.max(next, beat)
    for (; due(next) < until - epsilon; next++) {
      const { step, time, seconds, ...rest } = pulse(next)
      host.pulse(step, time, seconds, root, rest)
    }
    sent = Math.max(sent, until)
    shortUntil = Math.max(shortUntil, until)
    if (buffering.reversible > ahead && (!edited || unchanged) && !handover)
      extend(clock, Math.min(end, now + buffering.reversible), 'reserve')
    buffering.coverage(sent, reserved, ctx.currentTime, end)
    host.prepare(next, pulse, edited)
    retireReaders(needed)
  }

  song.inserts.clock(ctx).begin(start)
  try {
    pump(ctx.currentTime)
    chaseLateStart = false
  } catch (error) {
    close()
    throw error
  }
  function protect(stage: 'edit' | 'render') {
    // A pending panel strike runs in update(), before recall can undo later launches.
    if (closed || !reserve || previous !== song.constellation || !host.canReserve()) return
    host.limit(later)
    reserve(stage)
  }
  return {
    pump,
    /** Cover a slow edit with the outgoing score. Leave cold preparation
     * to the handover tick. Never delay the edit or move its boundary. */
    beforeEdit: () => protect('edit'),
    beforeRender: () => protect('render'),
    /** What an export has to wait for before it starts, and after each pump before it goes
     * on: recordings, and settings on their way to a processor. */
    get ready() {
      return opening ?? host.loading()
    },
    close,
    muteAt(time = Infinity) {
      mute = time
      for (const { gate } of outputs.values()) windowGain(gate)
    },
  }
}
