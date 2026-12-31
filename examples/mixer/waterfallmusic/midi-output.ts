import { channelNumbers, type MidiEvent, type StepSequence } from '@waterfallmusic/sdk/sequence'
import { type LoopClock, songTime, soundingLap, soundingLaps } from '@waterfallmusic/sdk/loop-clock'

type Bytes = MidiEvent['bytes']
type Packet = { key: string; bytes: Bytes }
type State = Map<string, Bytes>
// origin + (lap + 1) * span and (origin + lap * span) + span can differ
// by a fraction of a sample. Classify both edges in the same window.
const epsilon = 1e-9
export interface MidiDestination {
  send(bytes: number[], at?: number): void
  clear?(): void
}
/** All three boundaries are absolute AudioContext seconds, including after a seek. */
export interface MidiClock {
  origin: number
  start: number
  end: number
  /** The part of the song that repeats. Without it the whole song does. */
  loop?: LoopClock | undefined
}

function apply(state: State, { key, bytes }: Packet) {
  if (bytes[0] >> 4 === 8) state.delete(key)
  else state.set(key, bytes)
}
function release(key: string, bytes: Bytes): Packet {
  return { key, bytes: [bytes[0] - 16, bytes[1], 0] }
}
const onLap = <T>(laps: T[], lap: number) => laps[Math.min(lap, laps.length - 1)]!
const timed = (e: MidiEvent) => e.voice !== undefined || !!e.automation
function packet(event: MidiEvent, id: number): Packet {
  const { voice, bytes } = event
  // Two identical pitches can belong to separate tracks. Include the lap
  // so a stalled tab can't mistake last bar's note for this bar's attack.
  const key =
    voice === undefined ? [bytes[0], bytes[0] >> 4 === 11 ? bytes[1] : ''].join(':') : id + '/' + voice
  return { key, bytes }
}

/** A dedicated, timestamped output. No DOM, MIDI permission or audio device
 * is required by the scheduler. The host supplies both clocks at each refill. */
