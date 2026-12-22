import type { AudioDesign } from './audio-design'
import { stereoAnalysers } from './audio-nodes'
import { fordPhrase, fordRoot } from './pan-ford-score'
import type { VoiceBuilder, VoiceReading } from './voice'

export interface PanFordReading extends VoiceReading {
  /** Recent samples of the fundamental, the harmonics and the tail. The
   * tail can sound on its own after its scene has gone. */
  traces?: { deep?: Float32Array; reed?: Float32Array; tail?: Float32Array }
  /** Which repeat of the phrase is playing. */
  cycle?: number
  /** Stereo RMS of the tail. */
  bloom?: number
  rate?: number
}

/** Tuning lives on one shared line, in cents above this pitch. */
const reference = 55
const lanes = 3
/** Enough of the wave to steady the picture on a low E. */
export const traceSeconds = 0.12

/** Bass generator. A few oscillators run for the life of the voice and take
 * turns, so a phrase that plays for an hour creates no more nodes than one
 * that plays for a bar. Its long tail belongs to the mixer. */
export const createPanFord: VoiceBuilder = (nodes, destination) => {
  const { ctx, gain, filter, oscillator, set, initialize, slowly } = nodes
  const sources: AudioScheduledSourceNode[] = []
  function tone(hz: number) {
    const source = slowly(oscillator(hz), 'frequency', 'detune')
    sources.push(source)
    return source
  }
  function wave(partials: number[]) {
    const real = new Float32Array(partials.length + 1), imag = Float32Array.from([0, ...partials])
    return ctx.createPeriodicWave(real, imag, { disableNormalization: true })
  }

  // Every pitched source follows the root and the slow wander together.
  const tuning = nodes.track(ctx.createConstantSource())
  tuning.offset.value = 0
  tuning.start()
  sources.push(tuning)
  const pitch = gain(1)
  tuning.connect(pitch)
  const wander = gain(0)
  tone(0.061).connect(wander)
  tone(0.0973).connect(wander)
  wander.connect(pitch)

  const deep = gain(1), reed = gain(0)
  const sub = gain(0), body = gain(1)
  sub.connect(deep)
  const low = slowly(filter('lowpass', 420), 'frequency', 'detune')
  low.Q.value = -1
  body.connect(low).connect(reed)
  const hum = gain(0)
  const drone = tone(reference)
  drone.setPeriodicWave(wave([0.72, 0.24, 0.1, 0.03]))
  pitch.connect(drone.detune)
  drone.connect(hum).connect(deep)

  // One swell moves level and brightness together at Rate.
  const swell = tone(0.2)
  const throb = gain(0), shade = gain(0)
  const level = gain(1)
  swell.connect(throb).connect(level.gain)
  swell.connect(shade).connect(low.detune)
  const tint = gain(34)
  wander.connect(tint).connect(low.detune)

  const drive = gain(1)
  const curve = ctx.createWaveShaper()
  curve.curve = Float32Array.from({ length: 2049 }, (_, i) => 0.56 * Math.tanh((i / 1024 - 1) * 2.4))
  const output = gain(0)
  deep.connect(level)
  reed.connect(level)
  level.connect(drive).connect(curve).connect(output).connect(destination)

  // The last lane belongs to the hand, so a boom never steals a phrase note.
  // Its reeds lean on the second and third partials, which a small speaker
  // can play when the fundamental is out of reach.
  const reeds = wave(Array.from({ length: 14 }, (_, i) => i ? 0.78 / (i + 1) ** 1.05 * (i % 2 ? 0.82 : 1) : 0.4))
  const players = Array.from({ length: lanes + 1 }, () => {
    const low = tone(reference), high = tone(reference)
    high.setPeriodicWave(reeds)
    const fall = gain(0), rise = gain(0)
    low.connect(fall).connect(sub)
    high.connect(rise).connect(body)
    pitch.connect(low.detune)
    pitch.connect(high.detune)
    return { low, high, fall: fall.gain, rise: rise.gain }
  })

  const history: { at: number; note: number; semitone: number }[] = []
  let clock: { at: number; step: number; seconds: number } | undefined
  let turn = 0, previous = 0, phrase = ''
  let held: { semitone: number; until: number } | undefined
  let current: AudioDesign | undefined
  let leaving = false, closed = false, initialized = false
  let reader: { deep: ReturnType<typeof stereoAnalysers>; reed: ReturnType<typeof stereoAnalysers> } | undefined

  const adjust = (param: AudioParam, value: number, constant = 0.035) =>
    initialized ? set(param, value, constant) : initialize(param, value)

  // Only targets, never ramps. A new note can take over from any level
  // without a step, and cancelling the queue leaves the present fade alone.
  function strike(
    player: (typeof players)[number], at: number, semitone: number, velocity: number,
    attack: number, hold: number, decay: number, glide: number,
  ) {
    const hz = reference * 2 ** (semitone / 12), from = reference * 2 ** (previous / 12)
    for (const { frequency } of [player.low, player.high]) {
      frequency.cancelScheduledValues(at)
      frequency.setValueAtTime(glide > 0.005 ? from : hz, at)
      if (glide > 0.005) frequency.setTargetAtTime(hz, at, glide / 3)
    }
    // A fast attack falls into its pitch, like a struck skin.
    const snap = Math.max(0, 1 - attack / 0.1)
    if (snap) {
      player.low.detune.setValueAtTime(820 * snap * velocity, at)
      player.low.detune.setTargetAtTime(0, at + 0.004, 0.034)
    }
    const end = at + Math.max(attack, hold)
    player.fall.cancelScheduledValues(at)
    player.fall.setTargetAtTime(velocity, at, attack / 3)
    player.fall.setTargetAtTime(0, end, decay / 5)
    // The upper partials arrive with the note and die away sooner.
    player.rise.cancelScheduledValues(at)
    player.rise.setTargetAtTime(velocity * velocity, at, attack / 3)
    player.rise.setTargetAtTime(velocity * 0.55, at + attack, 0.12 + 0.3 * decay)
    player.rise.setTargetAtTime(0, end, decay / 7)
    low.detune.cancelScheduledValues(at)
    low.detune.setTargetAtTime(700 * velocity, at, Math.max(0.004, attack / 4))
    low.detune.setTargetAtTime(0, at + attack, 0.1 + 0.2 * decay)
    previous = semitone
  }

  function quiet() {
    const now = ctx.currentTime
    for (const { fall, rise } of players) {
      for (const param of [fall, rise]) {
        param.cancelScheduledValues(now)
        param.setTargetAtTime(0, now, 0.012)
      }
    }
  }
  function silence() {
    if (!current) return
    current = undefined
    clock = held = undefined
    history.length = 0
    set(output.gain, 0, 0.012)
    quiet()
  }

  return {
    update(s) {
      if (closed || leaving) return
      if (s.audioPanFord <= 0) return silence()
      current = s
      const harmonics = s.audioPanFordHarmonics / 100, drift = s.audioPanFordDrift / 100, pulse = s.audioPanFordPulse / 100
      adjust(tuning.offset, 1200 * Math.log2(fordRoot(s.audioRoot, s.audioPanFordRoot) / reference), 0.05)
      adjust(wander.gain, 9 * drift)
      adjust(sub.gain, 0.78 * s.audioPanFordDepth / 100)
      adjust(reed.gain, 1.2 * harmonics)
      adjust(low.frequency, s.audioPanFordFilter)
      adjust(hum.gain, 0.42 * s.audioPanFordHum / 100, 0.4)
      adjust(swell.frequency, s.audioTempo / (60 * s.audioPanFordRate))
      adjust(level.gain, 1 - pulse / 2)
      adjust(throb.gain, pulse / 2)
      adjust(shade.gain, 900 * pulse)
      adjust(drive.gain, 0.8 + 0.5 * harmonics)
      initialized = true
      set(output.gain, s.audioPanFord / 100, 0.017)
    },
    pulse(s, step, when, duration) {
      if (!current || leaving || step < 0) return
      const { steps, notes } = fordPhrase(s)
      const at = step % steps
      // After a pause, or when a new phrase is chosen in the middle of a
      // cycle, take up the note that should be sounding. A long one may last
      // for minutes. Leave it alone if the same pitch is still held.
      const written = notes.map(note => `${note.step} ${note.semitone}`).join() + `/${steps}`
      const joining = !clock || written !== phrase
      phrase = written
      clock = { at: when, step, seconds: duration }
      const index = notes.findLastIndex(note => note.step === at || (joining && note.step < at && note.step + note.hold > at + 1))
      const note = notes[index]
      if (!note || (note.step !== at && held && held.semitone === note.semitone && held.until > when)) return
      held = { semitone: note.semitone, until: when + (note.hold - at + note.step) * duration }
      const player = players[turn++ % lanes]!
      strike(player, when, note.semitone, note.velocity, s.audioPanFordAttack,
        (note.hold - at + note.step) * duration, s.audioPanFordDecay, s.audioPanFordGlide)
      history.push({ at: when, note: index, semitone: note.semitone })
      if (history.length > 6) history.shift()
    },
    play(note, velocity) {
      if (!current || leaving) return
      const s = current, at = ctx.currentTime + 0.004
      strike(players[lanes]!, at, Math.max(-12, Math.min(12, note)), velocity,
        Math.min(0.02, s.audioPanFordAttack), 0.06, s.audioPanFordDecay, 0)
    },
    leave(on) {
      leaving = on
    },
    read(): PanFordReading | undefined {
      if (!current) return
      const time = ctx.currentTime
      reader ??= { deep: stereoAnalysers(ctx, deep, traceSeconds), reed: stereoAnalysers(ctx, reed, traceSeconds) }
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
        ...(latest ? { note: latest.note, points: [[latest.semitone, latest.at]] as const } : {}),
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
      for (const source of sources) source.stop(ctx.currentTime + 0.1)
    },
  }
}
