import { apolloReels, apolloTapes, genesisReel, startingReel, type ApolloDesign } from '@waterfallsim/studio/scene/apollo-design'
import { apolloChannel } from '@waterfallsim/studio/scene/apollo-channel'
import { apolloShelf } from '@waterfallsim/studio/scene/apollo-library'
import { fadeOut } from '@waterfallsim/sdk/audio/nodes'
import type { VoiceBuilder, VoiceReading } from '@waterfallsim/studio/scene/voice'

type Selection = { reel: number; call: number; scan: boolean }
type Segment = Selection & { offset: number; end: number }
type Transmission = Segment & {
  at: number
  until: number
  source: AudioBufferSourceNode
  envelope: GainNode
}
type Cue = { segment: Segment; delay: number }
type Peer = { selection: Selection; resume: (at: number) => Cue }
export interface ApolloFrame extends VoiceReading {
  reel: number
  call: number
  position: number
  status: 'loading' | 'receiving' | 'gap' | 'retry'
  wait: number
  samples: Float32Array
  peak: number
}

function selection(s: ApolloDesign): Selection {
  return {
    reel: startingReel(s),
    call: Math.round(s.audioApolloCall),
    scan: s.audioApolloScan >= .5,
  }
}
function same(a: Selection, b: Selection) {
  return a.reel === b.reel && a.call === b.call && a.scan === b.scan
}

export function segment({ reel, call, scan }: Selection): Segment {
  const tape = apolloTapes[reel]!
  const mark = tape.calls[call]!
  return { reel, call, scan, offset: mark.start, end: scan ? mark.stop : tape.duration }
}

export function following({ reel, call, scan }: Selection) {
  const next = reel === genesisReel ? reel : (reel + 1) % apolloReels.length
  return segment(scan && call < apolloTapes[reel]!.calls.length - 1
    ? { reel, call: call + 1, scan }
    : { reel: next, call: 0, scan })
}

// Move only an automatic start, at most one fifth of the distance to
// the beat. There is no clock input to playbackRate or the recorded gaps.
export function nudge(at: number, ms: number, beat: number, period: number) {
  if (!ms || !period) return at
  // At 120 BPM the beats are 500 ms apart. A start 100 ms late moves back 20 ms if
  // the budget allows. Exactly halfway, round picks the later beat. A 24 ms budget
  // moves 250 ms to 274 ms.
  const target = beat + Math.round((at - beat) / period) * period
  return at + Math.max(-ms / 1000, Math.min(ms / 1000, .2 * (target - at)))
}

function stop(run: Transmission | undefined, now: number) {
  if (!run || run.until <= now) return
  const silent = fadeOut(run.envelope.gain, now)
  run.source.stop(run.at >= now ? now : silent)
}

