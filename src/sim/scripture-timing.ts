import { fadeOut } from '@waterfallsim/sdk/audio/nodes'
import { playableAt } from '@waterfallsim/studio/scene/note-output'
import type { PulseClock } from '@waterfallsim/studio/scene/pulse-clock'
import type { recordingShelf } from '@waterfallsim/studio/scene/recording-shelf'
import { composeLine, type Part, type Score } from '@waterfallsim/studio/scene/scripture-cadence'
import type { ScriptureScene } from '@waterfallsim/studio/scene/scripture-design'
import { nextPhrase, phraseBars, phrasePan, type Phrase } from '@waterfallsim/studio/scene/scripture-phrase'
import type { VoiceNodes } from '@waterfallsim/studio/scene/voice'

/** The line over its bars, and how many sixteenth notes it is now from the
 * landing word. */
export interface ScriptureScore extends Score {
  now: number
}
/** When a line sounds, in audio seconds. Its closing words can come round for
 * `linger` seconds after it. */
export interface Span {
  at: number
  until: number
  linger: number
}
/** A reading from the moment it is chosen until it falls silent. */
interface Line {
  phrase: Phrase
  /** The clock step its landing word falls on. */
  base: number
  /** The first part that is still to be queued. */
  next: number
  begun: boolean
  /** The first of a scene, which waits for Start delay. */
  opening?: boolean
  /** Another deck's landing to keep to, in audio seconds. */
  landing?: number
  shape?: string
  tempo?: string
  score?: Score
}
/** One slice, queued or sounding. */
interface Voice {
  line: Line
  index: number
  at: number
  until: number
  /** Seconds of the recording. */
  offset: number
  stop: number
  rate: number
  /** Its place between the ears, before Position and Scatter. */
  scatter: number
  source: AudioBufferSourceNode
  gain: AudioParam
  pan: AudioParam
}
export interface TimedStart {
  phrase: Phrase
  landing?: number
  next?: number
  /** Seconds of the other deck's pause that are left. */
  wait?: number
}

const bar = 16
// Long enough for a voiced sound, short enough for the start of a consonant.
const rise = .009, fade = .02
// A pause this long in a reading splits it, so a new tempo is met right after.
const breath = .25

/** Reads in time with the sixteenth notes that the other players follow. Each
 * slice is queued on its own, less than a quarter of a second ahead, so a new
 * tempo moves the words still to come. A word that can't be on time, after a
 * pause or in a sleeping tab, waits for the same place in the next bar. */
