import type { AudioDesign } from './audio-design'
import { stereoAnalysers } from './audio-nodes'
import { createHum } from './pan-ford-hum'
import { fordPhrase, lowString, touchOf } from './pan-ford-score'
import { bassTakes, lowestHz, takeSeconds, type Stroke } from './pan-ford-takes'
import type { VoiceBuilder, VoiceReading } from './voice'

export interface PanFordReading extends VoiceReading {
  /** Recent samples of the fundamental, the harmonics and the tail. The
   * tail can sound on its own after its scene has gone. */
  traces?: { deep?: Float32Array; reed?: Float32Array; tail?: Float32Array }
  /** Which repeat of the phrase is playing. */
  cycle?: number
  /** When the last note went into the tail. */
  sent?: number
  /** Stereo RMS of the tail. */
  bloom?: number
  rate?: number
}

/** The hum is tuned in cents above this pitch. */
const reference = 55
/** Enough of the wave to steady the picture on a low B. */
export const traceSeconds = 0.12
/** The finger lands on the string at the start of a take and lets go here. */
const plucked = 0.028

interface Ringing { at: number; mute(at: number): void }

/** Bass player. Each note is one recorded pluck of a low string. Like on the
 * instrument, a new note ends the one before it. All settings of the tone
 * leave the recording alone at their default. The long tail belongs to the
 * mixer, and `echo` lets single notes into it. */
