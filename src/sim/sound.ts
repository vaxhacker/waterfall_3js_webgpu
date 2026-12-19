import { audioDefaults, rooms, type AudioDesign } from './audio-design'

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
async function readSound(ctx: AudioContext, file: string, signal: AbortSignal) {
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

function noiseBuffer(ctx: AudioContext, impulse = false) {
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

export function grainShape(s: AudioDesign, seconds: number, position: number, pan: number) {
  const length = s.audioGrainSize / 1000
  const rate = 2 ** (s.audioPitch / 12)
  const spread = s.audioSpread / 100
  const center = s.audioPlayhead / 100
  const region = Math.max(0, seconds - rate * length)
  const offset = region * Math.min(1, Math.max(0, center + (position - 0.5) * spread))
  const level = 1 / Math.sqrt(Math.max(1, s.audioDensity * length * 0.375))
  return { length, rate, offset, pan: (2 * pan - 1) * spread, level }
}

const hann = Float32Array.from({ length: 129 }, (_, i) => Math.sin((Math.PI * i) / 128) ** 2)

function createStudio(ctx: AudioContext) {
  const pending = new AbortController()
  const targets = new WeakMap<AudioParam, number>()
  function set(param: AudioParam, value: number, transition = 0.035) {
    if (targets.get(param) === value) return
    targets.set(param, value)
    param.setTargetAtTime(value, ctx.currentTime, transition)
  }
  function gain(value: number) {
    const g = ctx.createGain()
    g.gain.value = value
    return g
  }
  function filter(type: BiquadFilterType, frequency: number) {
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = frequency
    f.Q.value = 0
    return f
  }
  function oscillator(frequency: number, type: OscillatorType = 'sine') {
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.value = frequency
    o.start()
    return o
  }
  function pan(value: number) {
    const p = ctx.createStereoPanner()
    p.pan.value = value
    return p
  }
  function saturate() {
    const limiter = ctx.createWaveShaper()
    limiter.curve = Float32Array.from({ length: 4097 }, (_, i) => Math.tanh((i / 2048 - 1) * 2) * 0.5)
    return limiter
  }

  const mix = gain(1)
  const drive = gain(1)
  const tone = filter('lowpass', 9800)
  const send = gain(1)
  const direct = gain(1)
  const wet = gain(0)
  const sum = gain(1)
  const output = gain(0)
  mix.connect(filter('highpass', 27)).connect(drive).connect(saturate()).connect(tone).connect(send)
  send.connect(direct).connect(sum)
  wet.connect(sum)
  // Bound both listening and capture peaks, including sudden preset and LFO changes.
  sum.connect(saturate()).connect(output).connect(ctx.destination)

  const delay = ctx.createDelay(2)
  const echo = gain(0)
  const feedback = gain(0)
  tone.connect(delay).connect(filter('lowpass', 3400)).connect(echo).connect(send)
  echo.connect(feedback).connect(delay)

  // Decode each selected space once. An obsolete request may populate the
  // cache, but must never override a newer room choice.
  const predelay = ctx.createDelay(0.5)
  const damping = filter('lowpass', 5500)
  send.connect(predelay).connect(damping)
  const gorge = noiseBuffer(ctx, true)
  const spaces = new Map<number, Promise<AudioBuffer>>()
  let selected = -1
  let roomReady = 0
  let current: { convolver: ConvolverNode; level: GainNode } | undefined
  function switchSpace(buffer: AudioBuffer) {
    if (current?.convolver.buffer === buffer || pending.signal.aborted) return
    const convolver = ctx.createConvolver()
    convolver.buffer = buffer
    const level = gain(0)
    damping.connect(convolver).connect(level).connect(wet)
    set(level.gain, 1)
    const old = current
    if (old) {
      set(old.level.gain, 0)
      setTimeout(() => {
        damping.disconnect(old.convolver)
        old.convolver.disconnect()
        old.level.disconnect()
      }, 230)
    }
    current = { convolver, level }
  }
  switchSpace(gorge)
  function selectRoom(index: number) {
    // Room indices can be LFO targets. Bound rebuilds even at audio-rate edits.
    if (index === selected || ctx.currentTime < roomReady) return
    roomReady = ctx.currentTime + 0.25
    selected = index
    const file = rooms[index]?.file
    if (!file) return switchSpace(gorge)
    let load = spaces.get(index)
    if (!load) {
      load = readSound(ctx, file, pending.signal).catch(() => gorge)
      spaces.set(index, load)
    }
    void load.then((ir) => {
      if (selected === index) switchSpace(ir)
    })
  }

  const water = gain(1)
  const wave = oscillator(0.12)
  const swell = gain(0)
  const foam = filter('lowpass', 5200)
  const brightness = gain(0)
  wave.connect(swell).connect(water.gain)
  wave.connect(brightness).connect(foam.frequency)
  water.connect(foam).connect(mix)
  const noise = noiseBuffer(ctx)
  function loop(buffer: AudioBuffer, rate: number) {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.playbackRate.value = rate
    return source
  }
  const roar = gain(0)
  const spray = gain(0)
  const deep = loop(noise, 0.78)
  const wind = loop(noise, 1.16)
  deep.connect(filter('lowpass', 740)).connect(roar).connect(water)
  wind.connect(filter('highpass', 1200)).connect(spray).connect(water)
  deep.start()
  wind.start(0, 1.1)
  const field = gain(0)
  const substitute = gain(0.72)
  deep.connect(substitute).connect(field).connect(water)
  let sample = noise
  void readSound(ctx, 'audio/water.wav', pending.signal)
    .then((buffer) => {
      if (pending.signal.aborted) return
      const source = loop(buffer, 1)
      source.loopStart = joinLoop(buffer)
      const fade = gain(0)
      source.connect(fade).connect(field)
      source.start(0, source.loopStart)
      sample = buffer
      set(fade.gain, 1, 0.12)
      set(substitute.gain, 0, 0.12)
    })
    .catch(() => {
      /* Procedural water also supplies the grain buffer when offline. */
    })

  const metal = gain(0)
  const ring = gain(0)
  const carrier = oscillator(620, 'triangle')
  const resonance = filter('bandpass', 1300)
  resonance.Q.value = 2.4
  oscillator(0.41).connect(gain(990)).connect(resonance.frequency)
  oscillator(3.31).connect(gain(84)).connect(carrier.frequency)
  carrier.connect(ring.gain)
  wind.connect(resonance).connect(ring).connect(metal).connect(mix)

  // Slowly overlapping voices breathe at incommensurate rates. Two adjacent
  // fundamentals beat against one another as the detune control opens.
  const pad = gain(0)
  pad.connect(mix)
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
  drums.connect(mix)
  bells.connect(mix)
  grains.connect(mix)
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
  function pulse(step: number, time: number, tick: number) {
    const s = design
    const j = step % 16
    const breaks = s.audioBreaks / 100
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
      const x = Math.random() * 1.6 - 0.8
      strike(bells, time, f, f, 2.6, 0.37, x)
      strike(bells, time, f * 2.71, f * 2.71, 0.54, 0.1, x)
    }
  }
  function grain(time: number) {
    const g = grainShape(design, sample.duration, Math.random(), Math.random())
    const src = ctx.createBufferSource()
    src.buffer = sample
    src.playbackRate.value = g.rate
    const amp = gain(g.level)
    const window = gain(0)
    window.gain.setValueCurveAtTime(hann, time, g.length)
    src.connect(window).connect(amp).connect(pan(g.pan)).connect(grains)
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
  function schedule() {
    const now = ctx.currentTime + 0.008
    const horizon = now + 0.14
    const s = design
    const tick = 15 / s.audioTempo
    nextTick = Math.max(nextTick, now)
    while (nextTick < horizon) {
      pulse(step, nextTick + (step % 2 ? (tick * s.audioSwing) / 100 : 0), tick)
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
    clearInterval(timer)
    timer = undefined
    set(output.gain, 0, 0.018)
  }
  function update(flow: number, distance: number, s: AudioDesign) {
    design = s
    const follow = s.audioResponse / 100
    const intensity = Math.min(1, Math.sqrt(Math.max(0, flow) / 17)) / (1 + 0.033 * distance)
    const response = 1 - follow + follow * intensity
    set(output.gain, 0.014 * s.audioLevel * response)
    set(wave.frequency, 1 / s.audioCycle)
    set(swell.gain, s.audioSwell * 0.005)
    set(water.gain, 1 - s.audioSwell * 0.005)
    const cutoff = 7200 * (1 - follow) + follow * (2100 + 7000 * intensity)
    set(foam.frequency, cutoff)
    set(brightness.gain, cutoff * s.audioSwell * 0.006)
    set(roar.gain, s.audioRoar * 0.009)
    set(spray.gain, s.audioSpray * 0.014)
    set(field.gain, s.audioField * 0.01)
    set(grains.gain, s.audioGrains * 0.015)
    set(pad.gain, s.audioPad * 0.0016)
    voices.forEach(({ o, motion, ratio }, i) => {
      set(o.frequency, ratio * s.audioRoot, 0.12)
      set(o.detune, (i % 2 ? -1 : 1) * s.audioDetune * (1 - i * 0.12))
      set(motion.frequency, (1 + Math.sqrt(i + 1) * 0.7) / s.audioDrift)
    })
    set(metal.gain, s.audioNoise * 0.037)
    set(carrier.frequency, 4.7 * s.audioRoot)
    set(drums.gain, s.audioBeat * 0.01)
    set(bells.gain, s.audioBells * 0.011)
    set(drive.gain, 1 + 9 * (s.audioDrive / 100) ** 2)
    set(tone.frequency, Math.min(s.audioCutoff, ctx.sampleRate * 0.47))
    set(delay.delayTime, 45 / s.audioTempo)
    set(echo.gain, s.audioEcho * 0.008)
    set(feedback.gain, 0.77)
    set(direct.gain, Math.cos((s.audioReverb * Math.PI) / 200))
    set(wet.gain, Math.sin((s.audioReverb * Math.PI) / 200))
    set(predelay.delayTime, s.audioPredelay / 1000)
    set(damping.frequency, Math.min(s.audioDamping, ctx.sampleRate * 0.47))
    if (s.audioReverb > 0) selectRoom(Math.round(s.audioRoom))
    if (timer === undefined) {
      schedule()
      timer = window.setInterval(schedule, 40)
    }
  }
  function close() {
    silence()
    pending.abort()
    void ctx.close()
  }
  return { ctx, update, output, silence, close }
}

export class FallsAudio {
  private studio: ReturnType<typeof createStudio> | undefined
  enabled = false
  get output() {
    return this.studio?.output
  }

  async toggle() {
    if (!this.studio) {
      const ctx = new AudioContext()
      try {
        this.studio = createStudio(ctx)
      } catch (error) {
        void ctx.close()
        throw error
      }
    }
    const studio = this.studio
    await studio.ctx.resume()
    if (studio !== this.studio) return
    this.enabled = !this.enabled
    if (!this.enabled) studio.silence()
  }

  update(flow: number, distance: number, paused: boolean, design: AudioDesign = audioDefaults) {
    if (!this.studio || !this.enabled) return
    if (paused) this.studio.silence()
    else this.studio.update(flow, distance, design)
  }

  capture() {
    if (!this.studio || !this.enabled) return
    const { ctx, output } = this.studio
    if (!ctx.createMediaStreamDestination) return
    const bus = ctx.createMediaStreamDestination()
    const [track] = bus.stream.getAudioTracks()
    if (!track) return
    output.connect(bus)
    let attached = true
    return {
      track,
      detach: () => {
        if (attached) output.disconnect(bus)
        attached = false
      },
    }
  }

  close() {
    this.studio?.close()
    this.studio = undefined
    this.enabled = false
  }
}
