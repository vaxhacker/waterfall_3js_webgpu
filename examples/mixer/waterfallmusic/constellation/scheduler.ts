import {
  destinations,
  devices,
  outputChannel,
  type Rack,
  type Slot,
} from '@waterfallmusic/sdk/constellation/bank'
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
import { stripReaches, type Bus } from '@waterfallsim/studio/scene/mixer'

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

function readScore(score: Score, seconds: number) {
  const read = () => score.laps(() => gridFor(score))
  const lap = score.lapNumber(seconds)
  const current = score.currentLap(seconds, read)
  const upcoming = score.nextLap(read)
  return {
    version: score.scheduleVersion,
    lap(index: number) {
      const grids = index > lap && upcoming ? upcoming : current
      return grids[Math.min(index, grids.length - 1)]!
    },
  }
}

/** Where the pulses of a song fall when its first bar begins at `origin`. */
function clockOf(song: MusicProject, origin: number) {
  const score = song.sequence
  const tick = 15 / score.tempo
  const swing = song.settings.audioSwing / 100
  const length = score.length * score.bars
  const due = (step: number) => origin + (step + ((step % score.length) % 2) * swing) * tick
  return {
    root: song.live.audioRoot * (song.receiver.tuning / standardA),
    length,
    due,
    seconds: (step: number) => due(step + 1) - due(step),
    /** The step, with its fraction, at this many seconds into the song. */
    position: (elapsed: number) =>
      score.lapNumber(elapsed) * length +
      (score.barNumber(elapsed) - 1) * score.length +
      score.generatorPosition(elapsed),
  }
}

/** Before placement, hybrid instruments could only write within the shared
 * rack. Keep old songs from acquiring new MIDI dial changes. */
function unplaced(id: string, slot: Slot, rack: Rack): Slot {
  const device = devices[id]!
  if (device.kind !== 'instrument' || !device.modulate || slot.channel) return slot
  const reached = slot.destinations.map(name => {
    const target = destinations.get(name)
    return target && rack[target.id]?.channel ? '' : name
  })
  return { ...slot, destinations: reached }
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
export function prepareRack(song: MusicProject, ctx: BaseAudioContext, offset: number, going: () => boolean) {
  const score = song.sequence
  const all: Rack = song.constellation ?? {}
  const rack: Rack = {}
  for (const [id, slot] of Object.entries(all))
    if (slot?.on && (!slot.channel || score.channelAudible(slot.channel)))
      rack[id] = song.placements.channel(id) ? slot : unplaced(id, slot, all)
  if (!Object.entries(rack).some(([id, slot]) => slot?.channel && devices[id]!.prepare)) return
  const { root, length, seconds, position, due } = clockOf(song, 0)
  const notes = readScore(score, offset)
  let step = Math.floor(position(offset))
  const end = step + horizon
  /** Whether everything is ready. */
  const work = () => {
    const allowance = allow(12)
    for (; step < end; step++) {
      const grid = notes.lap(Math.floor(step / length))
      const pulse = { step, time: due(step), seconds: seconds(step), root, notes: grid }
      if (!prepareNotes(ctx, rack, new Map(), pulse, allowance)) return false
    }
    return true
  }
  const until = performance.now() + 1000
  if (work()) return
  return (async () => {
    do await new Promise(resolve => setTimeout(resolve))
    while (going() && performance.now() < until && !work())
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
) {
  const score = song.sequence
  const readers = new Map<string, Reader>()
  // One host shares modulation and sensing across all its output groups.
  type Output = { port: GainNode; gate: GainNode; audible: boolean; target?: GainNode }
  const outputs = new Map<number | 'Grains', Output>()
  const ownerOf = (id: string) => song.placements.channel(id)
  let previous: Rack | undefined
  let placements = song.placements.placed
  let next = 0
  let sent = 0
  let notes: ReturnType<typeof readScore> | undefined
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
    ownerOf,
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
    if (now >= ring) return close()
    const rack: Rack = song.constellation ?? {}
    const slots = Object.entries(rack)
    if (!slots.length && !outputs.size) return
    // An export has no clock to keep and renders every note where it falls.
    if (!('startRendering' in ctx)) host.limit(edited ? later : allow(12))
    edited ||=
      rack !== previous ||
      placements !== song.placements.placed ||
      (notes !== undefined && notes.version !== score.scheduleVersion)
    previous = rack
    placements = song.placements.placed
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
      active[id] = ownerOf(id) ? slot : unplaced(id, slot, rack)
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
    if (!needsNotes) notes = undefined
    else if (notes?.version !== score.scheduleVersion) notes = readScore(score, Math.max(0, now - origin))
    const clock = Math.max(now, start)
    const elapsed = Math.max(0, clock - origin)
    const { root, length, due, seconds: secondsOf, position: positionAt } = clockOf(song, origin)
    const position = positionAt(elapsed)
    const grid = needsNotes ? notes?.lap(score.lapNumber(elapsed)) : undefined
    const end = Math.min(stop, mute)
    const until = Math.min(end, now + 0.08)
    const beat = Math.floor(position)
    const pulse = (step: number): Pulse => ({
      step,
      time: due(step),
      seconds: secondsOf(step),
      root,
      notes: needsNotes ? notes?.lap(Math.floor(step / length)) : undefined,
      from: Math.max(due(step), clock),
      to: end,
    })
    host.update(active, position, root, score.tempo, grid)
    route()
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
    close,
    muteAt(time = Infinity) {
      mute = time
      for (const { gate } of outputs.values()) windowGain(gate)
    },
  }
}
