import { recordingShelf } from '@waterfallsim/studio/scene/recording-shelf'
import { inTime, scripture, scriptureCuts, scripturePool, timedEchoes, type ScriptureDesign, type ScriptureScene } from '@waterfallsim/studio/scene/scripture-design'
import { fadeOut } from '@waterfallsim/sdk/audio/nodes'
import { scriptureDelay } from '@waterfallsim/studio/scene/scripture-delay'
import { nextPhrase, phrase, phraseGap, phrasePan, startingPhrase, type Phrase } from '@waterfallsim/studio/scene/scripture-phrase'
import { timedReader, type ScriptureScore, type TimedStart } from '@waterfallsim/studio/scene/scripture-timing'
import type { VoiceBuilder, VoiceNodes, VoiceReading } from '@waterfallsim/studio/scene/voice'
export { nextPhrase, phraseBars, phraseGap, phrasePan, startingPhrase } from '@waterfallsim/studio/scene/scripture-phrase'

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
  /** In time: the line over its bars, with the present moment. */
  score?: ScriptureScore | undefined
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
type Peer = { cut: number; collection: number; mode: number; lead: number; join: () => Cue
  /** Everything that places the words In time, or nothing in Free. */
  timing: string; meet: () => TimedStart | undefined }
type Playing = { source: AudioBufferSourceNode; gain: AudioParam; pan: AudioParam }
interface Run {
  phrase: Phrase
  at: number
  until: number
  offset: number
  rate: number
  playing?: Playing
}

function position(run: Run, now: number) {
  return run.offset + Math.max(0, Math.min(run.until, now) - run.at) * run.rate
}

function stop(run: Run | undefined, now: number) {
  if (!run?.playing || run.until <= now) return
  const { gain, source } = run.playing
  const silent = fadeOut(gain, now)
  source.stop(run.at >= now ? now : silent)
}

