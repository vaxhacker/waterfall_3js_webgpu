import { writtenRoot } from '@waterfallsim/studio/scene/mood-design'
import type { AudioDesign } from '@waterfallsim/studio/scene/audio-design'
import { stereoAnalysers } from '@waterfallsim/sdk/audio/nodes'
import { panFord } from '@waterfallsim/studio/scene/pan-ford-design'
import { createHum } from '@waterfallsim/studio/scene/pan-ford-hum'
import { createNotes } from '@waterfallsim/studio/scene/pan-ford-notes'
import { escapes, fordPhrase, fordPitch, fordRoot, touchOf } from '@waterfallsim/studio/scene/pan-ford-score'
import type { VoiceBuilder, VoiceReading } from '@waterfallsim/studio/scene/voice'

export interface PanFordReading extends VoiceReading {
  /** Recent samples of the fundamental and the harmonics. */
  traces?: { deep?: Float32Array; reed?: Float32Array }
  /** Which repeat of the phrase is playing. */
  cycle?: number
  /** A note can be heard now. */
  sounding?: boolean
  /** When the last note went into the echo. */
  sent?: number
  rate?: number
}

/** Everything is tuned in cents above this pitch. */
const reference = 110
// WaterfallMusic supplies the tuned A2. Keep the factory transpose neutral
// for written notes, without folding them back into the phrase's octave.
const keyPitch = (s: AudioDesign, semitone = 0) =>
  s.audioRoot * 2 ** ((semitone + s.audioPanFordRoot - panFord.defaults.audioPanFordRoot) / 12)
/** Enough of the wave to steady the picture on a low note. */
export const traceSeconds = 0.12

/** Bass player: soft near-sine notes that ring into each other over a faint
 * hum. The long echo joins behind the strip, and `echo` lets notes into it. */