export class MidiQueue {
  private heard: State = new Map()
  private future: { at: number; message: Packet }[] = []
  private planned: State = new Map()
  // When each sounding note was struck, on the audio clock.
  private struck = new Map<string, number>()
  private through = -Infinity
  private revision = -1
  private loopVersion = 0
  // One list per lap until every delayed note has come round. The last repeats.
  private events: MidiEvent[][] = []
  private lastTime = 0
  private timer?: ReturnType<typeof setTimeout>
  constructor(
    readonly port: MidiDestination,
    readonly score: StepSequence,
    public clock: MidiClock,
    private readonly channels: ReadonlySet<number>,
    private readonly failed?: (error: unknown) => void,
  ) {
    if (
      !Number.isFinite(clock.origin) ||
      !Number.isFinite(clock.start) ||
      clock.origin > clock.start ||
      !(clock.end > clock.start)
    )
      throw RangeError('Invalid MIDI clock')
    for (const channel of channels) score.channel(channel)
  }
  private delivered(message: Packet) {
    apply(this.heard, message)
    // Until delivery a queued release can still be cancelled by an edit.
    if (message.bytes[0] >> 4 === 8) this.struck.delete(message.key)
  }
  private settle(now: number) {
    let count = 0
    for (const event of this.future) {
      if (event.at > now) break
      if (!this.port.clear) this.port.send(event.message.bytes)
      this.delivered(event.message)
      count++
    }
    if (count) this.future.splice(0, count)
  }
  // Some Web MIDI implementations accept timestamps but cannot clear the
  // device queue. Keep future events local in that case so Stop is final.
  private wake = () => {
    delete this.timer
    try {
      this.settle(performance.now())
      this.wait()
    } catch (error) {
      if (this.failed) this.failed(error)
      else throw error
    }
  }
  private wait() {
    const next = this.future[0]
    if (!this.port.clear && next && this.timer === undefined)
      this.timer = setTimeout(this.wake, Math.max(0, next.at - performance.now()))
  }
  private cancel(now: number, before = now) {
    clearTimeout(this.timer)
    delete this.timer
    if (this.port.clear) this.settle(now)
    // Web MIDI clears the whole queue. Restore the messages the old
    // player still owns, at their original times in milliseconds.
    const keep = before > now ? this.future.filter(event => event.at < before - epsilon) : []
    if (this.port.clear && keep.length < this.future.length) {
      this.port.clear()
      for (const { message, at } of keep) this.port.send(message.bytes, at)
    }
    this.future = keep
    this.planned = new Map(this.heard)
    for (const { message } of keep) apply(this.planned, message)
    this.lastTime = keep.at(-1)?.at ?? now
  }
  /** The message that undoes one we sent. Channel setup returns to its fader. */
  private neutral(bytes: Bytes): Bytes | undefined {
    const [status, data, value] = bytes
    const type = status >> 4
    if (type === 9) return [status - 16, data, 0]
    if (type === 14) return data !== 0 || value !== 64 ? [status, 0, 64] : undefined
    if (type === 13) return data ? [status, 0] : undefined
    if (type !== 11) return
    const part = this.score.channel((status & 15) + 1)
    const rest =
      data === 7 ? part.volume : data === 10 ? part.pan : data === 11 ? part.expression : data === 74 ? 64 : 0
    return value === rest ? undefined : [status, data, rest]
  }
  private silence(bytes: Bytes) {
    const message = this.neutral(bytes)
    if (message) this.port.send(message)
  }
  /** Cancel pending attacks and release just the notes owned by this performance. */
  stop(now = performance.now()) {
    this.cancel(now)
    for (const bytes of this.heard.values()) this.silence(bytes)
    this.heard.clear()
    this.planned.clear()
    this.struck.clear()
    this.through = -Infinity
  }
  invalidate() {
    this.revision = -1
  }
  /** Disarm immediately, even between transport ticks. A hardware queue can
   * only be cleared as a whole, so restore the other channels at their
   * original timestamps. A local timer only needs its pending list filtered. */
  disarm(channel: number, now = performance.now()) {
    const matches = (bytes: Bytes) => (bytes[0] & 15) + 1 === channel
    if (this.port.clear) this.settle(now)
    const keep = this.future.filter(({ message }) => {
      if (!matches(message.bytes)) return true
      this.struck.delete(message.key)
      return false
    })
    if (this.port.clear && keep.length !== this.future.length) {
      this.port.clear()
      for (const { message, at } of keep) this.port.send(message.bytes, at)
    }
    this.future = keep
    this.events = this.events.map(lap => lap.filter(event => !matches(event.bytes)))
    for (const [key, bytes] of this.heard) {
      if (!matches(bytes)) continue
      this.silence(bytes)
      this.heard.delete(key)
      this.struck.delete(key)
    }
    for (const [key, bytes] of this.planned) if (matches(bytes)) this.planned.delete(key)
  }
  /** The bars of a cycle get other numbers when it becomes longer. A note that
   * is held across that edit is still the same note, struck at the same time.
   * So is one that is held over a jump between two equal bars. */
  private rename(desired: State, attacks: ReadonlyMap<string, number>) {
    for (const [key, bytes] of [...this.planned]) {
      const at = this.struck.get(key)
      if (at === undefined || bytes[0] >> 4 !== 9 || desired.has(key)) continue
      for (const [name, time] of attacks) {
        const next = desired.get(name)
        if (!next || this.planned.has(name) || Math.abs(time - at) > 1e-6) continue
        if (next[0] !== bytes[0] || next[1] !== bytes[1]) continue
        for (const state of [this.planned, this.heard]) if (state.delete(key)) state.set(name, bytes)
        for (const { message } of this.future) if (message.key === key) message.key = name
        break
      }
    }
  }
  private wire() {
    return this.score.laps(() => this.score.messages().filter(e => this.channels.has((e.bytes[0] & 15) + 1)))
  }
  schedule(seconds: number, now = performance.now(), change = seconds) {
    const { start, end, loop } = this.clock
    if (!Number.isFinite(seconds) || !Number.isFinite(now)) throw RangeError('Invalid MIDI time')
    if (seconds >= end) return this.stop(now)
    if (this.port.clear || this.through >= seconds) this.settle(now)
    const until = Math.min(end, seconds + 0.12)
    if (until < start) return
    const send = (message: Packet, time: number) => {
      const at = Math.max(this.lastTime, now + (time - seconds) * 1000)
      if (this.port.clear) this.port.send(message.bytes, at)
      else if (at <= now) this.port.send(message.bytes)
      this.lastTime = at
      apply(this.planned, message)
      if (at <= now) this.delivered(message)
      else this.future.push({ at, message })
    }
    // Bring the port to the state that the score has at this moment. Seek into
    // a held chord, silence a muted part, or replace a pending note. A
    // controller edit alone must leave sounding notes untouched.
    const settleOn = (events: MidiEvent[], id: number, base: number, phase: number, time: number) => {
      const desired: State = new Map()
      const attacks = new Map<string, number>()
      for (const event of events) {
        if (event.seconds > phase + epsilon) break
        const message = packet(event, id)
        apply(desired, message)
        if (event.bytes[0] >> 4 === 9) attacks.set(message.key, base + event.seconds)
      }
      this.rename(desired, attacks)
      for (const [key, bytes] of [...this.planned]) {
        const next = desired.get(key)
        if (bytes[0] >> 4 === 9 && (!next || next[0] !== bytes[0] || next[1] !== bytes[1]))
          send(release(key, bytes), time)
        else if (!next && bytes[0] >> 4 !== 9) {
          const rest = this.neutral(bytes)
          if (rest) send({ key, bytes: rest }, time)
        }
      }
      for (const [key, bytes] of desired) {
        const old = this.planned.get(key)
        if (!old || (bytes[0] >> 4 !== 9 && bytes.some((n, i) => n !== old[i]))) send({ key, bytes }, time)
      }
      for (const [key, at] of attacks) this.struck.set(key, at)
      for (const key of this.struck.keys()) if (!this.planned.has(key)) this.struck.delete(key)
    }
    const heard = soundingLap(this.clock, this.score, Math.max(start, change))
    if (
      this.through + epsilon < seconds ||
      this.revision !== this.score.scheduleVersion ||
      this.loopVersion !== (loop?.version ?? 0)
    ) {
      this.cancel(now, now + (change - seconds) * 1000)
      this.revision = this.score.scheduleVersion
      this.loopVersion = loop?.version ?? 0
      this.through = Math.max(start, change)
      const place = songTime(this.clock, this.score, this.through)
      this.events = this.score.currentLap(place, () => this.wire())
      const { id, lap, base } = heard
      settleOn(onLap(this.events, lap), id, base, this.score.patternTime(place), this.through)
    }
    if (until <= this.through) return this.wait()
    // Adjacent windows are (previous, next]. Include the old lap's final
    // release before a new lap's downbeat, even in a one-cell pattern.
    for (const { id, lap, base, from, to, opens, ends } of soundingLaps(
      this.clock,
      this.score,
      this.through,
      until,
    )) {
      // Lookahead past the loop end already belongs to a recall queued for it.
      const next = id > heard.id ? this.score.nextLap(() => this.wire()) : undefined
      const events = onLap(next ?? this.events, lap)
      // At a jump nothing of the last run may hang on. A note that was struck
      // before the loop start and lasts beyond it sounds from there.
      if (base + from >= end - epsilon) break
      if (opens && base + from > this.through + epsilon) settleOn(events, id, base, from, base + from)
      for (const event of events) {
        if (!timed(event) || (opens && event.seconds <= from + epsilon)) continue
        if (ends && event.seconds > to + epsilon) break
        const time = base + Math.min(to, event.seconds)
        if (time <= this.through + epsilon) continue
        if (time > until + epsilon) break
        const message = packet(event, id)
        // A note ending exactly at the cut keeps its own Lift. No attack
        // or controller at that edge belongs to the outgoing performance.
        if ((ends && event.seconds >= to - epsilon) || time >= end - epsilon) {
          if (event.bytes[0] >> 4 !== 8 || !this.planned.has(message.key)) continue
        }
        if (event.bytes[0] >> 4 === 9) this.struck.set(message.key, base + event.seconds)
        send(message, time)
      }
    }
    if (until === end) {
      for (const [key, bytes] of this.planned) if (bytes[0] >> 4 === 9) send(release(key, bytes), end)
    }
    this.through = until
    this.wait()
  }
}