function retime(run: Run, at: number, rate: number) {
  if (!run.playing || run.until <= at) return
  const offset = position(run, at)
  // Unplayed recording seconds = wall time left × old speed. Divide by the new
  // speed to get the new duration. One second left at 1.5× becomes two at .75×.
  // For a queued start the wait consumes no recording.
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

// Two decks can say the same line together only if it falls the same way.
function timingOf(s: ScriptureScene) {
  return [s.audioTempo, s.audioSwing, s.audioScripturePitch, s.audioScriptureLand, s.audioScriptureCadence,
    s.audioScripturePull, s.audioScriptureTurns, s.scriptureWords].join()
}

export function scriptureVoice(random = Math.random): VoiceBuilder {
  const shelf = recordingShelf('scripture', scriptureCuts, 44100)
  const peers = new Set<Peer>()
  return (nodes, destination, clock) => {
    const { ctx } = nodes
    const output = nodes.gain(0)
    output.connect(destination)
    const delay = scriptureDelay(nodes, output)
    let settings: ScriptureScene = { ...scripture.defaults, audioTempo: 96, audioSwing: 0 }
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
    const peer: Peer = { cut: -1, collection: -1, mode: 0, lead: 0, join, timing: '', meet: () => reader?.join() }
    let reader: ReturnType<typeof timedReader> | undefined
    let launches = 0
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
      // At 1×, 490 ms spans 21,609 archive samples and 23,520 output frames at 48
      // kHz. Subtracting two copies of a 44.1 kHz test signal (3.1 and 4.1 kHz
      // tones) in Chrome left a peak below 10⁻⁶ at 490 ms and .187 at 483.777 ms.
      // Pitch shifts also scale the archive offset, so cancellation depends on
      // rate.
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
    // In time, the first reading and every cue draw their changes in the same
    // order each time a scene is opened.
    function follow(now: number, s: ScriptureScene, change: { running: boolean; restart: boolean; changed: boolean; fire: boolean; mode: boolean }) {
      reader ??= timedReader(nodes, output, delay.input, clock!, shelf, (active, queued) =>
        delay.update(timedEchoes(settings), active, queued, true))
      reader.tune(s, pool, peer.mode)
      const busy = reader.busy(now)
      const launch = change.fire && !busy
      const first = pool.includes(peer.cut) ? peer.cut : pool[0] ?? 0
      if (launch) {
        peers.add(peer)
        reader.start({ phrase: startingPhrase(first, launches++), wait: 0 })
      } else if (change.restart || !change.running || (change.changed && !(peer.mode === 2 && busy)) || (change.mode && !busy)) {
        const resumed = !change.restart && !change.changed && !change.mode && reader.resume()
        const other = change.running || resumed ? undefined : [...peers].find(other => other.timing === peer.timing
          && other.cut === peer.cut && other.collection === peer.collection && other.mode === peer.mode && other.lead === peer.lead)
        peers.add(peer)
        if (!resumed) {
          launches = 0
          const joined = other?.meet()
          if (joined) reader.start(joined)
          else if (peer.mode === 2 || (peer.mode && other)) reader.clear()
          else reader.start({ phrase: startingPhrase(first, launches++) })
        }
      }
      const [active, queued] = reader.spans
      delay.update(timedEchoes(s), active, queued)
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
      if (peer.timing) {
        reader?.pause()
        delay.clear()
      } else {
        paused = resume(ctx.currentTime)
        cancel()
      }
      nodes.set(output.gain, 0, .005)
    }
    function timedFrame(time: number, peak: number): ScriptureFrame | undefined {
      const at = reader?.read(time)
      if (!at) return
      const cut = at.cut ?? (pool.includes(peer.cut) ? peer.cut : pool[0] ?? 0)
      return {
        cut, next: at.next ?? cut, time, rate: 2 ** (settings.audioScripturePitch / 12), samples, peak,
        duration: scriptureCuts[cut]?.seconds ?? 0, position: at.position, pan: phrasePan(settings, at.scatter),
        wait: at.retry || at.wait, bloom: delay.bloom(at.active, time), score: at.score,
        ...(at.active && { elapsed: time - at.active.until }),
        status: at.live ? 'speaking' : at.retry ? 'retry' : at.idle ? (peer.mode === 2 ? 'waiting' : 'done')
          : !at.wait ? 'loading' : at.active ? 'gap' : 'delay',
      }
    }
    return {
      update(s, sceneTime, rounds) {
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
        // A passage can be longer than the loop of a song. Starting it again on
        // every pass took back the words that were queued, and in one bar of two
        // seconds some lines never got to their first word.
        const seek = sceneTime < lastTime && !(rounds && !mode)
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
        const timing = clock && inTime(s) ? timingOf(s) : ''
        const swapped = !timing !== !peer.timing
        peer.timing = timing
        if (swapped) {
          // Fade out what one clock queued before the other takes over.
          if (timing) cancel()
          else reader?.clear()
          delay.clear()
          paused = undefined
        }
        if (timing) return follow(now, s, { running, restart: seek || swapped, changed, fire, mode: modeChanged })
        const pitch = speed !== rate
        rate = speed
        const busy = active && active.at <= now && now < active.until
        // A mapped trigger never swallows the end of a sentence. Continuous
        // playback keeps its original seek-on-selection behaviour. In On cue,
        // scrolling the library changes only what the next trigger will play.
        const launch = fire && !busy
        const choose = changed && !(mode === 2 && busy)
        if (!running || seek || choose || launch || swapped || (modeChanged && !busy)) {
          let first = changed || seek || modeChanged || swapped ? undefined : paused
          if (!running && !first) {
            for (const other of peers) if (!other.timing && other.cut === cut && other.collection === collection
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
      schedule(_s, now, horizon) { if (!peer.timing) schedule(now, horizon) },
      pulse(_s, step) { if (peer.timing && peers.has(peer)) reader?.queue(step) },
      play(index) {
        if (!peers.has(peer) || !Number.isInteger(index) || !scriptureCuts[index]) return
        if (peer.timing) reader?.start({ phrase: startingPhrase(index, launches++), wait: 0 })
        else start(select(index))
      },
      get ready() { return peer.timing ? reader?.ready : ready },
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
        if (peer.timing) return timedFrame(time, peak)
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
        reader?.close()
        delay.clear(true)
        output.disconnect()
        meter?.disconnect()
        if (!peers.size) shelf.clear()
      },
    }
  }
}
