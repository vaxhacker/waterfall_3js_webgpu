import { chordOf } from '@waterfallsim/studio/scene/mood-design'
import { atAudioTime } from '@waterfallsim/studio/scene/audio-timing'
import type { City } from '@waterfallsim/studio/scene/city-design'
import { citySteps, crossing, streetClock, voicing, type Car } from '@waterfallsim/studio/scene/city-traffic'
import { draw } from '@waterfallsim/studio/scene/note'
import type { VoiceBuilder, VoiceNodes, VoiceReading } from '@waterfallsim/studio/scene/voice'

type Mix = City & { audioRoot: number; audioMood: number }

export interface CityFrame extends VoiceReading {
  cars?: { x: number, lane: number, intensity: number }[]
  siren?: number
  pitches?: number[]
}

// A single mono excitation shared by both decks. Each tire and air duct
// reads at a different offset and rate through its own acoustic filters.
const textures = new WeakMap<BaseAudioContext, AudioBuffer>()
function texture(ctx: BaseAudioContext) {
  let buffer = textures.get(ctx)
  if (buffer) return buffer
  buffer = ctx.createBuffer(1, 24000 * 7, 24000)
  const data = buffer.getChannelData(0)
  let brown = 0
  for (let i = 0; i < data.length; i++) {
    const white = draw(2815, i, 71) * 2 - 1
    // After n samples the old value's share is .975ⁿ. At the buffer's 24 kHz rate
    // that reaches 1/e in about 1.65 ms. The white component keeps its immediate
    // attack.
    brown = 0.975 * brown + 0.12 * white
    data[i] = 0.65 * white + brown
  }
  textures.set(ctx, buffer)
  return buffer
}

function wave(ctx: BaseAudioContext, partials: number[]) {
  return ctx.createPeriodicWave(new Float32Array(partials.length), Float32Array.from(partials))
}
function curve(param: AudioParam, start: number, duration: number, sample: (t: number) => number, count = 151) {
  const values = new Float32Array(count)
  for (let i = 0; i < count; i++) values[i] = sample(i / (count - 1))
  param.setValueCurveAtTime(values, start, duration)
}

