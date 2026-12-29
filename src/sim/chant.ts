import { moodOf, moodStep } from '@waterfallsim/studio/scene/mood-design'
import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { chantLine, chantVowel, type ChantSettings } from '@waterfallsim/studio/scene/chant-score'
import type { VoiceReading } from '@waterfallsim/studio/scene/voice'

// Four parallel, moving vocal-tract resonances, in Hz. Use logarithmic
// interpolation so a smooth control sweep sounds even across several octaves.
const vowels = [
  [300, 825, 2230, 3270],
  [470, 940, 2460, 3350],
  [745, 1200, 2620, 3440],
  [535, 1810, 2470, 3300],
  [275, 2220, 2980, 3570],
] as const
type Band = 0 | 1 | 2 | 3
function resonance(value: number, index: Band) {
  const t = Math.min(4, Math.max(0, value / 25))
  const i = Math.floor(t)
  const a = vowels[i] ?? vowels[0]
  const b = vowels[i + 1] ?? a
  // The exponent interpolates in log frequency. Halfway from 300 to 470 Hz the
  // first formant is √(300 × 470) ≈ 375.5 Hz, the same frequency ratio from either
  // end.
  return a[index] * (b[index] / a[index]) ** (t - i)
}
export function chantFormants(value: number) {
  return ([0, 1, 2, 3] as const).map(index => resonance(value, index))
}
const transpose = (steps: number) => 2 ** (steps / 12)
const cents = (amount: number) => transpose(amount / 100)
type Syllable = ReturnType<typeof chantLine>['events'][number]
interface Utterance {
  line: number
  note: number
  at: number
  end: number
  pause: number
  glide: number
  shape: number
  vowel: number
  steps: number
  harmony: number
  turn: number
}

/** A note's phase runs from 0 to 1. During the subsequent breath the
 * phase measures the rest instead, and note and vowel are absent. */
export interface ChantReading extends VoiceReading {
  line?: number
  vowel?: number
}

