import { devices, type Rack, type Slot } from '@waterfallmusic/sdk/constellation/bank'
import { createRack } from '@waterfallmusic/sdk/constellation/host'
import type { Attack, NoteGrid } from '@waterfallmusic/sdk/constellation/types'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { standardA } from '@waterfallsim/studio/scene/concert-pitch'
import { stripReaches, type Bus } from '@waterfallsim/studio/scene/mixer'
import { inMood } from '@waterfallsim/studio/scene/mood-design'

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
  for (const {
    bytes: [status, key, value],
    seconds,
    automation,
  } of score.messages()) {
    const channel = (status & 15) + 1
    if (value === undefined) continue
    if (status >> 4 === 11) {
      if (key === 11) expression.set(channel, value)
      if (key === 7 && !automation) volume.set(channel, value)
      if (key === 10 && !automation) pan.set(channel, (value - 64) / (value < 64 ? 64 : 63))
    } else if (status >> 4 === 9 && value) {
      const velocity = Math.round(
        (value * (volume.get(channel) ?? 100) * (expression.get(channel) ?? 127)) / 127 ** 2,
      )
      if (!velocity) continue
      const at = (score.barNumber(seconds) - 1) * score.length + score.generatorPosition(seconds)
      const row = channels.get(channel) ?? []
      row.push({ at, note: key, velocity })
      channels.set(channel, row)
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

/** Keep the remaining fractional notes on a seek and omit attacks beyond
 * the end of a short bounce. A negative origin is valid after seeking. */
function partialGrid(grid: NoteGrid, step: number, from: number, to: number): NoteGrid {
  const phase = step % grid.length
  const channels = new Map<number, Attack[]>()
  for (const [channel, row] of grid.channels) {
    const hits = row.filter(hit => hit.at >= phase + from && hit.at < phase + to)
    channels.set(
      channel,
      hits.map(hit => ({ ...hit, at: hit.at - from })),
    )
  }
  return { ...grid, channels }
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
) {
  const score = song.sequence
  const readers = new Map<string, Reader>()
  const hosts = new Map<number, ReturnType<typeof open>>()
  let notes: ReturnType<typeof readScore> | undefined
  let next = 0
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
  function open(channel: number) {
    const voice = ctx.createGain()
    const wet = ctx.createGain()
    windowGain(voice)
    windowGain(wet)
    if (!channel) wet.connect(input('Grains'))
    const host = createRack(
      ctx,
      {
        Synth: voice,
        Grains: wet,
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
    )
    let target: GainNode | undefined
    return {
      host,
      route() {
        const bus = channel ? song.destination(channel, 'Synth') : 'Synth'
        const destination = bus && input(bus)
        if (target === destination) return
        if (target) voice.disconnect(target)
        if (destination) voice.connect(destination)
        target = destination
      },
      window() {
        windowGain(voice)
        windowGain(wet)
      },
      close() {
        voice.disconnect()
        wet.disconnect()
        host.stop()
      },
    }
  }

  function close() {
    if (closed) return
    closed = true
    for (const group of hosts.values()) group.close()
    hosts.clear()
    retireReaders()
    notes = undefined
  }

  function pump(now: number) {
    if (closed) return
    if (now >= stop) return close()
    const rack: Rack = song.constellation ?? {}
    const slots = Object.entries(rack)
    if (!slots.length && !hosts.size) return
    const needed = new Set<string>()
    const groups = new Map<number, Rack>()
    const modulators: Rack = {}
    let needsNotes = false
    const feeds = song.activeStripFeeds()
    const reaches = (from: Bus, to: Bus) => stripReaches(song.submix, feeds, from, to)
    const capture = slots.some(([id, s]) => s?.on && devices[id]?.capture?.(s.patch))
    for (const [id, slot] of slots) {
      if (!slot?.on) continue
      const device = devices[id]!
      if (device.kind === 'modulator') {
        if (device.sense) needed.add(slot.source + (slot.patch.beforeDry ? '/post' : '/mixer'))
        modulators[id] = slot
        needsNotes ||= !!slot.patch.noteSource
        continue
      }
      // A user's group or monitor can route the return back to its own
      // source. Reject only that rack edge, leaving the saved mixer untouched.
      if (device.kind === 'effect') {
        if (reaches('Grains', slot.source)) continue
        if (capture && reaches('Grains', 'Falls') && reaches('Synth', slot.source)) continue
        needed.add(slot.source + '/mixer')
      } else if (device.capture?.(slot.patch)) {
        if (reaches('Synth', 'Falls')) continue
        needed.add('Falls/mixer')
      }
      const channel = device.midi ? (slot.channel ?? 0) : 0
      if (channel && !score.channelAudible(channel)) continue
      needsNotes ||= !!channel
      const group: Rack = groups.get(channel) ?? {}
      group[id] = slot
      groups.set(channel, group)
    }
    for (const [channel, group] of hosts) {
      if (groups.has(channel)) continue
      group.close()
      hosts.delete(channel)
    }
    if (!groups.size) {
      retireReaders()
      notes = undefined
      return
    }
    if (needsNotes && notes?.version !== score.scheduleVersion)
      notes = readScore(score, Math.max(0, now - origin))
    const clock = Math.max(now, start)
    const elapsed = Math.max(0, clock - origin)
    const lap = score.lapNumber(elapsed)
    const length = score.length * score.bars
    const position =
      lap * length + (score.barNumber(elapsed) - 1) * score.length + score.generatorPosition(elapsed)
    const root = inMood(song.live).audioRoot * (song.receiver.tuning / standardA)
    const tick = 15 / score.tempo
    const swing = song.settings.audioSwing / 100
    const due = (step: number) => origin + (step + ((step % score.length) % 2) * swing) * tick
    const grid = needsNotes ? notes?.lap(lap) : undefined
    for (const [channel, group] of groups) {
      const graph = hosts.get(channel) ?? open(channel)
      hosts.set(channel, graph)
      graph.route()
      Object.assign(group, modulators)
      graph.host.update(group, position, root, score.tempo, grid)
    }
    retireReaders(needed)
    // Skip missed steps after a suspended tab. Repeated refills never queue
    // the same pulse twice, even when a very short pattern wraps mid-refill.
    next = Math.max(next, Math.floor(position))
    const end = Math.min(stop, mute)
    const until = Math.min(end, now + 0.08)
    while (due(next) < until - 1e-9) {
      const step = next++
      const time = due(step)
      const seconds = due(step + 1) - time
      const from = time < clock - 1e-9 ? (clock - time) / seconds : 0
      const to = Math.min(1, (end - time) / seconds)
      if (from >= to) continue
      const index = Math.floor(step / length)
      let attacks = needsNotes ? notes?.lap(index) : undefined
      if (attacks && (from || to < 1)) attacks = partialGrid(attacks, step, from, to)
      for (const [channel, group] of groups) {
        if (from && (!channel || !attacks?.channels.get(channel)?.length)) continue
        const { host } = hosts.get(channel)!
        if (attacks !== grid) host.update(group, position, root, score.tempo, attacks)
        host.pulse(step, Math.max(time, clock), seconds, root)
      }
    }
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
      for (const group of hosts.values()) group.window()
    },
  }
}
