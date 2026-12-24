import { recordingShelf } from './recording-shelf'
import { scripture, scriptureCuts, scripturePool, type ScriptureDesign } from './scripture-design'
import { hold } from './audio-nodes'
import { scriptureDelay } from './scripture-delay'
import type { VoiceBuilder, VoiceNodes, VoiceReading } from './voice'

export interface ScriptureFrame extends VoiceReading {
  cut: number
  next: number
  /** Both times are in the original recording, independent of playback speed. */
  position: number
  duration: number
  rate: number
  pan: number
  status: 'loading' | 'speaking' | 'gap' | 'retry' | 'waiting' | 'done' | 'delay'
  wait: number
  samples: Float32Array
  peak: number
  bloom: number
  /** Audio seconds relative to the final word. Negative during speech. */
  elapsed?: number
}

interface Phrase {
  cut: number
  seed: number
  scatter: number
  swing: number
}
type Cue = {
  phrase: Phrase
  offset: number
  delay: number
  /** No finite deadline means nothing should be scheduled or fetched. */
  idle?: 'waiting' | 'done'
  gap?: boolean
  lead?: number
}
type Peer = { cut: number; collection: number; mode: number; lead: number; join: () => Cue }
type Playing = { source: AudioBufferSourceNode; gain: AudioParam; pan: AudioParam }
interface Run {
  phrase: Phrase
  at: number
  until: number
  offset: number
  rate: number
  playing?: Playing
}

// Keep the random walk with the phrase so a matching second deck can
// follow it without advancing the first deck's random state.
function step(seed: number) {
  return (Math.imul(seed, 1664525) + 1013904223) >>> 0
}
function phrase(cut: number, seed: number, first = false): Phrase {
  const position = step(seed)
  const pause = step(position)
  return { cut, seed: pause, scatter: first ? 0 : position / 2147483648 - 1, swing: pause / 2147483648 - 1 }
}

export function nextPhrase(pool: readonly number[], previous: Phrase) {
  const seed = step(previous.seed)
  const skip = pool.length > 1 ? pool.indexOf(previous.cut) : -1
  const index = Math.floor(seed / 4294967296 * (pool.length - Number(skip >= 0)))
  return phrase(pool[skip >= 0 && index >= skip ? index + 1 : index] ?? previous.cut, seed)
}

export function phraseGap(s: ScriptureDesign, swing: number) {
  return s.audioScriptureGap * (1 + swing * s.audioScriptureJitter / 100)
}

export function phrasePan(s: ScriptureDesign, scatter: number) {
  const axis = s.audioScripturePan / 100
  return axis + (1 - Math.abs(axis)) * scatter * s.audioScriptureSpread / 100
}

function position(run: Run, now: number) {
  return run.offset + Math.max(0, Math.min(run.until, now) - run.at) * run.rate
}

function stop(run: Run | undefined, now: number) {
  if (!run?.playing || run.until <= now) return
  const { gain, source } = run.playing
  hold(gain, now)
  gain.linearRampToValueAtTime(0, now + .012)
  source.stop(run.at >= now ? now : now + .014)
}

function retime(run: Run, at: number, rate: number) {
  if (!run.playing || run.until <= at) return
  const offset = position(run, at)
  const remaining = (run.until - Math.max(at, run.at)) * run.rate / rate
  run.offset = offset
  run.at = Math.max(at, run.at)
  run.rate = rate
  run.until = run.at + remaining
  run.playing.source.playbackRate.setValueAtTime(rate, run.at)
}

// The archive already has shaped endpoints. Only the seek and resume
// boundaries need an extra ramp. Natural ends play through every sample.
function speak(nodes: VoiceNodes, wet: GainNode, dry: GainNode, buffer: AudioBuffer,
  cue: Cue, s: ScriptureDesign, at: number, rate: number): Run {
  const source = nodes.track(nodes.ctx.createBufferSource())
  source.buffer = buffer
  source.playbackRate.value = rate
  const envelope = nodes.gain(0)
  envelope.gain.setValueAtTime(0, at)
  const duration = Math.min(buffer.duration, scriptureCuts[cue.phrase.cut]?.seconds ?? buffer.duration)
  const offset = Math.min(cue.offset, Math.max(0, duration - .001))
  const until = at + (duration - offset) / rate
  envelope.gain.linearRampToValueAtTime(1, Math.min(until, at + .006))
  const pan = nodes.pan(phrasePan(s, cue.phrase.scatter))
  source.connect(envelope)
  envelope.connect(pan).connect(dry)
  envelope.connect(wet)
  const run: Run = {
    phrase: cue.phrase, at, until, offset, rate,
    playing: { source, pan: pan.pan, gain: envelope.gain },
  }
  source.onended = () => {
    source.onended = null
    delete run.playing
    source.disconnect()
    envelope.disconnect()
    pan.disconnect()
  }
  source.start(at, offset)
  return run
}