export function timedReader(nodes: VoiceNodes, dry: AudioNode, wet: AudioNode, clock: PulseClock,
  shelf: ReturnType<typeof recordingShelf>, moved: (active: Span, queued?: Span) => void) {
  const { ctx } = nodes
  let s: ScriptureScene
  let pool: readonly number[] = [], mode = 0
  /** Waiting for its bar or being queued. */
  let line: Line | undefined
  let openFrom = 0, pausedAt: number | undefined
  /** The step the last line ended on, and the time its last word stops. */
  let ended = -Infinity, free = 0
  let before: Phrase | undefined
  let active: Span | undefined, queued: Span | undefined
  let read: { cut: number; buffer?: AudioBuffer; ready: Promise<void>; retry: number; release(): void } | undefined
  let latest: Voice | undefined
  const voices = new Set<Voice>()

  const speed = () => 2 ** (s.audioScripturePitch / 12)
  function here(step?: number) {
    return step === undefined ? clock.points.at(-1) : clock.points.findLast(point => point.step === step)
  }
  type Here = NonNullable<ReturnType<typeof here>>
  const timeOf = (h: Here, step: number) => h.time + (step - h.step) * h.seconds
  /** A line that has begun keeps its steps when the tempo or pitch moves. */
  function scoreOf(l: Line, again = false) {
    const shape = [s.audioScriptureLand, s.audioScriptureCadence, s.audioScripturePull, s.audioScriptureTurns, s.audioSwing,
      s.scriptureWords].join()
    const tempo = s.audioTempo + '/' + s.audioScripturePitch
    if (!l.score || shape !== l.shape || (tempo !== l.tempo && (!l.begun || again))) {
      const said = l.score?.parts[l.next - 1]
      l.score = composeLine(l.phrase.cut, l.phrase.seed, s)
      if (said) {
        // A dial moved in the middle of the line. Go on after the last word.
        const next = l.score.parts.findIndex(part => part.word > said.last)
        l.next = next < 0 ? l.score.parts.length : next
      }
      l.shape = shape
      l.tempo = tempo
    }
    return l.score
  }
  const startOf = (h: Here, l: Line, part: Part) => timeOf(h, l.base + part.at) - (part.beat - part.from) / speed()

  function forget() {
    read?.release()
    read = undefined
  }
  function load(cut: number) {
    if (read?.cut === cut && (!read.retry || read.retry > ctx.currentTime)) return
    forget()
    const borrowed = shelf.borrow(cut)
    const request: NonNullable<typeof read> = {
      cut, retry: 0, release: borrowed.release, ...(borrowed.buffer && { buffer: borrowed.buffer }),
      ready: borrowed.ready.then(buffer => { request.buffer = buffer }, () => { request.retry = ctx.currentTime + 5 }),
    }
    read = request
  }

  function advance(now: number) {
    if (!queued || now < queued.at) return
    active = queued
    queued = undefined
  }
  function drop(voice: Voice, now: number) {
    const silent = fadeOut(voice.gain, now)
    voice.source.stop(voice.at >= now ? now : silent)
  }
  function clear() {
    const now = ctx.currentTime
    for (const voice of voices) drop(voice, now)
    voices.clear()
    latest = line = active = queued = undefined
    free = 0
    pausedAt = undefined
  }

  /** Play the recording from one word to another without a cut. */
  function speak(l: Line, index: number, first: Part, last: Part, due: number, buffer: AudioBuffer) {
    const rate = speed()
    // Offset is in recording seconds. A word with 8 ms of lead-in needs the source
    // to start 4 ms early at 2× speed, or 16 ms early at ½×. Before playableAt
    // clamps a late start, at + (first.from − offset)/rate = due.
    const offset = Math.max(0, first.from - rise + .001)
    const at = playableAt(ctx, due - (first.from - offset) / rate)
    const until = at + (last.to - offset) / rate
    const release = first.kind === 'stutter' ? .03 : fade
    const source = nodes.track(ctx.createBufferSource())
    source.buffer = buffer
    source.playbackRate.value = rate
    const envelope = nodes.gain(0), { gain } = envelope
    gain.setValueAtTime(0, at)
    gain.linearRampToValueAtTime(first.level, at + rise)
    gain.setValueAtTime(first.level, Math.max(at + rise, until - release))
    gain.linearRampToValueAtTime(0, until)
    const scatter = sideOf(l, first)
    const position = nodes.pan(phrasePan(s, scatter))
    source.connect(envelope).connect(position).connect(dry)
    envelope.connect(wet)
    const voice: Voice = { line: l, index, at, until, offset, stop: last.to, rate, scatter, source, gain, pan: position.pan }
    voices.add(voice)
    source.onended = () => {
      source.onended = null
      if (voices.delete(voice) && at > (latest?.at ?? 0)) latest = voice
      source.disconnect()
      envelope.disconnect()
      position.disconnect()
    }
    source.start(at, offset)
    source.stop(until + .002)
    free = at + (last.end - offset) / rate - fade
  }

  /** An answer comes from across the middle, so the call has to stand to one
   * side. Scatter sets how far, and none keeps both in place. */
  function sideOf(l: Line, part: Part) {
    const { scatter } = l.phrase
    if (l.score!.parts.every(({ side }) => side > 0)) return scatter
    return (scatter < 0 ? -1 : 1) * Math.max(.6, Math.abs(scatter)) * part.side
  }

  /** Whole empty bars, or a short breath without any. */
  function rest(bars: number) {
    return bars ? bar * (Math.ceil(ended / bar - 1e-6) + bars) : ended + 2
  }
  /** Choose the first bar that leaves room for the words before the landing. */
  function settle(l: Line, h: Here, score: Score) {
    if (l.landing !== undefined) {
      l.base = h.step + (l.landing - h.time) / h.seconds
      l.begun = true
      return
    }
    const soon = Math.max(h.step + Number(!read?.buffer),
      l.opening ? h.step + (openFrom + (mode === 2 ? 0 : s.audioScriptureLead) - h.time) / h.seconds
        : rest(phraseBars(s, before?.swing ?? 0)))
    // The line begins at base + start, so base ≥ soon − start. A two-step pickup
    // allowed to begin at step 14 can land on 16. The tolerance is in bars, about
    // 2 µs at 120 BPM.
    l.base = bar * Math.ceil((soon - score.start) / bar - 1e-6)
  }

  function mark(l: Line, h: Here, score: Score) {
    const now = ctx.currentTime
    advance(now)
    const span = { at: startOf(h, l, score.parts[0]!), until: timeOf(h, l.base + score.close),
      linger: (score.end - score.close) * h.seconds }
    // A steady tempo gives the same answer for every word.
    const known = queued ?? active
    if (known && l.next > 0 && l.begun) {
      if (Math.abs(known.until - span.until) < .005 && Math.abs(known.linger - span.linger) < .005) return
      known.until = span.until
      known.linger = span.linger
    } else if (active) queued = span
    else active = span
    moved(active!, queued)
  }

  function following(last: Phrase): Line {
    return { phrase: nextPhrase(pool, last), base: 0, next: 0, begun: false }
  }
  function queue(step: number) {
    const h = here(step)
    if (!h || !line || pausedAt !== undefined) return
    const l = line, now = ctx.currentTime
    let score = scoreOf(l)
    if (!l.begun) settle(l, h, score)
    if (startOf(h, l, score.parts[l.next] ?? score.parts[0]!) - h.time < 4) load(l.phrase.cut)
    const buffer = read?.cut === l.phrase.cut ? read.buffer : undefined
    if (!buffer) return
    while (l.next < score.parts.length) {
      const index = l.next, part = score.parts[index]!
      const start = startOf(h, l, part)
      if (start >= h.time + h.seconds - 1e-6) return
      const due = Math.max(start, free)
      // The words are closer than they last at a new tempo. Lay the rest again.
      if (free > start + .03) {
        const laid = scoreOf(l, true)
        if (laid !== score) {
          score = laid
          continue
        }
        l.base += bar
        continue
      }
      if (due < now - .02) {
        // Advancing by the smallest whole number of bars that covers the lateness
        // preserves the word's place within the bar. At 120 BPM, 2.1 s late costs
        // two bars.
        l.base += bar * Math.ceil((now - due) / (bar * h.seconds))
        l.begun = true
        continue
      }
      mark(l, h, score)
      l.begun = true
      l.next++
      if (part.kind === 'rest') continue
      let last = part
      for (let next = score.parts[l.next]; next && runsOn(last, next, h.seconds); next = score.parts[l.next]) {
        last = next
        l.next++
      }
      speak(l, index, part, last, due, buffer)
    }
    ended = l.base + score.end
    before = l.phrase
    line = mode ? undefined : following(l.phrase)
  }
  /** Two neighbours that keep the reader's own distance need no cut. */
  function runsOn(a: Part, b: Part, tick: number) {
    return a.kind === 'word' && b.kind === 'word' && b.word === a.last + 1 && a.side === b.side && b.from - a.end < breath
      && Math.abs((b.at - a.at) * tick - (b.beat - a.beat) / speed()) < .0001
  }

  return {
    clear,
    queue,
    start({ phrase, landing, next = 0, wait }: TimedStart) {
      clear()
      openFrom = ctx.currentTime + (wait === undefined ? 0 : wait - s.audioScriptureLead)
      before = phrase
      line = { phrase, base: 0, next, begun: false, opening: true, ...(landing !== undefined && { landing }) }
      load(phrase.cut)
    },
    /** Take new settings. The slices already queued keep theirs. */
    tune(settings: ScriptureScene, readings: readonly number[], playback: number) {
      s = settings
      pool = readings
      if (playback !== mode) {
        // The next line is chosen before this one falls silent.
        if (playback && line && !line.begun && !line.opening) line = undefined
        else if (!playback && !line && before) line = following(before)
      }
      mode = playback
      const now = ctx.currentTime
      advance(now)
      for (const voice of voices) nodes.set(voice.pan, phrasePan(s, voice.scatter), .02)
    },
    get spans() { return [active, queued] as const },
    busy(now: number) {
      return !!active && now >= active.at && now < active.until + active.linger
    },
    /** Hold the line where it is. A word cut off here is read again. */
    pause() {
      const now = ctx.currentTime, h = here()
      let first: Voice | undefined
      for (const voice of voices) {
        if (voice.until > now && (!first || voice.at < first.at)) first = voice
        drop(voice, now)
      }
      voices.clear()
      if (first) {
        // One slice can hold many words. Go back to the last one it began.
        line = first.line
        const parts = line.score!.parts
        line.next = first.index
        while (h && parts[line.next + 1] && startOf(h, line, parts[line.next + 1]!) <= now) line.next++
      }
      active = queued = undefined
      free = 0
      pausedAt = now
    },
    resume() {
      if (pausedAt === undefined) return false
      openFrom += ctx.currentTime - pausedAt
      pausedAt = undefined
      return true
    },
    /** Where another deck has to come in to say the same words together. */
    join(): TimedStart | undefined {
      const now = ctx.currentTime, h = here()
      let sounding: Voice | undefined
      for (const voice of voices) if (voice.until > now && (!sounding || voice.at > sounding.at)) sounding = voice
      const l = sounding?.line ?? line
      if (!l) return
      if (!h || !l.begun || !l.score) return { phrase: l.phrase, wait: h && l.score ? startOf(h, l, l.score.parts[0]!) - now : 0 }
      const next = l.score.parts.findIndex(part => part.kind !== 'rest' && startOf(h, l, part) > now + .02)
      if (next >= 0) return { phrase: l.phrase, landing: timeOf(h, l.base), next }
      if (mode) return
      // Its last word sounds. Keep the pause before the next line.
      let coming = line
      if (!coming || coming === l) {
        ended = l.base + l.score.end
        before = l.phrase
        coming = following(l.phrase)
      }
      const score = scoreOf(coming)
      if (!coming.begun) settle(coming, h, score)
      return { phrase: coming.phrase, wait: startOf(h, coming, score.parts[0]!) - now }
    },
    get ready() { return read?.ready },
    read(now: number) {
      advance(now)
      for (const voice of voices) if (voice.at <= now && voice.at > (latest?.at ?? 0)) latest = voice
      const h = here(), place = clock.at(now)
      const shown = latest?.line ?? line
      const span = active
      const live = !!span && now >= span.at && now < span.until + span.linger
      let wait = Infinity
      for (const voice of voices) if (voice.at > now) wait = Math.min(wait, voice.at - now)
      const coming = line?.score?.parts[line.next]
      if (h && line && coming) wait = Math.min(wait, startOf(h, line, coming) - now)
      return {
        cut: shown?.phrase.cut, next: line?.phrase.cut, scatter: latest?.scatter ?? shown?.phrase.scatter ?? 0,
        // The next word can begin where this slice stops. It is not said yet.
        position: latest ? Math.min(latest.stop - .001, latest.offset + Math.max(0, now - latest.at) * latest.rate) : 0,
        live, wait: wait < Infinity ? Math.max(0, wait) : 0, active: span && now >= span.at ? span : undefined, idle: !line,
        retry: read?.retry && !line?.begun ? Math.max(0, read.retry - now) : 0,
        score: shown?.score && place !== undefined
          ? { ...shown.score, now: place - shown.base } : undefined,
      }
    },
    close() {
      clear()
      forget()
    },
  }
}