export function apolloRadio(): VoiceBuilder {
  const shelf = apolloShelf()
  const peers = new Set<Peer>()
  return (nodes, destination) => {
    const { ctx } = nodes
    const radio = apolloChannel(nodes, destination)
    let active: Transmission | undefined
    let queued: Transmission | undefined
    let request: ReturnType<typeof shelf.borrow> | undefined
    let decoded: AudioBuffer | undefined
    let loaded = -1
    let ready: Promise<void> | undefined
    let retry = 0
    let readAfter = 0
    let closed = false
    let paused: Cue | undefined
    let saved: Selection | undefined
    let gap = 0
    let assist = 0
    let next: Segment
    let start = 0
    let beat = 0
    let period = 0
    let peer: Peer | undefined

    function advance(now: number) {
      if (queued && now >= queued.at) {
        active = queued
        queued = undefined
      }
    }
    function due() {
      if (!active) return start
      const at = active.until + gap
      return Math.max(active.until, nudge(at, assist, beat, period))
    }
    // Preserve a point inside a conversation, or the remaining quiet
    // interval. An incoming matching deck joins on this same sample clock.
    function resume(at: number): Cue {
      const run = queued && at >= queued.at ? queued : active
      if (run && run.until > at) return {
        segment: { reel: run.reel, scan: run.scan, call: run.call, end: run.end,
          offset: run.offset + Math.max(0, at - run.at) },
        delay: Math.max(0, run.at - at),
      }
      return { segment: queued ? segment(queued) : next, delay: Math.max(0, (queued?.at ?? due()) - at) }
    }
    function join(now: number) {
      // Anchor to a whole 10 ms interval from the original source's start.
      // This is an integer number of samples at 16, 24, 44.1, 48 and 96 kHz.
      // Fractional decoded offsets otherwise round differently across decks.
      if (!active || active.at >= now) return resume(now)
      // The ceiling buys 20 to 30 ms of lead. Rounding the distance from active.at
      // keeps the second deck on the first deck's sample grid even when the
      // original start falls between absolute 10 ms marks.
      const at = active.at + Math.ceil((now + .02 - active.at) * 100) / 100
      const cue = resume(at)
      cue.delay += at - now
      return cue
    }
    function dropRead() {
      request?.release()
      request = undefined
      decoded = undefined
      loaded = -1
      retry = 0
      ready = undefined
    }
    function tune(cue: Cue) {
      const now = ctx.currentTime
      stop(active, now)
      stop(queued, now)
      active = queued = undefined
      next = cue.segment
      start = now + cue.delay
      if (loaded !== next.reel) dropRead()
    }
    function load(reel: number) {
      dropRead()
      const item = shelf.borrow(reel)
      request = item
      loaded = reel
      // Coalesce rapid reel modulation. A cold launch starts immediately.
      readAfter = ctx.currentTime + .16
      ready = item.ready.then(buffer => {
        if (request !== item) return
        decoded = buffer
        schedule(ctx.currentTime + .008, ctx.currentTime + .14)
      }, () => {
        if (request === item) retry = ctx.currentTime + 6
      })
    }
    function schedule(now: number, horizon: number) {
      if (!peer || closed) return
      advance(ctx.currentTime)
      if (queued) return
      const at = due()
      if (at > horizon + 6) return
      if (loaded !== next.reel || (retry && retry <= now)) {
        if (now >= readAfter) load(next.reel)
        return
      }
      if (!decoded || at > horizon) return
      const when = Math.max(now, at)
      const duration = next.end - next.offset
      const until = when + duration
      const source = nodes.track(ctx.createBufferSource())
      const envelope = nodes.gain(0)
      // Each ramp takes at most a third of the cut. A 90 ms fragment therefore
      // spends 30 ms at full gain between two 30 ms fades.
      const ramp = Math.min(.045, duration / 3)
      envelope.gain.setValueAtTime(0, when)
      envelope.gain.linearRampToValueAtTime(1, when + ramp)
      envelope.gain.setValueAtTime(1, until - ramp)
      envelope.gain.linearRampToValueAtTime(0, until)
      source.buffer = decoded
      source.connect(envelope).connect(radio.input)
      source.onended = () => envelope.disconnect()
      source.start(when, next.offset, duration)
      const run = { ...next, source, envelope, at: when, until }
      if (active) queued = run
      else active = run
      next = following(next)
    }
    function silence() {
      if (!peer) return
      const now = ctx.currentTime
      paused = resume(now)
      peers.delete(peer)
      peer = undefined
      stop(active, now)
      stop(queued, now)
      active = queued = undefined
      radio.mute()
      dropRead()
      readAfter = period = 0
    }
    function currentCall(run: Transmission, now: number) {
      if (run.scan) return run.call
      const position = run.offset + Math.max(0, now - run.at)
      return apolloTapes[run.reel]!.calls.findLastIndex(mark => mark.start <= position)
    }
    return {
      update(s) {
        if (closed) return
        if (!s.audioApollo) return silence()
        radio.update(s)
        gap = s.audioApolloGap
        assist = s.audioApolloNudge
        const changed = !saved || saved.reel !== startingReel(s)
          || saved.call !== Math.round(s.audioApolloCall) || saved.scan !== (s.audioApolloScan >= .5)
        if (peer && !changed) return
        const selected = selection(s)
        saved = selected
        let cue: Cue = { segment: segment(selected), delay: 0 }
        if (!peer) {
          if (paused && !changed) cue = paused
          else {
            for (const other of peers) if (same(selected, other.selection)) {
              cue = other.resume(ctx.currentTime)
              break
            }
          }
          paused = undefined
          peer = { selection: selected, resume: join }
          peers.add(peer)
        } else {
          if (peer.selection.scan !== selected.scan && active &&
            peer.selection.reel === selected.reel && peer.selection.call === selected.call) {
            cue.segment = segment({ reel: active.reel, call: currentCall(active, ctx.currentTime), scan: selected.scan })
          }
          peer.selection = selected
        }
        tune(cue)
        schedule(ctx.currentTime + .008, ctx.currentTime + .14)
      },
      schedule(_s, now, horizon) { schedule(now, horizon) },
      pulse(_s, step, when, duration) {
        if (step % 2 === 0) {
          // Even steps stay on the straight grid. Step 2 is two sixteenths past
          // the beat at any swing setting.
          beat = when - step % 4 * duration
          period = 4 * duration
        }
      },
      // Tapping a saved entry point a second time is a transient seek.
      play(index) {
        if (!peer || !Number.isInteger(index) || index < 0 || index >= apolloTapes.length * 6) return
        const reel = Math.floor(index / 6)
        if ((reel === genesisReel) !== (peer.selection.reel === genesisReel)) return
        tune({ segment: segment({ reel, call: index % 6, scan: peer.selection.scan }), delay: 0 })
        schedule(ctx.currentTime + .008, ctx.currentTime + .14)
      },
      read(): ApolloFrame | undefined {
        if (!peer) return
        const time = ctx.currentTime
        advance(time)
        const position = active ? Math.min(active.end, active.offset + Math.max(0, time - active.at)) : next.offset
        const live = active && time >= active.at && time < active.until
        const wait = active && time < active.at ? 0 : Math.max(0, (queued?.at ?? due()) - time)
        return {
          time, position, reel: active?.reel ?? next.reel, call: active ? currentCall(active, time) : next.call,
          status: live ? 'receiving' : retry ? 'retry' : wait > 0 ? 'gap' : 'loading',
          wait, ...radio.read(),
        }
      },
      get ready() { return ready },
      silence,
      close() {
        if (closed) return
        silence()
        closed = true
        radio.close()
        if (!peers.size) shelf.clear()
      },
    }
  }
}
