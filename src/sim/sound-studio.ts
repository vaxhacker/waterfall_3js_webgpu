import { audioNodes } from './audio-nodes'
import { grainTrim, whitewater } from './audio-water'
import { createChant } from './chant'
import { createCarrier } from './carrier'
import { createSequencer } from './sequencer'
import { echoPlayer } from './echo'
import { createEqualizer } from './equalizer'
import { createMixer, type MeterReader, noSignal } from './mixer'
import { createPercussion } from './percussion'
import { wildlifeVoices } from './wildlife'
import { createFire } from './fire-sound'
import { createSoundscape, createTrails, type SoundScene } from './soundscape'
import { createReverb } from './reverb'
import type { AreaResponse } from './environmental-acoustics'
import { audioDefaults, type AudioDesign } from './audio-design'

// A short overlap removes the field recording's loop seam. Playback starts
// just after the head that was folded into the tail, including on wraparound.
export function joinLoop(buffer: AudioBuffer) {
  const n = Math.min(Math.floor(buffer.sampleRate * 0.35), Math.floor(buffer.length / 4))
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const samples = buffer.getChannelData(c)
    for (let i = 0; i < n; i++) {
      const theta = (i * Math.PI) / (2 * n)
      const j = samples.length - n + i
      samples[j] = samples[j]! * Math.cos(theta) + samples[i]! * Math.sin(theta)
    }
  }
  return n / buffer.sampleRate
}

let embedded: Record<string, string> | undefined
async function readSound(ctx: BaseAudioContext, file: string, signal: AbortSignal) {
  // In the single-file edition this map contains several MB of encoded audio.
  if (!embedded) {
    const data = document.getElementById('cascade-audio')?.textContent
    if (data) embedded = JSON.parse(data)
  }
  const url = embedded ? embedded[file] : file
  if (!url) throw Error('Missing audio file')
  const response = await fetch(url, { signal })
  if (!response.ok) throw Error(file)
  return ctx.decodeAudioData(await response.arrayBuffer())
}

function noiseBuffer(ctx: BaseAudioContext, impulse = false) {
  const buffer = ctx.createBuffer(2, ctx.sampleRate * (impulse ? 2 : 5), ctx.sampleRate)
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c)
    let brown = 0
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1
      brown = brown * 0.974 + white * 0.14
      data[i] = impulse ? (brown + white) * Math.exp((-7 * i) / data.length) * 0.06 : brown + white * 0.28
    }
    if (impulse) {
      // Early wall reflections, offset a little between the two ears.
      for (const t of [0.027, 0.058, 0.094, 0.163])
        data[Math.round((t + 0.002 * c) * ctx.sampleRate)] = 0.68 - t * 3
    }
  }
  return buffer
}

export function grainShape(s: AudioDesign, seconds: number, position: number, pan: number, reverse = false) {
  const length = s.audioGrainSize / 1000
  const rate = 2 ** (s.audioPitch / 12)
  const spread = s.audioSpread / 100
  const center = s.audioPlayhead / 100
  const region = Math.max(0, seconds - rate * length)
  const start = region * Math.min(1, Math.max(0, center + (position - 0.5) * spread))
  // Mirror the window as well as the source. A stationary playhead must
  // address the same part of the recording in both directions.
  const offset = reverse ? region - start : start
  const level = 1 / Math.sqrt(Math.max(1, s.audioDensity * length * 0.375))
  return { length, rate, offset, pan: (2 * pan - 1) * spread, level }
}

function reverseSample(ctx: BaseAudioContext, sample: AudioBuffer) {
  const copy = ctx.createBuffer(sample.numberOfChannels, sample.length, sample.sampleRate)
  for (let c = 0; c < sample.numberOfChannels; c++) {
    const track = copy.getChannelData(c)
    track.set(sample.getChannelData(c))
    track.reverse()
  }
  return copy
}

const harmonics = [3, 4, 6, 8, 9, 12, 15] as const
export function grainPitch(root: number, rate: number, position: number) {
  // Move the bank up in octaves with the recording. A high transposition
  // leaves very little energy in the lowest harmonics of the water.
  const octave = Math.max(0, Math.ceil(Math.log2((120 * rate) / root)))
  const harmonic = harmonics[Math.floor(position * harmonics.length)] ?? 15
  return root * 2 ** octave * harmonic
}

