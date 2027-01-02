// Reference listener for score and playback timing tests. The test clock
// stores events in memory so the rendered audio can be checked independently.
// This fixture is never installed with the SDK or loaded by WaterfallMusic.
import { sharedModules } from '../music-dsp.mjs'
const {
  clock: { songTime, soundingLap, soundingLaps },
} = await sharedModules('score-clock.mjs', { clock: 'loop-clock' })

// origin + (lap + 1) * span and (origin + lap * span) + span can differ
// by a fraction of a sample. Classify both edges in the same window.
const epsilon = 1e-9
function apply(state, { key, bytes }) {
  if (bytes[0] >> 4 === 8) state.delete(key)
  else state.set(key, bytes)
}
function release(key, bytes) {
  return { key, bytes: [bytes[0] - 16, bytes[1], 0] }
}
const onLap = (laps, lap) => laps[Math.min(lap, laps.length - 1)]
function packet(event, id) {
  const { voice, bytes } = event
  // Two identical pitches can belong to separate tracks. Include the lap
  // so a stalled tab can't mistake last bar's note for this bar's attack.
  return { key: id + '/' + voice, bytes }
}

export class MidiQueue {
  heard = new Map()
  future = []
  planned = new Map()
  // When each sounding note was struck, on the audio clock.
  struck = new Map()
  through = -Infinity
  revision = -1
  loopVersion = 0
  // One list per lap until every delayed note has come round. The last repeats.
  events = []
  lastTime = 0
  constructor(listener, score, clock, channels) {
    Object.assign(this, { listener, score, clock, channels })
  }
  delivered(message) {
    apply(this.heard, message)
    // Until delivery a queued release can still be cancelled by an edit.
    if (message.bytes[0] >> 4 === 8) this.struck.delete(message.key)
  }
  settle(now) {
    let count = 0
    for (const event of this.future) {
      if (event.at > now) break
      this.delivered(event.message)
      count++
    }
    if (count) this.future.splice(0, count)
  }
  cancel(now, before = now) {
    this.settle(now)
    // Keep events due before the handover at their original times.
    const keep = before > now ? this.future.filter((event) => event.at < before - epsilon) : []
    if (keep.length < this.future.length) {
      this.listener.clear()
      for (const { message, at } of keep) this.listener.send(message.bytes, at)
    }
    this.future = keep
    this.planned = new Map(this.heard)
    for (const { message } of keep) apply(this.planned, message)
    this.lastTime = keep.at(-1)?.at ?? now
  }
  /** Cancel pending attacks and release just the notes owned by this performance. */
  stop(now = performance.now()) {
    this.cancel(now)
    for (const [key, bytes] of this.heard) this.listener.send(release(key, bytes).bytes)
    this.heard.clear()
    this.planned.clear()
    this.struck.clear()
    this.through = -Infinity
  }
  /** The bars of a cycle get other numbers when it becomes longer. A note that
   * is held across that edit is still the same note, struck at the same time.
   * So is one that is held over a jump between two equal bars. */
  rename(desired, attacks) {
    for (const [key, bytes] of [...this.planned]) {
      const at = this.struck.get(key)
      if (at === undefined || desired.has(key)) continue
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
  wire() {
    return this.score.laps(() =>
      this.score.messages().filter((e) => e.voice !== undefined && this.channels.has((e.bytes[0] & 15) + 1)),
    )
  }
  schedule(seconds, now = performance.now(), change = seconds) {
    const { start, end, loop } = this.clock
    if (seconds >= end) return this.stop(now)
    this.settle(now)
    const until = Math.min(end, seconds + 0.12)
    if (until < start) return
    const send = (message, time) => {
      const at = Math.max(this.lastTime, now + (time - seconds) * 1000)
      this.listener.send(message.bytes, at)
      this.lastTime = at
      apply(this.planned, message)
      if (at <= now) this.delivered(message)
      else this.future.push({ at, message })
    }
    // Bring the listener to the state that the score has at this moment. Seek into
    // a held chord, silence a muted part, or replace a pending note. A
    // fader edit alone must leave sounding notes untouched.
    const settleOn = (events, id, base, phase, time) => {
      const desired = new Map()
      const attacks = new Map()
      for (const event of events) {
        if (event.seconds > phase + epsilon) break
        const message = packet(event, id)
        apply(desired, message)
        if (event.bytes[0] >> 4 === 9) attacks.set(message.key, base + event.seconds)
      }
      this.rename(desired, attacks)
      for (const [key, bytes] of [...this.planned]) {
        const next = desired.get(key)
        if (!next || next[0] !== bytes[0] || next[1] !== bytes[1])
          send(release(key, bytes), time)
      }
      for (const [key, bytes] of desired) {
        const old = this.planned.get(key)
        if (!old) send({ key, bytes }, time)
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
        if (opens && event.seconds <= from + epsilon) continue
        if (ends && event.seconds > to + epsilon) break
        const time = base + Math.min(to, event.seconds)
        if (time <= this.through + epsilon) continue
        if (time > until + epsilon) break
        const message = packet(event, id)
        // A release belongs to the lap ending at a cut. An attack belongs to the next.
        if ((ends && event.seconds >= to - epsilon) || time >= end - epsilon) {
          if (event.bytes[0] >> 4 !== 8 || !this.planned.has(message.key)) continue
        }
        if (event.bytes[0] >> 4 === 9) this.struck.set(message.key, base + event.seconds)
        send(message, time)
      }
    }
    if (until === end) {
      for (const [key, bytes] of this.planned) send(release(key, bytes), end)
    }
    this.through = until
  }
}
