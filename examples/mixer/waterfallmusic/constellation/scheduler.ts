import {
  destinations,
  devices,
  outputChannel,
  type Rack,
  type Slot,
} from '@waterfallmusic/sdk/constellation/bank'
import { createRack, type Pulse } from '@waterfallmusic/sdk/constellation/host'
import type { Attack, NoteGrid } from '@waterfallmusic/sdk/constellation/types'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { standardA } from '@waterfallsim/studio/scene/concert-pitch'
import { stripReaches, type Bus } from '@waterfallsim/studio/scene/mixer'
import { type LoopClock, songTime, soundingLap } from '@waterfallmusic/sdk/loop-clock'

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
  for (const {
    bytes: [status, key, value],
    seconds,
    automation,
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
      row.push({ at, note: key, velocity, struck: value * (swelling ?? 127) })
      channels.set(channel, row)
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

/** The transport drives this object from its existing audio tick or offline
 * suspension boundaries. It owns neither a timer nor a second transport. */
export function startRack(
  song: MusicProject,
  mix: Mixer,
  ctx: BaseAudioContext,
  start: number,
  origin: number,
  stop: number,
  loop?: LoopClock,
  lookahead = 0.08,
) {
  const score = song.sequence
  const timing = { origin, loop }
  const readers = new Map<string, Reader>()
  // One host shares modulation and sensing across all its output groups.
  type Output = { port: GainNode; gate: GainNode; audible: boolean; target?: GainNode }
  const outputs = new Map<number | 'Grains', Output>()
  let previous: Rack | undefined
  let lastRoot: number | undefined
  let next = 0
  let sent = 0
  let notes: ReturnType<typeof readScore> | undefined
  let loopVersion = 0
  let closed = false
  let mute = Infinity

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
    const end = Math.min(mute, stop)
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
  const destination = (channel: number) => (channel ? song.destination(channel, 'Synth') : 'Synth')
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

  function close() {
    if (closed) return
    closed = true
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
    if (now >= stop) return close()
    const rack: Rack = song.constellation ?? {}
    const slots = Object.entries(rack)
    if (!slots.length && !outputs.size) return
    const moved = loopVersion !== (loop?.version ?? 0)
    loopVersion = loop?.version ?? 0
    edited ||= moved || rack !== previous || (notes !== undefined && notes.version !== score.scheduleVersion)
    previous = rack
    const active: Rack = {}
    const needed = new Set<string>()
    const feeds = song.activeStripFeeds()
    const reaches = (from: Bus, to: Bus) => stripReaches(song.submix, feeds, from, to)
    // A wet return can also feed Falls through a strip group or monitor.
    // Check every armed capture's actual output, regardless of slot order.
    const captures = new Set<Bus>()
    const blocked = new Set<string>()
    for (const [id, slot] of slots) {
      if (!slot?.on || !devices[id]?.capture?.(slot.patch)) continue
      const bus = destination(outputChannel(id, slot))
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
      // Before placement, hybrid instruments could only write within the
      // shared rack. Keep old songs from acquiring new MIDI dial changes.
      if (device.kind === 'instrument' && device.modulate && !slot.owner) {
        const outputs = slot.destinations.map(name => {
          const target = destinations.get(name)
          return target && rack[target.id]?.channel ? '' : name
        })
        active[id] = { ...slot, destinations: outputs }
      } else active[id] = slot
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
    const elapsed = Math.max(0, clock - origin)
    const sounding = soundingLap(timing, score, clock)
    if (!needsNotes) notes = undefined
    else if (moved || notes?.version !== score.scheduleVersion)
      notes = readScore(score, Math.max(0, songTime(timing, score, clock)), sounding.id)
    const length = score.length * score.bars
    const read = (count: number) => {
      if (loop) return loop.read(count, length)
      const lap = Math.floor(count / length)
      return { step: count, lap, id: lap }
    }
    // The rack counts the steps of the performance. After a jump it reads the
    // steps of the song from the new place on.
    const place = Math.max(0, songTime(timing, score, clock))
    let position =
      score.lapNumber(place) * length +
      (score.barNumber(place) - 1) * score.length +
      score.generatorPosition(place)
    let beat = Math.floor(position)
    if (loop && !loop.straight) {
      const { from, shift } = loop.stretch(loop.passAt((elapsed * score.tempo) / 15))
      // A swung step has not begun yet on the straight edge of the loop.
      if (loop.jumps) position = Math.max(position, from)
      beat = Math.floor(position) + (loop.jumps ? shift : loop.lapsFrom)
    }
    const root = song.live.audioRoot * (song.receiver.tuning / standardA)
    edited ||= root !== lastRoot
    lastRoot = root
    const tick = 15 / score.tempo
    const swing = song.settings.audioSwing / 100
    const due = (count: number) => origin + (count + ((read(count).step % score.length) % 2) * swing) * tick
    const grid = needsNotes ? notes?.lap(sounding.lap, sounding.id) : undefined
    const end = Math.min(stop, mute)
    const until = Math.min(end, now + lookahead)
    const pulse = (count: number): Pulse & { count: number } => {
      const { step, lap, id } = read(count)
      return {
        step,
        count,
        time: due(count),
        seconds: due(count + 1) - due(count),
        barSteps: score.length,
        root,
        notes: needsNotes ? notes?.lap(lap, id) : undefined,
        from: Math.max(due(count), clock),
        to: end,
      }
    }
    host.update(active, position, root, score.tempo, grid)
    route()
    if (edited && next) {
      const pulses: Pulse[] = []
      next = beat
      for (; due(next) < sent - 1e-9; next++) pulses.push(pulse(next))
      host.refill(clock, pulses)
    }
    // Skip missed steps after a suspended tab, never sending a pulse twice.
    next = Math.max(next, beat)
    for (; due(next) < until - 1e-9; next++) {
      const { step, time, seconds, ...rest } = pulse(next)
      host.pulse(step, time, seconds, root, rest)
    }
    sent = Math.max(sent, until)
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
    close,
    muteAt(time = Infinity) {
      mute = time
      for (const { gate } of outputs.values()) windowGain(gate)
    },
  }
}
