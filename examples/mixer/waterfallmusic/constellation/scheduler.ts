import { prepareTake } from '@waterfallmusic/sdk/constellation/glaciermill'
import { devices, outputChannel, type Rack, type Slot } from '@waterfallmusic/sdk/constellation/bank'
import {
  createRack,
  horizon,
  prepareNotes,
  type Allowance,
  type Pulse,
} from '@waterfallmusic/sdk/constellation/host'
import type { Attack, NoteGrid } from '@waterfallmusic/sdk/constellation/types'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { standardA } from '@waterfallsim/studio/scene/concert-pitch'
import type { Bus } from '@waterfallsim/studio/scene/mixer'
import { type LoopClock, type PerformanceClock, songTime, soundingLap } from '@waterfallmusic/sdk/loop-clock'

type Source = Slot['source']
type Reader = { node: GainNode; close(): void }
type Mixer = {
  input(bus: Bus): GainNode | undefined
  tap?(bus: Bus, stage: 'post' | 'mixer'): Reader | undefined
}
type Score = MusicProject['sequence']

/** The wire has already applied PX timing, channel routing, solo and MIDI FX.
 * Invert the swung clock once, including the straight last step of an odd bar.
 * The host restores absolute seconds using the actual span of each pulse. */
function gridFor(score: Score): NoteGrid {
  const channels = new Map<number, Attack[]>()
  const pan = new Map<number, number>()
  const volume = new Map<number, number>()
  const expression = new Map<number, number>()
  const swell = new Map<number, number>()
  const down = new Map<number, { hit: Attack; start: number }>()
  for (const {
    bytes: [status, key, value],
    seconds,
    automation,
    voice,
  } of score.messages()) {
    const channel = (status & 15) + 1
    if (value === undefined) continue
    if (status >> 4 === 11) {
      if (key === 11) (automation ? swell : expression).set(channel, value)
      if (key === 7 && !automation) volume.set(channel, value)
      if (key === 10 && !automation) pan.set(channel, (value - 64) / (value < 64 ? 64 : 63))
    } else if (status >> 4 === 9 && value) {
      const swelling = swell.get(channel)
      const velocity = Math.round(
        (value * (volume.get(channel) ?? 100) * (swelling ?? expression.get(channel) ?? 127)) / 127 ** 2,
      )
      if (!velocity) continue
      const at = (score.barNumber(seconds) - 1) * score.length + score.generatorPosition(seconds)
      const row = channels.get(channel) ?? []
      const hit: Attack = { at, note: key, velocity, struck: value * (swelling ?? 127) }
      row.push(hit)
      channels.set(channel, row)
      if (voice !== undefined) down.set(voice, { hit, start: seconds })
    } else if (status >> 4 === 8 && voice !== undefined) {
      const held = down.get(voice)
      if (held) held.hit.duration = seconds - held.start
      down.delete(voice)
    }
  }
  return { length: score.length * score.bars, channels, pan }
}

/** `heard` names the run of the score that sounds now. A queued recall starts
 * with the next one. */