const hann = Float32Array.from({ length: 129 }, (_, i) => Math.sin((Math.PI * i) / 128) ** 2)

// All overlapping cues share immutable material. The room cache is keyed
// by space, with size and processing still local to each reverb.
export function soundLibrary(ctx: BaseAudioContext) {
  const pending = new AbortController()
  const read = (file: string) => readSound(ctx, file, pending.signal)
  const gorge = noiseBuffer(ctx, true)
  const noise = noiseBuffer(ctx)
  const start = joinLoop(noise)
  const recording = read('audio/water.wav')
    .then((buffer) => ({ buffer, start: joinLoop(buffer) }))
    .catch(() => undefined)
  const reversed = new WeakMap<AudioBuffer, AudioBuffer>()
  function backwards(source: AudioBuffer) {
    let result = reversed.get(source)
    if (!result) {
      result = reverseSample(ctx, source)
      reversed.set(source, result)
    }
    return result
  }
  const rooms = new Map<number, Promise<AudioBuffer>>()
  return { read, gorge, noise, start, recording, rooms, backwards, close: () => pending.abort() }
}

export function createStudio(
  ctx: AudioContext | OfflineAudioContext,
  destination: AudioNode = ctx.destination,
  shared?: ReturnType<typeof soundLibrary>,
) {
  const library = shared ?? soundLibrary(ctx)
  const pending = new AbortController()
  const nodes = audioNodes(ctx)
  const { set, gain, filter, oscillator, pan } = nodes
  function saturate() {
    const limiter = ctx.createWaveShaper()
    limiter.curve = Float32Array.from({ length: 4097 }, (_, i) => Math.tanh((i / 2048 - 1) * 2) * 0.5)
    return limiter
  }

  // Match the existing master processing on the dry and room buses. The
  // nonlinear drive cannot be subtracted after summing, and a dry-only
  // channel's echoes must not leak back into the convolution send.
  function processBus() {
    const input = gain(1)
    const drive = gain(1)
    const tone = filter('lowpass', 9800)
    const output = gain(1)
    input.connect(filter('highpass', 27)).connect(drive).connect(saturate()).connect(tone).connect(output)
    const delay = ctx.createDelay(2)
    const echo = gain(0)
    const feedback = gain(0)
    tone.connect(delay).connect(filter('lowpass', 3400)).connect(echo).connect(output)
    echo.connect(feedback).connect(delay)
    let trails: ReturnType<typeof createTrails> | undefined
    function update(s: AudioDesign) {
      set(drive.gain, 1 + 9 * (s.audioDrive / 100) ** 2)
      set(tone.frequency, Math.min(s.audioCutoff, ctx.sampleRate * 0.47))
      set(delay.delayTime, 45 / s.audioTempo)
      set(echo.gain, s.audioEcho * 0.008)
      set(feedback.gain, 0.77)
      if (s.audioOrbit) trails ??= createTrails(nodes, tone, output)
      trails?.(s)
    }
    return { input, output, update }
  }
  const dryBus = processBus()
  const roomBus = processBus()
  const direct = gain(1)
  const wet = gain(0)
  const sum = gain(1)
  const output = gain(0)
  const mixer = createMixer(nodes, dryBus.input, roomBus.input, output)
  const { inputs } = mixer
  dryBus.output.connect(direct).connect(sum)
  wet.connect(sum)
  const ping = echoPlayer(nodes, sum, dryBus.input, roomBus.input)
  const equalizer = createEqualizer(ctx, 'audio')
  sum.connect(equalizer.input)
  // Bound listening and capture peaks after EQ, including sudden boosts.
  equalizer.output.connect(saturate()).connect(output).connect(destination)

  const reverb = createReverb(
    nodes,
    roomBus.output,
    wet,
    library.gorge,
    library.read,
    pending.signal,
    library.rooms,
  )

  // Both water strips share one tide, including its phase and brightness.
  const wave = oscillator(0.12)
  const swell = gain(0)
  const brightness = gain(0)
  wave.connect(swell)
  wave.connect(brightness)
  function waterStrip(bus: AudioNode) {
    const inlet = gain(1)
    const foam = filter('lowpass', 5200)
    swell.connect(inlet.gain)
    brightness.connect(foam.frequency)
    inlet.connect(foam).connect(bus)
    return { inlet, foam }
  }
  const falls = waterStrip(inputs.Falls)
  const recording = waterStrip(inputs.Field)
  const water = falls.inlet
  const noise = library.noise
  const percussion = createPercussion(nodes, noise, inputs.Rings)
  const sequencer = createSequencer(nodes, inputs.Synth)
  let chant: ReturnType<typeof createChant> | undefined
  let lastChant = 0
  let carrierPair: ReturnType<typeof createCarrier> | undefined
  function loop(buffer: AudioBuffer, rate: number) {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.playbackRate.value = rate
    return nodes.track(source)
  }
  const deep = loop(noise, 0.78)
  const wind = loop(noise, 1.16)
  deep.loopStart = wind.loopStart = library.start
  deep.start(0, deep.loopStart)
  wind.start(0, 1.1)
  const cascade = whitewater(nodes, deep, wind, water)
  const field = gain(0)
  const { substitute } = cascade
  substitute.connect(field).connect(recording.inlet)
  let sample = noise
  const ready = library.recording.then((clip) => {
    if (!clip || pending.signal.aborted) return
    const source = loop(clip.buffer, 1)
    source.loopStart = clip.start
    const fade = gain(0)
    source.connect(fade).connect(field)
    source.start(0, source.loopStart)
    sample = clip.buffer
    set(fade.gain, 1, 0.12)
    set(substitute.gain, 0, 0.12)
  })

  const metal = gain(0)
  const ring = gain(0)
  const carrier = oscillator(620, 'triangle')
  const resonance = filter('bandpass', 1300)
  resonance.Q.value = 2.4
  oscillator(0.41).connect(gain(990)).connect(resonance.frequency)
  oscillator(3.31).connect(gain(84)).connect(carrier.frequency)
  carrier.connect(ring.gain)
  wind.connect(resonance).connect(ring).connect(metal).connect(inputs.Metal)

  // Slowly overlapping voices breathe at incommensurate rates. Two adjacent
  // fundamentals beat against one another as the detune control opens.
  const pad = gain(0)
  pad.connect(inputs.Drone)
  const voices = [1, 1, 1.5, 2, 2.25, 3.75].map((ratio, i) => {
    const o = oscillator(110 * ratio, i === 2 ? 'triangle' : 'sine')
    const motion = oscillator(0.02)
    const envelope = gain(0.55)
    motion.connect(gain(0.44)).connect(envelope.gain)
    o.connect(envelope)
      .connect(pan((i % 2 ? 1 : -1) * (0.22 + i * 0.12)))
      .connect(pad)
    return { o, motion, ratio }
  })

  const drums = gain(0)
  const bells = gain(0)
  const grains = gain(0)
  drums.connect(inputs.Drums)
  bells.connect(inputs.Bells)
  grains.connect(inputs.Grains)
  function strike(
    bus: AudioNode,
    time: number,
    start: number,
    end: number,
    duration: number,
    level: number,
    x = 0,
  ) {
    const o = ctx.createOscillator()
    const amp = gain(0)
    o.frequency.setValueAtTime(start, time)
    o.frequency.exponentialRampToValueAtTime(end, time + duration * 0.55)
    amp.gain.setValueAtTime(0, time)
    amp.gain.linearRampToValueAtTime(level, time + 0.003)
    amp.gain.exponentialRampToValueAtTime(0.0001, time + duration)
    o.connect(amp).connect(pan(x)).connect(bus)
    o.start(time)
    o.stop(time + duration)
  }
  function hit(time: number, snare: boolean, level: number) {
    const src = ctx.createBufferSource()
    src.buffer = noise
    const amp = gain(0)
    const length = snare ? 0.18 : 0.055
    amp.gain.setValueAtTime(0, time)
    amp.gain.linearRampToValueAtTime(level, time + 0.001)
    amp.gain.exponentialRampToValueAtTime(0.0001, time + length)
    src
      .connect(filter('highpass', snare ? 780 : 5400))
      .connect(amp)
      .connect(drums)
    src.start(time, Math.random() * 3, length)
    if (snare) strike(drums, time, 232, 164, 0.105, 0.29)
  }
  let design = audioDefaults
  let wildlife: ReturnType<typeof wildlifeVoices> | undefined
  let fire: ReturnType<typeof createFire> | undefined
  let soundscape: ReturnType<typeof createSoundscape> | undefined
  function pulse(step: number, time: number, tick: number) {
    const s = design
    const j = step % 16
    const breaks = s.audioBreaks / 100
    if (s.audioEuclid) percussion.pulse(s, step, time)
    if (s.audioSynth) sequencer.pulse(s, step, time, tick)
    if (s.audioPulse) soundscape?.pulse(step, time, s.audioRoot)
    if (s.audioBeat) {
      if (j === 0 || j === 10 || ((j === 7 || j === 14) && Math.random() < breaks))
        strike(drums, time, 157, 44, 0.25, 0.83)
      if (j === 4 || j === 12) hit(time, true, 0.85)
      else if (j % 2 === 0 || Math.random() < breaks * 0.42) hit(time, false, 0.32)
      if (j % 4 === 3 && Math.random() < breaks) {
        for (let i = 0; i < 3; i++) hit(time + (i * tick) / 7, false, 0.43 - i * 0.075)
      }
    }
    if (s.audioBells && (step % 13 === 0 || (j === 6 && Math.random() < 0.5))) {
      const ratio = [2, 3, 4.5, 5, 4, 6, 3][Math.floor(step / 13) % 7]!
      const f = s.audioRoot * ratio
      const x = ((Math.random() * 2 - 1) * s.audioBellWidth) / 100
      strike(bells, time, f, f, 2.6, 0.37, x)
      strike(bells, time, f * 2.71, f * 2.71, 0.54, 0.1, x)
    }
  }
  function grain(time: number) {
    const backwards = design.audioReverse > 0 && Math.random() * 100 < design.audioReverse
    const g = grainShape(design, sample.duration, Math.random(), Math.random(), backwards)
    const src = ctx.createBufferSource()
    src.buffer = backwards ? library.backwards(sample) : sample
    src.playbackRate.value = g.rate
    const window = gain(0)
    window.gain.setValueCurveAtTime(hann, time, g.length)
    const tuned = design.audioResonance > 0 && Math.random() * 100 < design.audioResonance
    let trim = 1
    if (tuned) {
      const hz = grainPitch(design.audioRoot, g.rate, Math.random())
      const resonator = filter('bandpass', Math.min(ctx.sampleRate * 0.44, hz))
      trim = grainTrim(hz)
      resonator.Q.value = 18
      src.connect(resonator).connect(window)
    } else src.connect(window)
    window
      .connect(gain(g.level * trim * (sample === noise ? 0.2 : 1)))
      .connect(pan(g.pan))
      .connect(grains)
    src.start(time, g.offset)
    src.stop(time + g.length)
  }

  // Schedule on the audio clock, independently of GPU frame rate. Skip
  // missing intervals after a background tab wakes instead of playing a burst.
  let nextTick = 0,
    nextDrop = 0,
    nextGrain = 0,
    step = 0
  let timer: number | undefined
  // A short history covers both the 140 ms lookahead and swing at 200 BPM.
  // The UI reads the sounding step, never the most recently scheduled one.
  const tickTimes: number[] = []
  function readStep() {
    if (timer === undefined) return -1
    for (let i = tickTimes.length - 1; i >= 0; i--)
      if (tickTimes[i]! <= ctx.currentTime) return step - tickTimes.length + i
    return -1
  }
  function schedule(clock = ctx.currentTime) {
    const now = clock + 0.008
    const horizon = now + 0.14
    const s = design
    const tick = 15 / s.audioTempo
    soundscape?.schedule(s, now, horizon)
    wildlife?.schedule(s, now, horizon)
    fire?.schedule(s, now, horizon)
    chant?.schedule(s, now, horizon)
    nextTick = Math.max(nextTick, now)
    while (nextTick < horizon) {
      const time = nextTick + (step % 2 ? (tick * s.audioSwing) / 100 : 0)
      pulse(step, time, tick)
      tickTimes.push(time)
      if (tickTimes.length > 5) tickTimes.shift()
      nextTick += tick
      step++
    }
    nextDrop = Math.max(nextDrop, now)
    while (s.audioDrops && nextDrop < horizon) {
      const f = 470 + Math.random() ** 2 * 2100
      strike(
        water,
        nextDrop,
        f,
        f * 1.46,
        0.048 + Math.random() * 0.074,
        0.045 + Math.random() * 0.09,
        2 * Math.random() - 1,
      )
      nextDrop += (0.25 + 1.5 * Math.random()) / (0.5 + s.audioDrops * 0.13)
    }
    nextGrain = Math.max(nextGrain, now)
    while (s.audioGrains && nextGrain < horizon) {
      grain(nextGrain)
      nextGrain += (0.8 + 0.4 * Math.random()) / s.audioDensity
    }
  }

  function silence() {
    ping.stop()
    if (timer !== undefined) chant?.reset()
    clearInterval(timer)
    timer = undefined
    tickTimes.length = 0
    set(output.gain, 0, 0.018)
  }
  function update(flow: number, distance: number, s: SoundScene, sceneTime: number, area?: AreaResponse) {
    design = s
    mixer.update(s)
    dryBus.update(s)
    roomBus.update(s)
    equalizer.update(s)
    percussion.update(s)
    sequencer.update(s)
    if (s.audioCarrier) {
      carrierPair ??= createCarrier(nodes, inputs.Carrier, s)
      carrierPair.update(s)
    } else if (carrierPair) {
      carrierPair.stop()
      carrierPair = undefined
    }
    if (s.audioChant) {
      chant ??= createChant(nodes, noise, inputs.Chant)
      lastChant = ctx.currentTime
    } else if (chant && ctx.currentTime - lastChant > 1) {
      chant.stop()
      chant = undefined
    }
    chant?.update(s)
    if (s.audioChoir || s.audioCalls || s.audioPulse || s.audioMacaw)
      soundscape ??= createSoundscape(nodes, inputs, wind)
    soundscape?.update(s, sceneTime)
    if (s.audioCrickets || s.audioBirdsong) wildlife ??= wildlifeVoices(nodes, inputs)
    wildlife?.update(s)
    if (s.audioFlame || s.audioTimber || s.audioEmbers) fire ??= createFire(nodes, noise, wind, inputs.Fire)
    fire?.update(s)
    const follow = s.audioResponse / 100
    const intensity = Math.min(1, Math.sqrt(Math.max(0, flow) / 17)) / (1 + 0.033 * distance)
    const response = 1 - follow + follow * intensity
    set(output.gain, 0.014 * s.audioLevel * response)
    set(wave.frequency, 1 / s.audioCycle)
    set(swell.gain, s.audioSwell * 0.005)
    const cutoff = 7200 * (1 - follow) + follow * (2100 + 7000 * intensity)
    for (const strip of [falls, recording]) {
      set(strip.inlet.gain, 1 - s.audioSwell * 0.005)
      set(strip.foam.frequency, cutoff)
    }
    set(brightness.gain, cutoff * s.audioSwell * 0.006)
    cascade.update(s, intensity)
    set(field.gain, s.audioField * 0.01)
    set(grains.gain, s.audioGrains * 0.013)
    set(pad.gain, s.audioPad * 0.0016)
    voices.forEach(({ o, motion, ratio }, i) => {
      set(o.frequency, ratio * s.audioRoot, 0.12)
      set(o.detune, (i % 2 ? -1 : 1) * s.audioDetune * (1 - i * 0.12))
      set(motion.frequency, (1 + Math.sqrt(i + 1) * 0.7) / s.audioDrift)
    })
    set(metal.gain, s.audioNoise * 0.037 * (0.67 + 0.0033 * s.audioNoise))
    set(carrier.frequency, 4.7 * s.audioRoot)
    set(drums.gain, s.audioBeat * 0.01)
    set(bells.gain, s.audioBells * 0.011)
    set(direct.gain, Math.cos((s.audioReverb * Math.PI) / 200))
    set(wet.gain, Math.sin((s.audioReverb * Math.PI) / 200))
    reverb(s, area)
    if (timer === undefined) {
      schedule()
      timer = 'startRendering' in ctx ? -1 : window.setInterval(schedule, 40)
    }
  }
  function close() {
    silence()
    pending.abort()
    chant?.stop()
    carrierPair?.stop()
    nodes.stop()
    output.disconnect()
    if (!shared) library.close()
  }
  const meterLevels: MeterReader = (id) => (timer === undefined ? noSignal : mixer.meterLevels(id))
  return {
    ready,
    inputs,
    schedule,
    update,
    output,
    silence,
    close,
    readStep,
    meterLevels,
    spectrum: mixer.spectrum,
    monitor: mixer.monitor,
    ping: ping.play,
  }
}