export const createPanFord: VoiceBuilder = (nodes, destination) => {
  const { ctx, gain, filter, oscillator, set, initialize, slowly, track } = nodes
  const sources: AudioScheduledSourceNode[] = []
  const takes = bassTakes(ctx)

  const notes = gain(1), hum = gain(1), level = gain(1), output = gain(0)
  const weight = slowly(filter('lowshelf', 60), 'frequency'), edge = slowly(filter('highshelf', 130), 'frequency')
  notes.connect(weight).connect(edge).connect(level).connect(output).connect(destination)

  const tuning = track(ctx.createConstantSource())
  tuning.offset.value = 0
  tuning.start()
  const chord = createHum(nodes, reference, tuning, hum)
  hum.connect(level)
  const swell = slowly(oscillator(0.3), 'frequency', 'detune'), throb = gain(0)
  swell.connect(throb).connect(level.gain)
  const echo = track(ctx.createConstantSource())
  echo.offset.value = 0
  echo.start()
  sources.push(tuning, swell, echo)

  const history: { at: number; note: number; string: number }[] = []
  const ringing = new Set<Ringing>()
  let clock: { at: number; step: number; seconds: number } | undefined
  let echoUntil = 0, sent = -1, byHand = 0
  let current: AudioDesign | undefined
  let leaving = false, closed = false, initialized = false
  let reader: { deep: ReturnType<typeof stereoAnalysers>; reed: ReturnType<typeof stereoAnalysers> } | undefined

  const adjust = (param: AudioParam, value: number, constant = 0.035) =>
    initialized ? set(param, value, constant) : initialize(param, value)

  function pluck(s: AudioDesign, at: number, string: number, stroke: Stroke, velocity: number, turn: number, escapes: boolean) {
    const take = takes.find(string, stroke, turn)
    if (!take) return false
    const source = track(ctx.createBufferSource()), envelope = gain(velocity)
    source.buffer = take.buffer
    source.playbackRate.value = take.rate
    source.connect(envelope).connect(notes)
    const finger = (s.audioPanFordTouch - 50) * 0.16
    if (finger) {
      envelope.gain.setValueAtTime(velocity * 10 ** (finger / 20), at)
      envelope.gain.setTargetAtTime(velocity, at + plucked + 0.02, 0.018)
    }
    let muted = Infinity
    const note: Ringing = {
      at,
      mute(when) {
        // A later note must not extend one that is already on its way out.
        if (when >= muted) return
        muted = when
        envelope.gain.cancelScheduledValues(when)
        envelope.gain.setTargetAtTime(0, when, 0.015)
        source.stop(when + 0.2)
      },
    }
    // The hand may play before a note that is already on its way.
    let next = Infinity
    for (const other of ringing) {
      if (other.at <= at) other.mute(at + plucked - 0.015)
      else next = Math.min(next, other.at)
    }
    source.start(at)
    const length = take.buffer.duration / take.rate
    const end = Math.min(next, s.audioPanFordLength < 100 ? at + plucked + (length - plucked) * s.audioPanFordLength / 100 : Infinity)
    if (end < at + length) note.mute(end)
    ringing.add(note)
    source.addEventListener('ended', () => {
      ringing.delete(note)
      envelope.disconnect()
    }, { once: true })
    if (escapes) {
      echo.offset.cancelScheduledValues(at)
      echo.offset.setTargetAtTime(1, at, 0.004)
      echoUntil = Math.max(echoUntil, at + takeSeconds[stroke] / take.rate)
      echo.offset.setTargetAtTime(0, echoUntil, 0.02)
      sent = at
    }
    return true
  }
  function quiet() {
    const now = ctx.currentTime
    for (const note of ringing) note.mute(now)
    ringing.clear()
    echo.offset.cancelScheduledValues(now)
    echo.offset.setTargetAtTime(0, now, 0.012)
    echoUntil = 0
  }
  function silence() {
    if (!current) return
    current = undefined
    clock = undefined
    history.length = 0
    sent = -1
    set(output.gain, 0, 0.012)
    quiet()
  }

  return {
    echo,
    get ready() { return takes.ready },
    update(s) {
      if (closed || leaving) return
      if (s.audioPanFord <= 0) return silence()
      current = s
      const root = lowString(s.audioRoot, s.audioPanFordRoot), pulse = s.audioPanFordPulse / 100
      takes.want([root, ...fordPhrase(s).notes.map(({ semitone }) => lowString(s.audioRoot, s.audioPanFordRoot + semitone))])
      adjust(tuning.offset, 1200 * Math.log2(2 * lowestHz / reference) + 100 * root, 0.05)
      chord.update(s)
      adjust(weight.gain, (s.audioPanFordDepth - 50) * 0.12)
      adjust(edge.gain, (s.audioPanFordHarmonics - 50) * 0.18)
      adjust(swell.frequency, s.audioPanFordRate)
      adjust(level.gain, 1 - pulse / 2)
      adjust(throb.gain, pulse / 2)
      initialized = true
      set(output.gain, s.audioPanFord / 100, 0.017)
    },
    pulse(s, step, when, duration) {
      if (!current || leaving || step < 0) return
      const { steps, notes } = fordPhrase(s)
      clock = { at: when, step, seconds: duration }
      const index = notes.findIndex(note => note.step === step % steps)
      if (index < 0) return
      const { late, velocity, take, echo } = touchOf(s, notes, index, Math.floor(step / steps))
      // Behind the beat is a dial of its own here. Take the shared Swing back out.
      const straight = when - (step % 2 ? duration * s.audioSwing / 100 : 0)
      const { semitone, stroke } = notes[index]!, string = lowString(s.audioRoot, s.audioPanFordRoot + semitone)
      const now = () => {
        const at = Math.max(ctx.currentTime, straight + late)
        if (!pluck(s, at, string, stroke, velocity, take, echo)) return false
        history.push({ at, note: index, string })
        if (history.length > 6) history.shift()
        return true
      }
      // The first note of a scene may come before its recording has arrived.
      if (!now()) void takes.ready.then(() => { if (current && !leaving && ctx.currentTime < straight + 0.25) now() })
    },
    play(note, velocity) {
      if (!current || leaving) return
      const asked = ctx.currentTime, turn = byHand++
      const now = () => {
        if (!current || leaving) return true
        const share = current.audioPanFordEcho / 100
        return pluck(current, ctx.currentTime + 0.004, lowString(current.audioRoot, current.audioPanFordRoot + note), 'full', velocity, turn,
          Math.floor((turn + 1) * share + 1e-6) > Math.floor(turn * share + 1e-6))
      }
      // The first press may come before its recording has arrived.
      if (!now()) void takes.ready.then(() => { if (ctx.currentTime < asked + 2) now() })
    },
    leave(on) {
      leaving = on
    },
    read(): PanFordReading | undefined {
      if (!current) return
      const time = ctx.currentTime
      if (!reader) {
        // Split the sound for the display. This goes nowhere else.
        const split = (type: BiquadFilterType) => {
          const seen = filter(type, 58)
          level.connect(seen)
          return stereoAnalysers(ctx, seen, traceSeconds)
        }
        reader = { deep: split('lowpass'), reed: split('highpass') }
      }
      const wave = (tap: ReturnType<typeof stereoAnalysers>) => {
        tap.meters[0]!.getFloatTimeDomainData(tap.samples)
        return tap.samples
      }
      const { steps } = fordPhrase(current)
      const latest = history.findLast(note => note.at <= time)
      const place = clock && clock.step + Math.min(1, (time - clock.at) / clock.seconds)
      return {
        time, rate: ctx.sampleRate,
        traces: { deep: wave(reader.deep), reed: wave(reader.reed) },
        ...(place === undefined ? {} : { phase: Math.max(0, place % steps) / steps, cycle: Math.floor(place / steps) }),
        ...(sent < 0 || sent > time ? {} : { sent }),
        ...(latest ? { note: latest.note, points: [[latest.string, latest.at]] as const } : {}),
      }
    },
    silence,
    close() {
      if (closed) return
      closed = true
      silence()
      takes.close()
      tuning.addEventListener('ended', () => {
        reader?.deep.disconnect()
        reader?.reed.disconnect()
        output.disconnect()
      }, { once: true })
      for (const source of sources) source.stop(ctx.currentTime + 0.1)
      chord.close(ctx.currentTime + 0.1)
    },
  }
}