export function scriptureVoice(random = Math.random): VoiceBuilder {
  const shelf = recordingShelf('scripture', scriptureCuts, 44100)
  const peers = new Set<Peer>()
  return (nodes, destination) => {
    const { ctx } = nodes
    const output = nodes.gain(0)
    output.connect(destination)
    const delay = scriptureDelay(nodes, output)
    let settings = scripture.defaults
    let meter: AnalyserNode | undefined
    let samples: Float32Array<ArrayBuffer>
    let request: ReturnType<typeof shelf.borrow> | undefined
    let buffer: AudioBuffer | undefined
    let ready: Promise<void> | undefined
    let retry = 0
    let active: Run | undefined
    let queued: Run | undefined
    let opening = 0
    let openingGap = false
    let next: Cue
    let rate = 1
    let pause = 0
    let lastTime = -1
    let closed = false
    let paused: Cue | undefined
    let high = false
    const peer: Peer = { cut: -1, collection: -1, mode: 0, lead: 0, join }
    let pool = scripturePool(0)

    function advance(now: number) {
      if (queued && now >= queued.at) {
        active = queued
        queued = undefined
        pause = phraseGap(settings, active.phrase.swing)
      }
    }
    function due() {
      if (next.idle) return Infinity
      return active ? active.until + pause : opening
    }
    function resume(now: number): Cue {
      const run = queued && now >= queued.at ? queued : active
      if (run && now < run.until) return {
        phrase: run.phrase, offset: position(run, now), delay: Math.max(0, run.at - now), gap: openingGap,
      }
      if (next.idle) return next
      if (queued && now < queued.at) return { phrase: queued.phrase, offset: 0, delay: queued.at - now, gap: true }
      return { ...next, gap: !!run || openingGap, delay: Math.max(0, (run ? run.until + phraseGap(settings, run.phrase.swing) : opening) - now) }
    }
    function join() {
      const now = ctx.currentTime
      advance(now)
      if (!active || active.at >= now || active.until <= now) return resume(now)
      // Align the new source to the existing origin. Ten milliseconds
      // spans whole samples in both the 44.1 kHz archive and the usual
      // output rates. An arbitrary join can round the two decks apart.
      const at = active.at + Math.ceil((now + .02 - active.at) * 100) / 100
      const cue = resume(at)
      cue.delay += at - now
      return cue
    }
    function release() {
      request?.release()
      request = undefined
      buffer = undefined
      ready = undefined
      retry = 0
    }
    function cancel() {
      stop(active, ctx.currentTime)
      stop(queued, ctx.currentTime)
      active = queued = undefined
      delay.clear()
      release()
    }
    function cue(phrase: Phrase): Cue {
      return { phrase, offset: 0, delay: 0 }
    }
    function select(index: number) {
      return cue(phrase(index, Math.floor(random() * 4294967296), true))
    }
    function automatic() {
      const first = select(pool.includes(peer.cut) ? peer.cut : pool[0] ?? 0)
      if (peer.mode === 2) first.idle = 'waiting'
      else first.delay = first.lead = peer.lead
      return first
    }

    function following(last: Phrase): Cue {
      if (!peer.mode) return cue(nextPhrase(pool, last))
      return { ...cue(last), idle: peer.mode === 2 ? 'waiting' : 'done' }
    }

    function start(first: Cue) {
      cancel()
      next = first
      opening = ctx.currentTime + first.delay
      openingGap = !!first.gap
      schedule()
    }
    function load() {
      release()
      const read = shelf.borrow(next.phrase.cut)
      request = read
      ready = read.ready.then(decoded => {
        if (read !== request) return
        buffer = decoded
        schedule()
      }, () => {
        if (read === request) retry = ctx.currentTime + 5
      })
    }
    function schedule(now = ctx.currentTime + .008, horizon = now + .14) {
      if (closed || !peers.has(peer)) return
      advance(ctx.currentTime)
      if (queued || next.idle) return
      const at = due()
      if (at > horizon + 1.5 || retry > now) return
      if (!request || retry) return load()
      if (!buffer || at > horizon) return
      const run = speak(nodes, delay.input, output, buffer, next, settings, Math.max(now, at), rate)
      if (active) queued = run
      else {
        active = run
        pause = phraseGap(settings, run.phrase.swing)
      }
      next = following(run.phrase)
      release()
      delay.update(settings, active, queued, true)
    }
    function silence() {
      if (!peers.delete(peer)) return
      paused = resume(ctx.currentTime)
      cancel()
      nodes.set(output.gain, 0, .005)
    }
    return {
      update(s, sceneTime) {
        if (closed) return
        if (!s.audioScripture) return silence()
        const now = ctx.currentTime
        advance(now)
        settings = s
        const cut = Math.round(s.audioScriptureCut)
        const collection = Math.round(s.audioScriptureCollection)
        const speed = 2 ** (s.audioScripturePitch / 12)
        const mode = Math.round(s.audioScriptureMode)
        const modeChanged = mode !== peer.mode
        const seek = sceneTime < lastTime
        const fire = s.audioScriptureCue >= 50 && (!high || seek)
        high = s.audioScriptureCue >= 50
        const changed = cut !== peer.cut || collection !== peer.collection
        peer.mode = mode
        peer.lead = s.audioScriptureLead
        lastTime = sceneTime
        nodes.set(output.gain, s.audioScripture * .0075, .012)
        const running = peers.has(peer)
        if (changed) {
          pool = scripturePool(collection, cut)
          peer.cut = cut
          peer.collection = collection
        }
        const pitch = speed !== rate
        rate = speed
        const busy = active && active.at <= now && now < active.until
        // A mapped trigger never swallows the end of a sentence. Continuous
        // playback keeps its original seek-on-selection behaviour. In On cue,
        // scrolling the library changes only what the next trigger will play.
        const launch = fire && !busy
        const choose = changed && !(mode === 2 && busy)
        if (!running || seek || choose || launch || (modeChanged && !busy)) {
          let first = changed || seek || modeChanged ? undefined : paused
          if (!running && !first) {
            for (const other of peers) if (other.cut === cut && other.collection === collection
              && other.mode === mode && other.lead === peer.lead) {
              first = other.join()
              break
            }
          }
          paused = undefined
          peers.add(peer)
          if (launch) start(select(pool.includes(cut) ? cut : pool[0] ?? 0))
          else start(first ?? automatic())
          return
        }
        if (!active && next.lead !== undefined && next.lead !== peer.lead) {
          opening += peer.lead - next.lead
          next.lead = peer.lead
          schedule()
        }
        const gap = active ? phraseGap(s, active.phrase.swing) : 0
        const move = !!queued && (pitch || gap !== pause || modeChanged)
        if (move && queued) {
          stop(queued, now)
          next = cue(queued.phrase)
          queued = undefined
        }
        if (modeChanged && active) {
          release()
          next = following(active.phrase)
        }
        pause = gap
        if (pitch && active) retime(active, now, rate)
        if (active?.playing) nodes.set(active.playing.pan, phrasePan(s, active.phrase.scatter), .02)
        if (queued?.playing) nodes.set(queued.playing.pan, phrasePan(s, queued.phrase.scatter), .02)
        delay.update(s, active, queued, move || pitch)
        if (move) schedule()
      },
      schedule(_s, now, horizon) { schedule(now, horizon) },
      play(index) {
        if (!peers.has(peer) || !Number.isInteger(index) || !scriptureCuts[index]) return
        start(select(index))
      },
      get ready() { return ready },
      read(): ScriptureFrame | undefined {
        if (!peers.has(peer)) return
        if (!meter) {
          meter = ctx.createAnalyser()
          meter.fftSize = 2048
          samples = new Float32Array(meter.fftSize)
          output.connect(meter)
        }
        meter.getFloatTimeDomainData(samples)
        let peak = 0
        for (const x of samples) peak = Math.max(peak, Math.abs(x))
        const time = ctx.currentTime
        advance(time)
        const phrase = active?.phrase ?? next.phrase
        const cut = phrase.cut
        const duration = scriptureCuts[cut]?.seconds ?? 0
        const live = active && time >= active.at && time < active.until
        const delayed = active ? time < active.at : !next.idle && time < opening
        const wait = retry ? Math.max(0, retry - time)
          : delayed ? (active?.at ?? opening) - time
          : live || next.idle ? 0 : Math.max(0, (queued?.at ?? due()) - time)
        return {
          cut, next: queued?.phrase.cut ?? next.phrase.cut, time, rate, duration,
          position: active ? Math.min(duration, position(active, time)) : next.offset,
          pan: phrasePan(settings, phrase.scatter), wait, samples, peak,
          bloom: delay.bloom(active, time),
          ...(active && { elapsed: time - active.until }),
          status: live ? 'speaking' : retry ? 'retry' : delayed ? (openingGap ? 'gap' : 'delay')
            : next.idle ?? (wait ? 'gap' : 'loading'),
        }
      },
      silence,
      close() {
        if (closed) return
        closed = true
        silence()
        delay.clear(true)
        output.disconnect()
        meter?.disconnect()
        if (!peers.size) shelf.clear()
      },
    }
  }
}