/** Session-only port and channel grants. The project, script and automation
 * descriptions never contain port IDs or permission handles. */
export class MidiOutput extends EventTarget {
  private access?: MIDIAccess
  private port?: MIDIOutput
  private opening: MIDIOutput | undefined
  // An earlier open can succeed while a second select awaits the same port.
  // Keep it unarmed until that selection succeeds or drops its claim.
  private provisional: MIDIOutput | undefined
  private channels = new Set<number>()
  private queue?: MidiQueue
  private generation = 0
  private busy = false
  private problem = ''
  constructor(readonly score: StepSequence) {
    super()
  }
  get pending() {
    return this.busy
  }
  get hasAccess() {
    return !!this.access
  }
  get error() {
    return this.problem
  }
  get selected() {
    return this.port?.id
  }
  ports() {
    return Array.from(this.access?.outputs.values() ?? [])
      .filter(p => p.state === 'connected')
      .map(({ id, name }, i) => ({ id, name: name || 'Output ' + (i + 1) }))
  }
  describe() {
    return { connected: !!this.port, armed: channelNumbers.filter(n => this.channels.has(n)) }
  }
  private changed = () => this.dispatchEvent(new Event('change'))
  private sync = () => {
    if (
      this.port &&
      (this.port.state !== 'connected' || this.access?.outputs.get(this.port.id) !== this.port)
    ) {
      this.release()
      this.problem = 'MIDI output disconnected. Choose a port again.'
    }
    this.changed()
  }
  async connect(request = () => navigator.requestMIDIAccess({ sysex: false })) {
    this.disconnect()
    const ticket = ++this.generation
    this.busy = true
    this.changed()
    try {
      const access = await request()
      if (ticket !== this.generation) return
      this.access = access
      access.addEventListener('statechange', this.sync)
    } catch {
      if (ticket === this.generation)
        this.problem = 'MIDI output unavailable. Check browser support and permission.'
    } finally {
      if (ticket === this.generation) {
        this.busy = false
        this.changed()
      }
    }
  }
  async select(id?: string) {
    const port = id === undefined ? undefined : this.access?.outputs.get(id)
    if (id !== undefined && port?.state !== 'connected') throw RangeError('Unknown MIDI output')
    const ticket = ++this.generation
    this.release(port)
    this.problem = ''
    this.opening = port
    this.busy = !!port
    this.changed()
    if (!port) return
    try {
      await port.open()
      // An older request must not close the device a newer one is opening or using.
      if (ticket !== this.generation) {
        if (this.port === port) return
        if (this.opening === port) {
          this.provisional = port
          return
        }
      }
      if (
        ticket !== this.generation ||
        port.state !== 'connected' ||
        this.access?.outputs.get(port.id) !== port
      ) {
        if (this.provisional === port) this.provisional = undefined
        void port.close().catch(() => {})
        if (ticket === this.generation) this.problem = 'MIDI output disconnected.'
        return
      }
      this.provisional = undefined
      this.port = port
    } catch {
      if (ticket === this.generation) {
        this.releaseProvisional()
        this.problem = 'Could not open MIDI output.'
      }
    } finally {
      if (ticket === this.generation) {
        this.opening = undefined
        this.busy = false
        this.changed()
      }
    }
  }
  arm(channel: number, on: boolean) {
    this.score.channel(channel)
    if (!this.port) throw Error('Choose a MIDI output first')
    if (this.channels.has(channel) === on) return
    if (on) this.channels.add(channel)
    else this.channels.delete(channel)
    if (!this.channels.size) this.stop()
    else if (on) this.queue?.invalidate()
    else {
      try {
        this.queue?.disarm(channel)
      } catch {
        return this.failure()
      }
    }
    this.changed()
  }
  schedule(clock: MidiClock, seconds: number, now = performance.now(), change = seconds) {
    if (!this.port || !this.channels.size) return
    try {
      if (!this.queue) this.queue = new MidiQueue(this.port, this.score, clock, this.channels, this.failure)
      const old = this.queue.clock
      if (
        old.start !== clock.start ||
        old.end !== clock.end ||
        old.origin !== clock.origin ||
        old.loop !== clock.loop
      ) {
        // Stop and seek discard the queue. A change to the running clock
        // keeps its held notes and books their releases at the new tempo.
        this.queue.clock = clock
        this.queue.invalidate()
      }
      this.queue.schedule(seconds, now, change)
    } catch {
      this.failure()
    }
  }
  private failure = () => {
    this.release()
    this.problem = 'MIDI output failed. Choose a port again.'
    this.changed()
  }
  stop() {
    const queue = this.queue
    delete this.queue
    // A physical unplug can invalidate both clear and send immediately.
    try {
      queue?.stop()
    } catch {
      this.problem = 'Could not release the disconnected MIDI output.'
    }
  }
  private releaseProvisional() {
    const pending = this.provisional
    this.provisional = undefined
    if (pending) void pending.close().catch(() => {})
  }
  private release(next?: MIDIOutput) {
    if (this.provisional !== next) this.releaseProvisional()
    this.stop()
    this.channels.clear()
    if (this.port) void this.port.close().catch(() => {})
    delete this.port
  }
  disconnect() {
    this.generation++
    this.opening = undefined
    this.access?.removeEventListener('statechange', this.sync)
    delete this.access
    this.release()
    this.busy = false
    this.problem = ''
    this.changed()
  }
}