function openStreet(nodes: VoiceNodes, destination: AudioNode, settings: Mix, start: number) {
  const { ctx, lead, set, filter, gain, pan } = nodes
  const clock = streetClock(start)
  const sources = new Set<AudioScheduledSourceNode>()
  const events = new Set<Car>()
  type Pad = { written: number[], pitches: number[] }
  const notes = new Map<OscillatorNode, { cents: number, pad: Pad, index: number }>()
  const calls = new Set<{ start: number, duration: number }>()
  const chords = new Map<number, Pad>()
  let mix = settings
  let lastRoot = settings.audioRoot
  let lastMood = settings.audioMood
  let lastChord = chordOf(settings)
  let lastDetune = settings.audioCityDetune
  const noise = texture(ctx)
  const motor = wave(ctx, [0, 0.62, 1, 0.2, 0.44, 0.18, 0.24, 0.09, 0.08])
  const velvet = wave(ctx, [0, 1, -0.36, 0.19, -0.12, 0.065, 0.04, 0.025, -0.025])
  const tone = filter('lowpass', 3000)
  const output = gain(0)
  const direct = gain(0)
  const center = gain(0)
  center.channelCount = 1
  center.channelCountMode = 'explicit'
  tone.connect(direct).connect(output)
  tone.connect(center).connect(output)
  output.connect(destination)

  // Independent level paths keep the road and pad responsive through long
  // envelopes. Two dim, fixed reflections return from opposite buildings.
  const engines = gain(0), spray = gain(0), skyline = gain(0), sirens = gain(0), synth = gain(0)
  const road = filter('lowpass', 4200)
  engines.connect(road)
  spray.connect(road)
  road.connect(tone)
  skyline.connect(tone)
  sirens.connect(tone)
  synth.connect(tone)
  for (const side of [-1, 1]) {
    const line = ctx.createDelay(0.25)
    line.delayTime.value = side < 0 ? 0.084 : 0.151
    line.channelCount = 1
    line.channelCountMode = 'explicit'
    road.connect(line)
    sirens.connect(line)
    synth.connect(line)
    line.connect(filter('lowpass', 1500)).connect(gain(0.19)).connect(pan(side * 0.87)).connect(tone)
  }

  function track<T extends AudioScheduledSourceNode>(source: T, end?: number) {
    sources.add(source)
    if (end !== undefined) source.stop(end)
    source.onended = () => {
      sources.delete(source)
      source.disconnect()
    }
    return source
  }
  function air(time: number, offset: number, rate: number, end?: number) {
    const source = ctx.createBufferSource()
    source.buffer = noise
    source.loop = true
    source.playbackRate.value = rate
    source.start(time, offset * noise.duration)
    return track(source, end)
  }
  function hum(frequency: number) {
    const source = ctx.createOscillator()
    source.frequency.value = frequency
    source.start(start)
    return track(source)
  }

  // The diffuse bed breathes at two unrelated rates. Soft fan harmonics
  // remain audible even in the gaps between cars.
  for (const side of [-1, 1]) {
    const position = pan(side * 0.73)
    const drift = gain(0.054)
    const vent = filter('lowpass', 460 + side * 90)
    vent.Q.value = 2
    air(start, side < 0 ? 0.16 : 0.73, 0.81 + side * 0.066)
      .connect(filter('highpass', 47)).connect(vent).connect(drift).connect(position)
    hum(0.038 + side * 0.014).connect(gain(0.014)).connect(drift.gain)
    hum(119.4 + side * 0.52).connect(gain(0.009)).connect(position)
    hum(59.6 - side * 0.16).connect(gain(0.009)).connect(position)
    position.connect(skyline)
  }

  function vehicle(c: Car) {
    const { start, duration, speed } = c
    const end = start + duration
    // 181 points give 180 intervals. Point 90 is the instant of closest approach,
    // so pan passes through zero and the engine reaches its unshifted frequency at
    // the same sample of every control curve.
    const path = Array.from({ length: 181 }, (_, i) => crossing(c, i / 180))
    const follow = (param: AudioParam, field: (p: (typeof path)[number]) => number) =>
      param.setValueCurveAtTime(Float32Array.from(path, field), start, duration)
    const power = ctx.createOscillator()
    power.setPeriodicWave(motor)
    follow(power.frequency, p => p.frequency)
    const motorPan = pan(0)
    const amplitude = gain(0)
    follow(motorPan.pan, p => p.pan)
    follow(amplitude.gain, p => 0.093 * p.weight)
    power.connect(amplitude).connect(motorPan).connect(engines)
    power.start(start)
    track(power, end)
    events.add(c)
    power.addEventListener('ended', () => events.delete(c), { once: true })

    // Contact rumble and the much brighter sheet of spray use the same
    // wheel motion. A local burst lifts the spray as a wheel hits water.
    const wheels = air(start, c.offset, 0.79 + speed * 0.019, end)
    wheels.connect(filter('lowpass', 330)).connect(gain(0.79)).connect(amplitude)
    const mist = gain(0)
    const side = pan(0)
    follow(side.pan, p => p.pan * 0.92)
    follow(mist.gain, p => (0.077 + 0.003 * speed) * p.weight * p.splash)
    const bright = filter('lowpass', Math.min(5900, ctx.sampleRate * 0.43))
    follow(bright.frequency, p => Math.min(ctx.sampleRate * 0.43, 1200 + 4600 * p.weight))
    wheels.connect(filter('highpass', 710)).connect(bright).connect(mist).connect(side).connect(spray)
    // A narrow band of tread noise breathes with wheel speed, below the
    // spray. The front and rear wheels hit each puddle 2.7 m apart.
    const tread = filter('bandpass', 940)
    tread.Q.value = 3.9
    follow(tread.frequency, p => (735 + speed * 13) * p.frequency / c.motor)
    wheels.connect(tread).connect(gain(1.22)).connect(mist)
    const splash = gain(0)
    curve(splash.gain, start, duration, t => {
      const x = (t - c.puddle) * duration * speed
      // x is in metres. At 20 m/s the two peaks are 2.7/20 = .135 s apart. Each
      // larger denominator on the trailing side makes the spray build faster than
      // it fades.
      const front = Math.exp(-Math.abs(x) / (x > 0 ? 3.7 : 1.35))
      const back = Math.exp(-Math.abs(x - 2.7) / (x > 2.7 ? 4.2 : 1.5))
      return 0.22 * c.water * crossing(c, t).weight * (front + back * 0.71)
    }, 441)
    wheels.connect(filter('highpass', Math.min(2440, ctx.sampleRate * 0.4))).connect(splash).connect(side)
  }

  function siren(time: number, index: number) {
    const duration = 17 + 11 * draw(2815, index, 30)
    const angle = draw(2815, index, 31) > 0.5 ? 1 : -1
    const pitch = 550 + 56 * draw(2815, index, 32)
    const rate = 0.17 + draw(2815, index, 33) * 0.10
    const position = pan(0)
    const envelope = gain(0)
    curve(position.pan, time, duration, t => (t - 0.5) * angle * 0.81)
    curve(envelope.gain, time, duration, t => 0.020 * Math.sin(t * Math.PI) ** 2)
    const call = { start: time, duration }
    calls.add(call)
    // A faint, slightly flat echo around the corner smears each bend.
    for (const delay of [0, 0.29]) {
      const source = ctx.createOscillator()
      curve(source.frequency, time, duration, t => {
        const phase = (t * duration - delay) * rate
        const rise = 0.5 - 0.5 * Math.cos(2 * Math.PI * phase)
        return (pitch + 277 * rise) * (1.013 - 0.026 * t - delay * 0.02)
      }, 433)
      source.connect(gain(delay ? 0.28 : 1)).connect(envelope)
      source.start(time)
      track(source, time + duration)
      if (!delay) source.addEventListener('ended', () => calls.delete(call), { once: true })
    }
    envelope.connect(filter('lowpass', 935)).connect(position).connect(sirens)
  }

  function frequencies(written: number[]) {
    return citySteps(mix, written).map(step => mix.audioRoot * 2 ** (step / 12))
  }
  function pad(time: number, duration: number, index: number) {
    const written = voicing(index)
    const shape = { written, pitches: frequencies(written) }
    chords.set(time, shape)
    const tail = 11
    const end = time + duration + tail
    const chord = gain(0)
    curve(chord.gain, time, duration + tail, t => {
      const elapsed = t * (duration + tail)
      const part = Math.min(1, elapsed / (index ? tail : 3.6), (duration + tail - elapsed) / tail)
      return 0.036 * Math.sin(part * Math.PI * 0.5)
    })
    chord.connect(filter('lowpass', 1520)).connect(synth)
    for (const [i, pitch] of shape.pitches.entries()) {
      const note = gain([1.0, 0.68, 0.6, 0.63, 0.44][i]!)
      note.connect(chord)
      for (const side of [-1, 1]) {
        const voice = ctx.createOscillator()
        voice.setPeriodicWave(velvet)
        voice.frequency.value = pitch
        const cents = side * (0.62 + 0.36 * draw(2815, i, 44))
        voice.detune.value = cents * mix.audioCityDetune
        notes.set(voice, { pad: shape, index: i, cents })
        voice.connect(pan(side * (i ? 0.76 : 0.25))).connect(note)
        voice.start(time + draw(2815, index + i, side) * 0.4)
        track(voice, end)
        voice.addEventListener('ended', () => {
          notes.delete(voice)
          chords.delete(time)
        }, { once: true })
      }
    }
  }

  function update(s: Mix) {
    mix = s
    if (s.audioRoot !== lastRoot || s.audioMood !== lastMood || chordOf(s) !== lastChord || s.audioCityDetune !== lastDetune) {
      lastRoot = s.audioRoot
      lastMood = s.audioMood
      lastChord = chordOf(s)
      lastDetune = s.audioCityDetune
      for (const shape of chords.values()) shape.pitches = frequencies(shape.written)
      for (const [source, { pad, index, cents }] of notes) {
        const pitch = pad.pitches[index]
        if (pitch !== undefined) set(source.frequency, pitch, 0.18)
        set(source.detune, cents * mix.audioCityDetune, 0.15)
      }
    }
    const attenuation = 1 / Math.sqrt(1 + (s.audioCityDistance - 4) * 0.048)
    const traffic = s.audioCityTraffic ? attenuation : 0
    set(engines.gain, s.audioCityEngines * 0.01 * traffic)
    set(spray.gain, s.audioCitySpray * 0.01 * traffic)
    set(road.frequency, Math.min(ctx.sampleRate * 0.445, 7800 * attenuation ** 1.9))
    set(skyline.gain, s.audioCitySkyline * 0.01)
    set(sirens.gain, s.audioCitySirens * 0.01, 0.14)
    set(synth.gain, s.audioCityChords * 0.01, 0.12)
    set(tone.frequency, Math.min(ctx.sampleRate * 0.45, 390 * 2 ** (s.audioCityTone / 20)))
    set(direct.gain, 0.01 * s.audioCityWidth)
    set(center.gain, 1 - 0.01 * s.audioCityWidth)
    set(output.gain, s.audioCity * 0.01, 0.022)
  }
  update(settings)
  return {
    update,
    schedule(s: Mix, now: number, horizon: number) {
      clock.schedule(s, now, horizon, vehicle, siren, pad)
    },
    read(): CityFrame {
      const time = ctx.currentTime
      const cars = []
      if (mix.audioCityTraffic && (mix.audioCityEngines || mix.audioCitySpray)) {
        for (const c of events) {
          const t = (time - c.start) / c.duration
          if (t < 0 || t > 1) continue
          const { pan, weight } = crossing(c, t)
          cars.push({ x: pan, lane: c.lane, intensity: weight })
        }
      }
      let siren = 0
      if (mix.audioCitySirens) for (const call of calls) {
        const t = (time - call.start) / call.duration
        if (t >= 0 && t <= 1) siren = Math.sin(t * Math.PI) ** 2
      }
      let latest: number[] = []
      for (const [start, tones] of chords) if (start <= time) latest = tones.pitches
      const pitches = mix.audioCityChords ? latest.slice() : []
      return { time, cars, siren, pitches }
    },
    release() {
      const end = ctx.currentTime + lead + 0.065
      set(output.gain, 0, 0.005)
      for (const source of sources) source.stop(end)
      atAudioTime(ctx, end, () => output.disconnect())
    },
  }
}

export const createCity: VoiceBuilder = (nodes, destination) => {
  let street: ReturnType<typeof openStreet> | undefined
  let closed = false
  function silence() {
    street?.release()
    street = undefined
  }
  return {
    update(s) { street?.update(s) },
    schedule(s, now, horizon) {
      if (closed || !s.audioCity) return
      street ??= openStreet(nodes, destination, s, now)
      street.schedule(s, now, horizon)
    },
    read() { return street?.read() },
    silence,
    close() {
      closed = true
      silence()
    },
  }
}