export function readScore(score: Score, seconds: number, heard: number) {
  const read = () => score.laps(() => gridFor(score))
  const current = score.currentLap(seconds, read)
  const upcoming = score.nextLap(read)
  const at = (index: number, id: number) => {
    const grids = id > heard && upcoming ? upcoming : current
    return grids[Math.min(index, grids.length - 1)]!
  }
  // The few laps that follow one with other notes. All others share their grid.
  const mixed = new Map<string, NoteGrid>()
  return {
    version: score.scheduleVersion,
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
function clockOf(song: MusicProject, timing: PerformanceClock) {
  const { origin, loop } = timing
  const score = song.sequence
  const tick = 15 / score.tempo
  const swing = song.settings.audioSwing / 100
  const root = song.live.audioRoot * (song.receiver.tuning / standardA)
  const length = score.length * score.bars
  const read = (count: number) => {
    if (loop) return loop.read(count, length)
    const lap = Math.floor(count / length)
    return { step: count, lap, id: lap }
  }
  const swung = (count: number) => origin + (count + ((read(count).step % score.length) % 2) * swing) * tick
  const jump = (count: number) => swing && loop?.jumps && read(count - 1).step + 1 !== read(count).step
  // A delayed note can land between the straight jump and the first swung pulse.
  const due = (count: number) => (jump(count) ? origin + count * tick : swung(count))
  return {
    root,
    due,
    pulse(count: number, notes: ReturnType<typeof readScore> | undefined): Pulse {
      const { step, lap, id } = read(count)
      const time = swung(count)
      const pulse: Pulse = {
        step,
        count,
        time,
        seconds: swung(count + 1) - time,
        barSteps: score.length,
        root,
        notes: notes?.lap(lap, id),
      }
      if (!loop?.jumps) return pulse
      const run = loop.stretch(loop.passAt(count))
      pulse.release = origin + (run.shift + run.to) * tick
      const phase = step % length
      if (read(count - 1).step + 1 !== step) {
        const entry = origin + count * tick
        pulse.chase = ({ at, duration }) => {
          if (!duration || at >= phase) return
          const age = phase * tick - score.stepTime(at)
          if (age > 1e-9 && duration > age + 1e-9) return { time: entry, duration: duration - age }
        }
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
          const hit = base + score.stepTime(at)
          if (hit >= from - 1e-9 && hit < to - 1e-9) return hit
        }
      }
      return pulse
    },
    /** The step of the song at this time, with its fraction, and its pulse. */
    at(now: number) {
      const place = Math.max(0, songTime(timing, score, now))
      const position =
        score.lapNumber(place) * length +
        (score.barNumber(place) - 1) * score.length +
        score.generatorPosition(place)
      if (!loop || loop.straight) return { position, beat: Math.floor(position) }
      if (!loop.jumps) return { position, beat: Math.floor(position) + loop.lapsFrom }
      const { from, shift } = loop.stretch(loop.passAt((now - origin) / tick))
      // A swung step has not begun yet on the straight edge of the loop.
      const inside = Math.max(position, from)
      return { position: inside, beat: Math.floor(inside) + shift }
    },
  }
}

// A clock restart closes the old rack before opening the new one. Only
// pick up keys that were still down. Power or a new channel can have let
// go of a key even while its gate in the score is still open.
const heldOnRestart = new WeakMap<MusicProject, Set<number>>()

/** A clock change can open a new rack partway through a key. Read the
 * elapsed seconds on the new clock, including swing and the lap offset.
 * Use the same gate as the MIDI wire and never double a new attack. */
function pickup(score: Score, start: number, base: number, held: Set<number> | undefined) {
  return ({ at, duration, note }: Attack) => {
    if (!duration || (held && !held.has(note))) return
    const age = start - base - score.stepTime(at)
    if (age > 1e-9 && age < duration - 1e-9) return { time: start, duration: duration - age, age }
  }
}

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

/** Some devices render each note, and a chord can take longer than the lookahead.
 * Render what the song plays first before its clock starts, in short turns and
 * for about a second at most. Nothing is returned when nothing has to wait. */
export function prepareRack(
  song: MusicProject,
  ctx: BaseAudioContext,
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
  const notes = readScore(score, offset, soundingLap(timing, score, offset).id)
  let next = at(offset).beat
  const end = next + horizon
  /** Whether everything is ready. */
  const work = () => {
    const allowance = allow(12)
    for (; next < end; next++)
      if (!prepareNotes(ctx, rack, new Map(), pulse(next, notes), allowance)) return false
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
  lookahead = 0.08,
) {
  const score = song.sequence
  const tempo = score.tempo
  const held = song.constellation?.glaciermill?.channel ? heldOnRestart.get(song) : undefined
  if (held) heldOnRestart.delete(song)
  const timing = { origin, loop }
  const readers = new Map<string, Reader>()
  // One host shares modulation and sensing across all its output groups.
  type Output = { port: GainNode; gate: GainNode; audible: boolean; target?: GainNode }
  const outputs = new Map<number | 'Grains', Output>()
  const ownerOf = (id: string) => song.placements.channel(id)
  let previous: Rack | undefined
  let lastRoot: number | undefined
  let placements = song.placements.placed
  let next = 0
  let sent = 0
  let notes: ReturnType<typeof readScore> | undefined
  let loopVersion = 0
  let closed = false
  let mute = Infinity
  let ready: Promise<void> | undefined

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
  const audible = (channel: number | 'Grains') =>
    channel === 'Grains' || !channel || score.channelAudible(channel)
  function group(channel: number | 'Grains') {
    let output = outputs.get(channel)
    if (!output) {
      const gate = ctx.createGain()
      windowGain(gate)
      // An instrument may hold a note forever. Let go of it when the song ends.
      if (ring > stop && channel !== 'Grains') gate.gain.setTargetAtTime(0, stop, 0.5)
      // Mute the track as a whole, including tails of removed receivers.
      // The transport window on the next gain must still end sample-exactly.
      const port = channel && channel !== 'Grains' ? ctx.createGain() : gate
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
      get Grains() {
        return group('Grains')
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
    song.scene,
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
      const bus = channel === 'Grains' ? 'Grains' : destination(channel)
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
    notes = undefined
  }

  /** Revisit the outstanding pulses on edits, including delayed attacks
   * within the current step. Keep the calls that still match. */
  function pump(now: number, edited = false) {
    if (closed) return
    if (now >= ring) return close()
    const rack: Rack = song.constellation ?? {}
    const slots = Object.entries(rack)
    if (!slots.length && !outputs.size) return
    // An export has no clock to keep and renders every note where it falls.
    if (!('startRendering' in ctx)) host.limit(edited ? later : allow(12))
    const moved = loopVersion !== (loop?.version ?? 0)
    loopVersion = loop?.version ?? 0
    edited ||=
      moved ||
      rack !== previous ||
      placements !== song.placements.placed ||
      (notes !== undefined && notes.version !== score.scheduleVersion)
    previous = rack
    placements = song.placements.placed
    const active: Rack = {}
    const needed = new Set<string>()
    const feeds = song.activeStripFeeds()
    const reaches = (from: Bus, to: Bus) => song.reaches(from, to, feeds)
    // A wet return can also feed Falls through a strip group or monitor.
    // Check every armed capture's actual output, regardless of slot order.
    const captures = new Set<Bus>()
    const blocked = new Set<string>()
    for (const [id, slot] of slots) {
      if (!slot?.on || !devices[id]?.capture?.(slot.patch)) continue
      const bus = destination(outputChannel(id, slot, ownerOf(id)))
      if (bus && reaches(bus, 'Falls')) blocked.add(id)
      else {
        if (bus) captures.add(bus)
        needed.add('Falls/mixer')
      }
    }
    let needsNotes = false
    let playing = false
    for (const [id, slot] of slots) {
      if (!slot?.on || blocked.has(id)) continue
      const device = devices[id]!
      if (device.kind === 'modulator') {
        if (device.sense) needed.add(slot.source + (slot.patch.beforeDry ? '/post' : '/mixer'))
        needsNotes ||= !!slot.patch.noteSource
      } else if (device.kind === 'effect') {
        if (reaches('Grains', slot.source)) continue
        if (reaches('Grains', 'Falls') && [...captures].some(bus => reaches(bus, slot.source))) continue
        needed.add(slot.source + '/mixer')
      } else if (device.midi && slot.channel) {
        if (!score.channelAudible(slot.channel)) continue
        needsNotes = true
      }
      active[id] = slot
      playing ||= device.kind !== 'modulator'
    }
    if (!playing) {
      host.update(null, 0, 0, score.tempo)
      route()
      retireReaders()
      notes = undefined
      next = sent = 0
      return
    }
    const clock = Math.max(now, start)
    const sounding = soundingLap(timing, score, clock)
    if (!needsNotes) notes = undefined
    else if (moved || notes?.version !== score.scheduleVersion)
      notes = readScore(score, Math.max(0, songTime(timing, score, clock)), sounding.id)
    const { root, due, at, pulse: pulseAt } = clockOf(song, timing)
    edited ||= root !== lastRoot
    lastRoot = root
    const { position, beat } = at(clock)
    const grid = notes?.lap(sounding.lap, sounding.id)
    const end = Math.min(stop, mute)
    const until = Math.min(end, now + lookahead)
    const pulse = (count: number): Pulse => {
      const played = pulseAt(count, notes)
      if (count === beat && clock === start && start > sounding.base && active.glaciermill?.channel)
        played.pickup = pickup(score, start, sounding.base, held)
      return { ...played, from: Math.max(played.from ?? played.time, clock), to: end }
    }
    const positionAt = active.glaciermill?.channel
      ? (time: number) => {
          const lap = soundingLap(timing, score, time)
          return { position: at(time).position, notes: notes?.lap(lap.lap, lap.id) }
        }
      : undefined
    host.update(active, position, root, score.tempo, grid, positionAt)
    route()
    // Glacier Mill renders each grain when its pulse is booked.
    if ('startRendering' in ctx && !next && !ready) {
      const loading = host.loading()
      if (loading) {
        ready = loading.then(() => pump(now))
        return
      }
    }
    // Nothing was missed before the first pulse.
    const missed = next || Infinity
    if (edited && next) {
      const pulses: Pulse[] = []
      next = beat
      for (; due(next) < sent - 1e-9; next++) pulses.push(pulse(next))
      host.refill(clock, pulses)
    }
    // A chord can pass while the page is busy, often with rendering it. For up
    // to half a second it still plays, on the devices that render their notes.
    const since = clock - 0.5
    for (let step = missed; step <= beat; step++)
      if (due(step) > since) host.recover({ ...pulse(step), from: due(step) }, clock)
    host.resume()
    // Skip missed steps after a suspended tab, never sending a pulse twice.
    next = Math.max(next, beat)
    for (; due(next) < until - 1e-9; next++) {
      const { step, time, seconds, ...rest } = pulse(next)
      host.pulse(step, time, seconds, root, rest)
    }
    sent = Math.max(sent, until)
    host.prepare(next, pulse, edited)
    retireReaders(needed)
  }

  try {
    pump(ctx.currentTime)
  } catch (error) {
    close()
    throw error
  }
  return {
    pump,
    ready,
    close,
    muteAt(time = Infinity) {
      mute = time
      for (const { gate } of outputs.values()) windowGain(gate)
    },
  }
}