export function createChant(
  nodes: ReturnType<typeof audioNodes>,
  noise: AudioBuffer,
  destination: AudioNode,
) {
  const { ctx, gain, filter, pan, set } = nodes
  const master = gain(0)
  master.connect(destination)
  const running: AudioScheduledSourceNode[] = []
  const root = ctx.createConstantSource()
  root.offset.value = 110
  root.start()
  running.push(root)

  // A tilted, phase-offset harmonic series gives an asymmetric glottal pulse.
  // PeriodicWave lets Web Audio band-limit it as register and pitch change.
  const real = new Float32Array(81),
    imag = new Float32Array(81)
  for (let n = 1; n < real.length; n++) {
    const amp = 1 / (n ** 0.84 * (1 + (n / 37) ** 2))
    real[n] = amp * Math.sin(0.19 * Math.sqrt(n))
    imag[n] = amp * Math.cos(0.19 * Math.sqrt(n))
  }
  const timbre = ctx.createPeriodicWave(real, imag)

  function group(reply: boolean) {
    const pitch = gain(1),
      companion = gain(1)
    root.connect(pitch).connect(companion)
    const throat = gain(1),
      vowel = gain(1),
      gate = gain(0)
    const seat = pan(0)
    const answer = gain(1)
    vowel.connect(gate).connect(seat).connect(answer).connect(master)

    // Four unison seats and an optional interval. Each singer keeps a
    // continuous oscillator phase through every connected run of syllables.
    const singers = [0, -6.7, 3.6, 9.3, -2.8].map((detune, i) => {
      const voice = ctx.createOscillator()
      voice.setPeriodicWave(timbre)
      nodes.slowly(voice, 'frequency', 'detune')
      voice.frequency.value = 0
      voice.detune.value = detune + (reply ? 1.7 : 0)
      const carrier = i === 4 ? companion : pitch
      carrier.connect(voice.frequency)
      const vibrato = ctx.createOscillator()
      vibrato.frequency.value = 4.52 + i * 0.21 + (reply ? 0.23 : 0)
      const depth = gain(0),
        level = gain(0)
      vibrato.connect(depth).connect(voice.detune)
      voice.connect(level).connect(throat)
      const start = ctx.currentTime + 0.0018 * i
      voice.start(start)
      vibrato.start(start)
      running.push(voice, vibrato)
      return { level: level.gain, depth: depth.gain }
    })

    const breath = ctx.createBufferSource()
    breath.buffer = noise
    breath.loop = true
    breath.playbackRate.value = reply ? 0.91 : 1.13
    const air = gain(0),
      inhale = gain(0)
    breath
      .connect(filter('highpass', 730))
      .connect(filter('lowpass', Math.min(ctx.sampleRate * 0.44, 6300)))
      .connect(air)
    air.connect(gain(0.53)).connect(throat)
    air.connect(inhale).connect(seat)
    breath.start(0, reply ? 0.46 * noise.duration : 0)
    running.push(breath)

    // The unfiltered body keeps the pitch audible when the first formant
    // falls between harmonics. Emphasise different vowels on the far side.
    throat.connect(filter('lowpass', 560)).connect(gain(0.32)).connect(vowel)
    function formant(index: Band, q: number) {
      const f = filter('bandpass', 900)
      f.Q.value = q
      const amp = gain(0)
      throat.connect(f).connect(amp).connect(vowel)
      return { index, frequency: f.frequency, level: amp.gain }
    }
    const formants = [formant(0, 4.5), formant(1, 6.5), formant(2, 8), formant(3, 9)] as const
    function cancelVowels(now: number) {
      for (const f of formants) f.frequency.cancelScheduledValues(now)
    }
    function articulate({ at, end, vowel, pause, glide }: Utterance, now: number) {
      const relax = at + (end - at) * 0.71
      for (const { index: i, frequency: f } of formants) {
        const target = Math.min(ctx.sampleRate * 0.44, resonance(vowel, i) * (reply ? 1.053 : 0.978))
        if (now < relax) f.setTargetAtTime(target, Math.max(now, at), now > at ? 0.016 : glide)
        f.setTargetAtTime(
          target * (i ? 0.985 : pause ? 0.78 : 0.95),
          Math.max(now, relax),
          now > relax ? 0.016 : glide * 1.27,
        )
      }
    }
    function update(s: ChantSettings) {
      const size = Math.round(s.audioChantGroup)
      const harmony = 0.008 * s.audioChantHarmony
      // The harmony contributes harmony² to the sum of squared gains. Four voices
      // plus full harmony give four gains of .441 and one of .353. Their squares
      // sum to .95² before the shared filters.
      const normal = 0.95 / Math.sqrt(size + harmony ** 2)
      singers.forEach(({ level, depth }, i) => {
        set(level, normal * (i === 4 ? harmony : i < size ? 1 : 0))
        set(depth, s.audioChantVibrato * (1 - i * 0.054))
      })
      set(air.gain, s.audioChantBreath * 0.003)
      set(seat.pan, (reply ? 1 : -1) * s.audioChantWidth * 0.009)
      set(answer.gain, reply ? s.audioChantReply / 100 : 1)
      const bright = s.audioChantHarmonics / 100
      set(formants[0].level, 1.9 - 0.32 * bright)
      set(formants[1].level, 0.91 + 1.17 * bright)
      set(formants[2].level, 0.21 + 2.39 * bright)
      set(formants[3].level, 0.13 + 1.56 * bright)
    }
    function cancelPitch(now: number) {
      pitch.gain.cancelScheduledValues(now)
      companion.gain.cancelScheduledValues(now)
    }
    // Keep the turn and cadence on their original clock. During a live edit
    // resume just the current bend, then schedule the rest of the syllable.
    function tune(s: ChantSettings, item: Utterance, now: number) {
      const { steps, harmony, at, end, glide, turn, pause } = item
      const register = s.audioChantRegister
      const sung = moodStep(s, steps + register)
      const ratio = transpose(sung - register)
      const interval = moodStep(s, sung + harmony) - sung
      companion.gain.setTargetAtTime(transpose(interval), Math.max(at, now), 0.018)
      const duration = end - at
      const centre = at + duration * 0.14
      const lift = at + duration * 0.64
      const settle = at + duration * 0.81
      if (now < centre) pitch.gain.setTargetAtTime(ratio * cents(-92 * turn), Math.max(now, at), glide)
      if (now < lift) pitch.gain.setTargetAtTime(ratio, Math.max(now, centre), glide * 0.62)
      if (now < settle) pitch.gain.setTargetAtTime(ratio * cents((reply ? -54 : 68) * turn), Math.max(now, lift), glide)
      pitch.gain.setTargetAtTime(ratio * cents(pause ? -27 : 0), Math.max(now, settle), glide)
    }
    function sing(
      s: ChantSettings,
      at: number,
      event: Syllable,
      harmony: number,
      line: number,
      note: number,
      pause: number,
    ) {
      const { duration, shape, vowel, pitch: steps } = event
      const first = note === 0
      const link = s.audioChantLegato / 100
      const turn = s.audioChantTurn / 100
      const glide = Math.min(0.009 + 0.058 * link, duration * 0.11)
      const end = at + duration
      const articulation = first ? 0.045 : 0.015
      const accent = first ? 0.97 : pause ? 0.72 : 0.83
      const fall = Math.min(0.24, duration * (pause ? 0.29 : 0.4 - 0.32 * link))
      gate.gain.setTargetAtTime(accent, at, Math.min(articulation, duration * 0.13))
      gate.gain.setTargetAtTime(pause ? 0 : 0.66 * link, end - fall, fall * 0.26)

      const utterance = { line, note, at, end, pause, glide, shape, vowel, steps, harmony, turn }
      tune(s, utterance, at)
      articulate(utterance, at)
      if (pause) {
        // An audible intake of breath fits completely inside the rest.
        const gap = Math.min(0.68, pause)
        inhale.gain.setTargetAtTime(0.72, end + gap * 0.12, gap * 0.21)
        inhale.gain.setTargetAtTime(0, end + gap * 0.56, gap * 0.09)
      }
      return utterance
    }
    function reset() {
      const t = ctx.currentTime
      for (const p of [
        pitch.gain,
        companion.gain,
        gate.gain,
        inhale.gain,
        ...formants.map((f) => f.frequency),
      ])
        p.cancelScheduledValues(t)
      gate.gain.setTargetAtTime(0, t, 0.016)
      inhale.gain.setTargetAtTime(0, t, 0.016)
    }
    return { update, sing, reset, tune, cancelPitch, articulate, cancelVowels, aperture: gate.gain }
  }

  const lead = group(false),
    answer = group(true)
  // Keep only the active syllable and the audio clock's lookahead. Never
  // restart a gate, pitch bend or inhalation when a vowel is dragged.
  const queue: Utterance[] = []
  let line = 0,
    note = 0,
    next = 0,
    style = -1,
    mouth = -1,
    motion = -1
  function reset() {
    queue.length = 0
    lead.reset()
    answer.reset()
    line = note = next = 0
  }
  let scale: ReturnType<typeof moodOf>
  let register = 0
  function update(s: ChantSettings) {
    const current = Math.round(s.audioChantStyle)
    if (style !== current) {
      reset()
      style = current
    }
    const mood = moodOf(s)
    if (scale !== mood || (mood && register !== s.audioChantRegister)) {
      scale = mood
      register = s.audioChantRegister
      const now = ctx.currentTime
      lead.cancelPitch(now)
      answer.cancelPitch(now)
      for (const item of queue) {
        if (item.end <= now) continue
        const bank = item.line % 2 ? answer : lead
        bank.tune(s, item, now)
      }
    }
    if (mouth !== s.audioChantMouth || motion !== s.audioChantMotion) {
      mouth = s.audioChantMouth
      motion = s.audioChantMotion
      const now = ctx.currentTime
      lead.cancelVowels(now)
      answer.cancelVowels(now)
      for (const item of queue) {
        if (item.end <= now) continue
        item.vowel = chantVowel(s, item.shape)
        const bank = item.line % 2 ? answer : lead
        bank.articulate(item, now)
      }
    }
    set(root.offset, s.audioRoot * transpose(s.audioChantRegister), 0.064)
    set(master.gain, s.audioChant * 0.0051)
    lead.update(s)
    answer.update(s)
  }
  function schedule(s: ChantSettings, now: number, horizon: number) {
    if (!s.audioChant) return
    while (queue[0] && queue[0].end + queue[0].pause <= ctx.currentTime) queue.shift()
    next = Math.max(next, now)
    while (next < horizon) {
      const { events, reply, harmony, pause } = chantLine(s, line)
      const event = events[note]
      if (!event) return
      const last = note === events.length - 1
      const bank = reply ? answer : lead
      queue.push(bank.sing(s, next, event, harmony, line, note, last ? pause : 0))
      next += event.duration
      note++
      if (last) {
        next += pause
        note = 0
        line++
      }
    }
  }
  function read(): ChantReading | undefined {
    const time = ctx.currentTime
    for (const item of queue) {
      if (time < item.at) return
      if (time < item.end) {
        const bank = item.line % 2 ? answer : lead
        return {
          time, line: item.line, note: item.note, vowel: item.vowel,
          phase: (time - item.at) / (item.end - item.at), level: bank.aperture.value,
        }
      }
      if (time < item.end + item.pause)
        return { time, line: item.line, phase: (time - item.end) / item.pause, level: 0 }
    }
  }
  function stop() {
    queue.length = 0
    set(master.gain, 0, 0.013)
    for (const source of running) source.stop(ctx.currentTime + nodes.lead + 0.13)
  }
  return { update, schedule, read, reset, stop }
}