export const createPanFord: VoiceBuilder = (nodes, destination, _clock, isPlayingNotes) => {
  const { ctx, lead, gain, filter, set, initialize, track } = nodes
  const sources: ConstantSourceNode[] = []
  function line(value: number) {
    const source = track(ctx.createConstantSource())
    source.offset.value = value
    source.start()
    sources.push(source)
    return source
  }
  const output = gain(0), level = gain(1)
  level.connect(output).connect(destination)
  const tuning = line(0), ground = line(0), echo = line(0)
  const notes = createNotes(nodes, reference, tuning, level)
  const hum = createHum(nodes, reference, ground, level)

  const history: { at: number; note: number; semitone: number }[] = []
  let clock: { at: number; step: number; seconds: number } | undefined
  /** What each note does to the echo: the ones still ahead, and the last that went in. */
  let sends: { at: number; end: number; escaping: boolean; cancel?: (when: number) => void }[] = []
  const sent = (time: number) => sends.findLast(note => note.escaping && note.at <= time)
  let byHand = 0, open = false
  let keyboard = false, played = 0
  /** The sixteenth of the scene on which the phrase began. */
  let origin = 0
  /** The listener has just started the phrase, on this step of it. */
  let begun: { at: number; step: number } | undefined
  let current: AudioDesign | undefined
  let closed = false, initialized = false
  let silentSince = -Infinity
  let reader: { deep: ReturnType<typeof stereoAnalysers>; reed: ReturnType<typeof stereoAnalysers> } | undefined

  const adjust = (param: AudioParam, value: number, constant = 0.035) =>
    initialized ? set(param, value, constant) : initialize(param, value)

  function strike(s: AudioDesign, at: number, semitone: number, velocity: number, length: number, escaping: boolean, duration?: number) {
    const { end, stop } = notes.strike(s, at, semitone, velocity, length, duration)
    const now = ctx.currentTime, last = sent(now), later = sends.filter(note => note.at > at)
    // Only the MIDI queue can retract an attack right on the clock edge.
    const latest = keyboard ? sends.findLast(note => note.at <= now) : undefined
    const from = { at, end, escaping, ...(duration === undefined ? {} : { cancel: stop }) }
    sends = [...sends.filter(note => note === last || note === latest ||
      (note.at > now || keyboard && note.at === now) && note.at <= at), from, ...later]
    // With every echo on, the way in stays open.
    if (open) return
    // A note played by hand comes before those the loop has already queued.
    for (const note of [from, ...later]) {
      echo.offset.cancelScheduledValues(note.at)
      echo.offset.setTargetAtTime(note.escaping ? 1 : 0, note.at, 0.016)
      if (note.escaping) echo.offset.setTargetAtTime(0, note.end, 0.1)
    }
  }
  function remember(at: number, note: number, semitone: number) {
    history.push({ at, note, semitone })
    while (history.length > 6 && (history[1]?.at ?? Infinity) <= ctx.currentTime) history.shift()
  }
  function cancelNotes(at: number) {
    // The desk can replace its lookahead between two notes. Withdraw the
    // exact boundary too, and let the last audible note finish ringing.
    for (const note of sends) if (note.at >= at && note.cancel) {
      note.cancel(at)
      played--
    }
    sends = sends.filter(note => note.at < at)
    const first = history.findIndex(note => note.at >= at)
    if (first >= 0) history.length = first
    if (open) return
    echo.offset.cancelScheduledValues(at)
    const previous = sends.at(-1)
    if (previous?.escaping && previous.end >= at) echo.offset.setTargetAtTime(0, previous.end, 0.1)
  }
  function silence() {
    if (!current) return
    if (keyboard) cancelNotes(ctx.currentTime)
    played = 0
    current = clock = begun = undefined
    silentSince = ctx.currentTime
    history.length = 0
    sends = []
    set(output.gain, 0, 0.012)
    notes.quiet()
    hum.rest()
  }

  return {
    echo,
    update(s) {
      if (closed) return
      if (s.audioPanFord <= 0) return silence()
      const keys = isPlayingNotes?.() ?? false
      if (keys !== keyboard) {
        silence()
        keyboard = keys
      }
      // With nothing left to fade, open at once: a ramp would soften the first note.
      const opening = !current && ctx.currentTime - silentSince > 0.15 + lead
      current = s
      // A ratio r is log₂(r) octaves, or 1200 log₂(r) cents. With a 110 Hz
      // reference, a common +1200 cent shift doubles every connected pitch without
      // changing the intervals.
      adjust(tuning.offset, 1200 * Math.log2((keyboard ? keyPitch(s) : fordPitch(s)) / reference), 0.03)
      adjust(ground.offset, 1200 * Math.log2(fordRoot(s.audioRoot, writtenRoot(s)) / reference), 0.05)
      notes.update(s)
      if (!keyboard) hum.update(s)
      const all = s.audioPanFordEcho >= 100
      if (all !== open) {
        open = all
        const at = ctx.currentTime + (opening ? 0 : lead)
        echo.offset.cancelScheduledValues(at)
        echo.offset.setTargetAtTime(open ? 1 : 0, at, 0.016)
      }
      initialized = true
      if (opening) initialize(output.gain, s.audioPanFord / 100)
      else set(output.gain, s.audioPanFord / 100, 0.012)
    },
    pulse(s, step, when, duration) {
      if (!current || step < 0) return
      const { steps, notes: written } = fordPhrase(s)
      const from = begun
      // Round the distance from the hand strike to the nearest sixteenth. At 120
      // BPM a 60 ms gap counts as the same step and a 65 ms gap counts as the next
      // one. This decides whether the opening attack has already sounded.
      if (from) origin = step - from.step - Math.round((when - from.at) / duration)
      const place = step - origin, at = (place % steps + steps) % steps
      clock = { at: when, step: place, seconds: duration }
      const index = written.findIndex(note => note.step === at)
      // The opening note has already been played, by hand.
      if (from && place > from.step) begun = undefined
      if (index < 0 || from && place <= from.step) return
      const { late, velocity, echo } = touchOf(s, written, index, Math.max(0, Math.floor(place / steps)))
      const { semitone, length } = written[index]!, time = Math.max(ctx.currentTime, when + late)
      strike(s, time, semitone, velocity, length, echo)
      remember(time, index, semitone)
    },
    begin() {
      const s = current
      if (!s) return false
      const at = ctx.currentTime + 0.004, { notes: written } = fordPhrase(s), first = written[0]
      notes.recall(ctx.currentTime)
      sends = sends.filter(note => note.at <= ctx.currentTime)
      if (!first) {
        strike(s, at, 0, 0.9, 1, escapes(s, byHand++))
        return true
      }
      begun = { at, step: first.step }
      strike(s, at, first.semitone, first.velocity, first.length, touchOf(s, written, 0, 0).echo)
      remember(at, 0, first.semitone)
      return true
    },
    play(note, velocity) {
      if (!current) return
      strike(current, ctx.currentTime + 0.004, Math.max(-12, Math.min(12, note)), velocity, 1, escapes(current, byHand++))
    },
    sustains: true,
    perform(note, velocity, at, duration) {
      if (!current || !keyboard || !(duration > 0 && velocity > 0)) return
      if (!Number.isInteger(note) || note < 0 || note > 127 || !Number.isFinite(at + duration) || at < 0) return
      const semitone = note - 45
      strike(current, at, semitone, Math.min(velocity, 1), 1, escapes(current, played++), duration)
      remember(at, note, semitone)
    },
    cancelNotes,
    read(): PanFordReading | undefined {
      if (!current) return
      const s = current, time = ctx.currentTime
      if (!reader) {
        // Split the sound for the display. This goes nowhere else.
        const split = (type: BiquadFilterType) => {
          const seen = filter(type, 150)
          level.connect(seen)
          return stereoAnalysers(ctx, seen, traceSeconds)
        }
        reader = { deep: split('lowpass'), reed: split('highpass') }
      }
      const wave = (tap: ReturnType<typeof stereoAnalysers>) => {
        tap.meters[0]!.getFloatTimeDomainData(tap.samples)
        return tap.samples
      }
      const { steps } = fordPhrase(s)
      const latest = history.findLast(note => note.at <= time), last = sent(time)
      // Pulses are written a moment ahead of their time.
      // Negative fractions are useful here. If step 1 is due in 62.5 ms at 120
      // BPM, the listener is at step .5. Only forward extrapolation is capped.
      const place = clock && clock.step + Math.min(1, (time - clock.at) / clock.seconds)
      return {
        time, rate: ctx.sampleRate, sounding: notes.sounding,
        traces: { deep: wave(reader.deep), reed: wave(reader.reed) },
        ...(place === undefined ? {} : { phase: (place % steps + steps) % steps / steps, cycle: Math.max(0, Math.floor(place / steps)) }),
        ...(last ? { sent: last.at } : {}),
        ...(latest ? { note: latest.note, points: [[(keyboard ? keyPitch : fordPitch)(s, latest.semitone), latest.at]] as const } : {}),
      }
    },
    silence,
    close() {
      if (closed) return
      closed = true
      silence()
      tuning.addEventListener('ended', () => {
        reader?.deep.disconnect()
        reader?.reed.disconnect()
        output.disconnect()
      }, { once: true })
      for (const source of sources) source.stop(ctx.currentTime + lead + 0.1)
      hum.close(ctx.currentTime + lead + 0.1)
    },
  }
}
